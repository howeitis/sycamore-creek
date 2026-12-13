/**
 * Build-time prerenderer.
 *
 * Runs after `vite build` (client) and `vite build --ssr`. For every route in
 * the route registry it:
 *   1. renders the React app to HTML via the SSR bundle,
 *   2. writes the page's <title>, meta description, canonical, Open Graph /
 *      Twitter tags and JSON-LD into <head> — all read from the SEO manifest
 *      (src/seo/seoData.js), the same object the <Seo> component renders from,
 *   3. moves any resource hints React hoisted (e.g. the hero preload) into <head>,
 *   4. writes dist/<route>/index.html (and dist/404.html), and
 *   5. generates dist/sitemap.xml from the same route list.
 *
 * The result: content-complete HTML in the initial response, so crawlers and AI
 * answer engines see the page without executing JavaScript. The client bundle
 * hydrates the markup (main.jsx, hydrateRoot).
 *
 * There is no SPA fallback on Vercel: unknown paths get dist/404.html with a
 * real 404 status, so every page must be listed in src/routes.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const ssrEntry = path.join(root, '.prerender-ssr', 'entry-server.js');

// Read the client-built HTML as the template (has hashed asset references).
const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

const {
    render,
    prerenderRoutes,
    seoManifest,
    SITE_ORIGIN,
    NOT_FOUND_ROUTE,
    organizationSchema,
    websiteSchema,
    FIRM,
    PRINCIPAL,
    stats,
    placements,
    faqs,
    insights,
} = await import(pathToFileURL(ssrEntry).href);

/** Escaping for text placed inside an HTML attribute value. */
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** Escaping for text placed inside an element (e.g. <title>). */
const text = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Replace the content="…" of a <meta> matched by `matcher`, if present. */
function setMetaContent(head, matcher, value) {
    const re = new RegExp(`(<meta[^>]*${matcher}[^>]*content=")([^"]*)(")`, 'i');
    return re.test(head) ? head.replace(re, `$1${attr(value)}$3`) : head;
}

/** Markdown mirror path for a route ('/' → '/index.md', '/about' → '/about.md'). */
const mdPathForRoute = (route) => (route === '/' ? '/index.md' : `${route}.md`);

/** Decode common HTML entities produced by React's renderToString. */
function decodeEntities(str) {
    return str
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#x27;|&#39;/g, "'")
        .replace(/&mdash;/g, '—')
        .replace(/&ndash;/g, '–')
        .replace(/&rsquo;/g, '’')
        .replace(/&lsquo;/g, '‘')
        .replace(/&rdquo;/g, '”')
        .replace(/&ldquo;/g, '“')
        .replace(/&middot;/g, '·')
        .replace(/&rarr;/g, '→')
        .replace(/&larr;/g, '←')
        .replace(/&copy;/g, '©')
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

/**
 * Convert the prerendered <main> HTML of a route into clean, readable Markdown
 * for AI agents (`*.md` mirrors and `llms-full.txt`).
 */
function htmlToMarkdown(route, appHtml, seo) {
    const mainMatch = appHtml.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    let src = mainMatch ? mainMatch[1] : appHtml;

    // Strip decorative SVGs, odometer visual reels (keep sr-only value), forms, and scripts.
    src = src
        .replace(/<svg[\s\S]*?<\/svg>/gi, '')
        .replace(/<span[^>]*class="[^"]*\bodo\b[^"]*"[^>]*>[\s\S]*?<\/span>(?=\s*<\/span>)/gi, '')
        .replace(/<span[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/gi, '')
        .replace(
            /<form[\s\S]*?<\/form>/gi,
            '\n\n*(Interactive contact form available at the canonical URL above.)*\n\n',
        );

    // Convert tables to GitHub-flavored Markdown tables.
    src = src.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_, tableInner) => {
        const rows = [...tableInner.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) =>
            [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
                decodeEntities(c[1].replace(/<[^>]+>/g, ''))
                    .replace(/\s+/g, ' ')
                    .trim(),
            ),
        );
        if (!rows.length) return '';
        const header = `| ${rows[0].join(' | ')} |`;
        const sep = `| ${rows[0].map(() => '---').join(' | ')} |`;
        const body = rows.slice(1).map((r) => `| ${r.join(' | ')} |`);
        return `\n\n${[header, sep, ...body].join('\n')}\n\n`;
    });

    // Convert links with hrefs to Markdown links (resolve root-relative paths).
    src = src.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, label) => {
        const cleanLabel = decodeEntities(label.replace(/<[^>]+>/g, ''))
            .replace(/\s+/g, ' ')
            .trim();
        if (!cleanLabel) return '';
        const fullHref = href.startsWith('/') ? `${SITE_ORIGIN}${href}` : href;
        return `[${cleanLabel}](${fullHref})`;
    });

    // Block elements → Markdown syntax.
    src = src
        .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n\n# $1\n\n')
        .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n')
        .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n### $1\n\n')
        .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n#### $1\n\n')
        .replace(/<summary[^>]*>([\s\S]*?)<\/summary>/gi, '\n\n### $1\n\n')
        .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, q) => {
            const clean = decodeEntities(q.replace(/<[^>]+>/g, ''))
                .replace(/\s+/g, ' ')
                .trim();
            return `\n\n> ${clean}\n\n`;
        })
        .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
        .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
        .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|section|article|header|details|ul|ol)>/gi, '\n\n')
        .replace(/<[^>]+>/g, '');

    const bodyMd = decodeEntities(src)
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n[ \t]+/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    const canonical = SITE_ORIGIN + (route === '/' ? '/' : route);
    const metaLines = [
        `> Source: ${canonical}`,
        seo.description ? `> Summary: ${seo.description}` : null,
        seo.lastmod ? `> Published: ${seo.lastmod}` : null,
    ].filter(Boolean);

    return `${metaLines.join('\n')}\n\n${bodyMd}\n`;
}

/** Build /.well-known/firm.json for automated agents, MCP tools, and directories. */
function buildFirmJson() {
    return JSON.stringify(
        {
            schemaVersion: '1.0',
            name: FIRM.name,
            shortName: FIRM.shortName,
            url: SITE_ORIGIN,
            description: organizationSchema.description,
            principal: {
                name: PRINCIPAL.name,
                title: PRINCIPAL.jobTitle,
                email: FIRM.email,
                linkedin: PRINCIPAL.linkedin,
                profileUrl: `${SITE_ORIGIN}/about`,
            },
            location: {
                city: FIRM.city,
                region: FIRM.region,
                country: FIRM.country,
                marketsServed: ['Washington, D.C.', 'New York City', 'United States (Nationwide)'],
            },
            contact: {
                email: FIRM.email,
                linkedin: PRINCIPAL.linkedin,
                contactPage: `${SITE_ORIGIN}/contact`,
            },
            services: organizationSchema.hasOfferCatalog.itemListElement.map((o) => ({
                name: o.itemOffered.name,
                description: o.itemOffered.description,
            })),
            specializations: organizationSchema.knowsAbout,
            metrics: stats,
            selectedPlacements: placements,
            faqs: faqs.map(({ q, a }) => ({ question: q, answer: a })),
            insights: insights.map((a) => ({
                title: a.title,
                slug: a.slug,
                category: a.category,
                datePublished: a.date,
                readingTime: a.readingTime,
                description: a.description,
                url: `${SITE_ORIGIN}/insights/${a.slug}`,
                markdownUrl: `${SITE_ORIGIN}/insights/${a.slug}.md`,
            })),
            discovery: {
                llmsTxt: `${SITE_ORIGIN}/llms.txt`,
                llmsFullTxt: `${SITE_ORIGIN}/llms-full.txt`,
                sitemap: `${SITE_ORIGIN}/sitemap.xml`,
                rssFeed: `${SITE_ORIGIN}/feed.xml`,
                pages: prerenderRoutes.map((route) => ({
                    path: route,
                    url: SITE_ORIGIN + (route === '/' ? '/' : route),
                    markdownUrl: SITE_ORIGIN + mdPathForRoute(route),
                    title: seoManifest[route].title,
                    description: seoManifest[route].description,
                })),
            },
        },
        null,
        2,
    );
}

/** Append tags just before </head>. */
const intoHead = (head, tags) => head.replace('</head>', `  ${tags.join('\n  ')}\n</head>`);

async function buildPage(route) {
    const seo = seoManifest[route];
    if (!seo) throw new Error(`prerender: no SEO manifest entry for ${route}`);
    const isNotFound = route === NOT_FOUND_ROUTE;
    const appHtml = await render(route);

    // React 19 hoists <title>/<meta> rendered by <Seo> to the top of the
    // markup, and emits resource hints (the hero image preload) the same way.
    // Lift them all out of the body: metadata is written from the manifest
    // below, and hints belong in <head>.
    const preloads = appHtml.match(/<link\s+rel="preload"[^>]*>/gi) || [];
    const body = appHtml
        .replace(/<title>[\s\S]*?<\/title>/i, '')
        .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, '')
        .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, '')
        .replace(/<link\s+rel="preload"[^>]*>/gi, '');

    const canonical = SITE_ORIGIN + (route === '/' ? '/' : route);
    const isArticle = route.startsWith('/insights/');

    // --- <head> rewrites -------------------------------------------------
    let head = template;
    head = head.replace(/<title>[\s\S]*?<\/title>/i, `<title>${text(seo.title)}</title>`);
    head = setMetaContent(head, 'name="description"', seo.description);
    head = setMetaContent(head, 'property="og:title"', seo.title);
    head = setMetaContent(head, 'name="twitter:title"', seo.title);
    head = setMetaContent(head, 'property="og:description"', seo.description);
    head = setMetaContent(head, 'name="twitter:description"', seo.description);

    const extra = [];
    if (isNotFound) {
        // No canonical, no og:url, and keep it out of the index.
        head = head.replace(/\s*<meta\s+property="og:url"[^>]*>/i, '');
        extra.push('<meta name="robots" content="noindex" />');
    } else {
        head = setMetaContent(head, 'property="og:url"', canonical);
        extra.push(`<link rel="canonical" href="${canonical}" />`);
        extra.push(
            `<link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}${mdPathForRoute(route)}" />`,
        );
    }

    if (seo.image) {
        head = setMetaContent(head, 'property="og:image"', seo.image);
        head = setMetaContent(head, 'name="twitter:image"', seo.image);
        if (seo.imageAlt) head = setMetaContent(head, 'property="og:image:alt"', seo.imageAlt);
    }

    if (isArticle) {
        head = setMetaContent(head, 'property="og:type"', 'article');
        if (seo.lastmod)
            extra.push(`<meta property="article:published_time" content="${seo.lastmod}" />`);
        // jsonLd may be an array of nodes; the BlogPosting is the first.
        const posting = Array.isArray(seo.jsonLd) ? seo.jsonLd[0] : seo.jsonLd;
        if (posting?.author?.name)
            extra.push(`<meta property="article:author" content="${attr(posting.author.name)}" />`);
    }

    // Site-wide business entity + website nodes, on every page.
    extra.push(
        `<script type="application/ld+json" id="jsonld-org">${JSON.stringify([organizationSchema, websiteSchema])}</script>`,
    );

    // Per-page JSON-LD (id matches the page's useJsonLd id → no client dup).
    if (seo.jsonLd) {
        extra.push(
            `<script type="application/ld+json" id="${seo.jsonLdId}">${JSON.stringify(seo.jsonLd)}</script>`,
        );
    }

    head = intoHead(head, [...extra, ...preloads]);

    // Inject rendered content into the root container.
    return {
        html: head.replace(/<div id="root">\s*<\/div>/i, `<div id="root">${body}</div>`),
        markdown: isNotFound ? null : htmlToMarkdown(route, body, seo),
    };
}

/** Cheap post-build checks for the failure modes this pipeline has had. */
function verify(route, html) {
    const problems = [];
    if (/&amp;#x?\d+;|&amp;(quot|lt|gt|amp);/.test(html)) problems.push('double-escaped entity');
    if ((html.match(/<title>/g) || []).length !== 1) problems.push('expected exactly one <title>');
    if ((html.match(/name="description"/g) || []).length !== 1)
        problems.push('expected exactly one meta description');
    if (route !== '/' && /hero_background/.test(html))
        problems.push('hero image referenced off the home page');
    if (
        route !== NOT_FOUND_ROUTE &&
        !html.includes(
            `<link rel="canonical" href="${SITE_ORIGIN}${route === '/' ? '/' : route}" />`,
        )
    ) {
        problems.push('canonical missing or wrong');
    }
    if (/<div id="root"><\/div>/.test(html)) problems.push('empty root (nothing rendered)');
    for (const m of html.matchAll(
        /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    )) {
        try {
            JSON.parse(m[1]);
        } catch {
            problems.push('invalid JSON-LD');
        }
    }
    if (problems.length) {
        throw new Error(`prerender check failed for ${route}: ${problems.join('; ')}`);
    }
}

function buildSitemap() {
    const urls = prerenderRoutes.map((route) => {
        const seo = seoManifest[route];
        const loc = SITE_ORIGIN + (route === '/' ? '/' : route);
        const lastmod = seo.lastmod ? `\n    <lastmod>${seo.lastmod}</lastmod>` : '';
        return `  <url>\n    <loc>${loc}</loc>${lastmod}\n  </url>`;
    });
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

let count = 0;
const markdownByRoute = new Map();
for (const route of [...prerenderRoutes, NOT_FOUND_ROUTE]) {
    const { html, markdown } = await buildPage(route);
    verify(route, html);
    let outPath;
    if (route === '/') outPath = path.join(distDir, 'index.html');
    else if (route === NOT_FOUND_ROUTE) outPath = path.join(distDir, '404.html');
    else outPath = path.join(distDir, route, 'index.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, 'utf-8');
    if (markdown) {
        const mdOut = path.join(distDir, mdPathForRoute(route).replace(/^\//, ''));
        fs.mkdirSync(path.dirname(mdOut), { recursive: true });
        fs.writeFileSync(mdOut, markdown, 'utf-8');
        markdownByRoute.set(route, markdown);
    }
    count += 1;
    console.log(`  prerendered  ${route}  →  ${path.relative(root, outPath)}`);
}

/** RSS 2.0 feed of the Insights articles, newest first. */
function buildFeed() {
    const esc = (v) => text(String(v)).replace(/"/g, '&quot;');
    const articles = prerenderRoutes
        .filter((r) => r.startsWith('/insights/'))
        .map((r) => ({ route: r, seo: seoManifest[r] }))
        .sort((x, y) => (x.seo.lastmod < y.seo.lastmod ? 1 : -1));
    const rfc822 = (iso) => new Date(iso + 'T12:00:00Z').toUTCString();
    const items = articles.map(({ route, seo }) => {
        const url = SITE_ORIGIN + route;
        const title = seo.title.replace(/ \| Sycamore Creek Consulting$/, '');
        const enclosure = seo.image
            ? `\n      <enclosure url="${seo.image}" type="image/jpeg" length="0" />`
            : '';
        return `    <item>
      <title>${esc(title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rfc822(seo.lastmod)}</pubDate>
      <description>${esc(seo.description)}</description>${enclosure}
    </item>`;
    });
    const latest = articles[0] ? rfc822(articles[0].seo.lastmod) : new Date().toUTCString();
    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Sycamore Creek Consulting — Insights</title>
    <link>${SITE_ORIGIN}/insights</link>
    <atom:link href="${SITE_ORIGIN}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Field notes on hiring scarce technical talent: compensation, recruiting models, and how to reach the engineers who are not looking.</description>
    <language>en-us</language>
    <lastBuildDate>${latest}</lastBuildDate>
${items.join('\n')}
  </channel>
</rss>
`;
}

// llms.txt is authored in public/ with {{FIRM_EMAIL}}-style tokens so contact
// details stay in src/data/firm.js.
const llmsPath = path.join(distDir, 'llms.txt');
const llmsContent = fs
    .readFileSync(llmsPath, 'utf-8')
    .replace(/\{\{FIRM_EMAIL\}\}/g, FIRM.email)
    .replace(/\{\{PRINCIPAL_LINKEDIN\}\}/g, FIRM.sameAs[0]);
fs.writeFileSync(llmsPath, llmsContent, 'utf-8');

// llms-full.txt: complete Markdown corpus of the entire site in one file.
const fullSections = prerenderRoutes
    .filter((r) => r !== '/privacy')
    .map((route) => {
        const title = seoManifest[route].title;
        return `---\n\n<!-- Route: ${route} | ${title} -->\n\n${markdownByRoute.get(route)}`;
    });
const llmsFull = [
    `# ${FIRM.name} — Complete Site Context`,
    '',
    `> Full plain-text/Markdown corpus of ${SITE_ORIGIN}, generated at build time from the canonical pages. For the compact index, see ${SITE_ORIGIN}/llms.txt. For structured JSON, see ${SITE_ORIGIN}/.well-known/firm.json.`,
    '',
    `Contact: ${FIRM.email} | LinkedIn: ${PRINCIPAL.linkedin}`,
    '',
    ...fullSections,
].join('\n');
fs.writeFileSync(path.join(distDir, 'llms-full.txt'), llmsFull, 'utf-8');

// /.well-known/firm.json: CORS-enabled structured profile for agents & tools.
const wellKnownDir = path.join(distDir, '.well-known');
fs.mkdirSync(wellKnownDir, { recursive: true });
fs.writeFileSync(path.join(wellKnownDir, 'firm.json'), buildFirmJson() + '\n', 'utf-8');

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemap(), 'utf-8');
fs.writeFileSync(path.join(distDir, 'feed.xml'), buildFeed(), 'utf-8');
console.log(`  generated    ${markdownByRoute.size} markdown mirrors (*.md)`);
console.log('  generated    llms-full.txt');
console.log('  generated    .well-known/firm.json');
console.log('  generated    feed.xml');
console.log(`  generated    sitemap.xml  (${prerenderRoutes.length} urls)`);
console.log(`\n✓ prerendered ${count} page${count === 1 ? '' : 's'}`);

// Tidy the intermediate SSR bundle so it never ships.
fs.rmSync(path.join(root, '.prerender-ssr'), { recursive: true, force: true });
