/**
 * Centralized SEO manifest — one entry per route.
 *
 * Each entry carries the page's <title>, meta description, and (optionally)
 * the JSON-LD block for that page. It is consumed by:
 *   - src/components/Seo.jsx       → renders <title>/<meta>, sets the canonical,
 *                                    injects JSON-LD at runtime
 *   - scripts/prerender.js         → writes the same values into the static
 *                                    <head> of dist/<route>/index.html and
 *                                    generates sitemap.xml
 *
 * Because both read the same object, what crawlers and AI answer engines see
 * in the raw HTML can never drift from what the page renders.
 *
 * Routes themselves come from src/routes.js; this file only describes them.
 */
import { faqs } from '../data/faqs.js';
import { insights, insightBySlug, AUTHOR } from '../data/insights.js';
import { FIRM, PRINCIPAL } from '../data/firm.js';
import { routePaths, NOT_FOUND_ROUTE } from '../routes.js';

export const SITE_ORIGIN = FIRM.origin;
const BRAND = FIRM.name;
const LOGO = {
    '@type': 'ImageObject',
    url: `${SITE_ORIGIN}/logo.png`,
    width: 512,
    height: 512,
};
const ORG = {
    '@type': 'Organization',
    name: BRAND,
    url: SITE_ORIGIN,
    logo: LOGO,
};

/* ------------------------------------------------------------------ */
/* Structured data                                                     */
/* ------------------------------------------------------------------ */

/**
 * The business entity. Emitted into <head> on every page by the prerender
 * (id "jsonld-org"); nothing is hard-coded in index.html any more, so the
 * contact details here come from src/data/firm.js like everywhere else.
 */
export const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: BRAND,
    alternateName: FIRM.shortName,
    url: SITE_ORIGIN,
    logo: LOGO,
    image: `${SITE_ORIGIN}/og-image.jpg`,
    description:
        'Sycamore Creek Consulting is a boutique talent advisory firm specializing in retained search and recruiting for technical and leadership roles. Founded and operated by Owen Howe, the firm focuses on sourcing passive talent — candidates who are not actively looking — for high-growth startups and established institutions in Washington D.C. and New York City.',
    founder: {
        '@type': 'Person',
        name: PRINCIPAL.name,
        jobTitle: PRINCIPAL.jobTitle,
        email: FIRM.email,
        url: `${SITE_ORIGIN}/about`,
        sameAs: PRINCIPAL.linkedin,
    },
    address: {
        '@type': 'PostalAddress',
        addressLocality: FIRM.city,
        addressRegion: FIRM.region,
        addressCountry: FIRM.country,
    },
    areaServed: [
        { '@type': 'City', name: 'Washington, D.C.' },
        { '@type': 'City', name: 'New York City' },
        { '@type': 'Country', name: 'United States' },
    ],
    contactPoint: { '@type': 'ContactPoint', email: FIRM.email, contactType: 'Business Inquiries' },
    sameAs: FIRM.sameAs,
    priceRange: '$$$$',
    knowsAbout: [
        'Retained executive search',
        'Technical recruiting',
        'Talent acquisition strategy',
        'Passive candidate sourcing',
        'Compensation benchmarking',
        'AI and LLM engineer hiring',
        'FPGA engineer recruiting',
        'Defense sector recruiting',
        'Startup team building',
        'Embedded recruiting',
        'Offer negotiation',
    ],
    hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Talent Advisory Services',
        itemListElement: [
            {
                '@type': 'Offer',
                itemOffered: {
                    '@type': 'Service',
                    name: 'Retained Search',
                    description:
                        'End-to-end search ownership for critical hires. Includes market mapping, candidate scorecard development, outreach, evaluation, and offer negotiation. Best for senior technical leadership, niche engineering roles, and confidential replacements where the talent pool is small and the stakes are high.',
                },
            },
            {
                '@type': 'Offer',
                itemOffered: {
                    '@type': 'Service',
                    name: 'Embedded Recruiting',
                    description:
                        "Direct integration into the client's team for a defined engagement period. Operates inside client ATS, attends standups, and functions as an extension of the internal recruiting function without the overhead of a full-time hire. Best for startups scaling rapidly after a funding round.",
                },
            },
            {
                '@type': 'Offer',
                itemOffered: {
                    '@type': 'Service',
                    name: 'Strategic Talent Advising',
                    description:
                        'Advisory on compensation architecture, interview design, employer positioning, and organizational planning for teams in transition. Best for founders losing candidates and leadership navigating AI-driven workforce restructuring.',
                },
            },
        ],
    },
};

/** Site-wide WebSite node (pairs with the organization). */
export const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    url: SITE_ORIGIN,
    name: BRAND,
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
};

/** Person schema for the founder (About page). */
export const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: PRINCIPAL.name,
    jobTitle: PRINCIPAL.jobTitle,
    email: FIRM.email,
    url: `${SITE_ORIGIN}/about`,
    worksFor: { '@type': 'Organization', name: BRAND, url: SITE_ORIGIN },
    knowsAbout: [
        'Retained executive search',
        'Technical recruiting',
        'Passive candidate sourcing',
        'AI and LLM engineer hiring',
        'Compensation benchmarking',
    ],
    sameAs: [AUTHOR.url],
};

/** Service list schema (Services page). */
export const servicesSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${BRAND} — Talent Advisory Services`,
    itemListElement: [
        {
            '@type': 'Service',
            name: 'Retained Search',
            provider: { '@type': 'Organization', name: BRAND },
            description:
                'End-to-end search ownership for critical hires: market mapping, candidate scorecard, outreach, evaluation, and offer negotiation. Best for senior technical leadership, niche engineering roles, and confidential replacements.',
        },
        {
            '@type': 'Service',
            name: 'Embedded Recruiting',
            provider: { '@type': 'Organization', name: BRAND },
            description:
                "Direct integration into the client's team for a defined engagement period, operating inside the client ATS as an extension of the internal recruiting function. Best for startups scaling rapidly after a funding round.",
        },
        {
            '@type': 'Service',
            name: 'Strategic Advising',
            provider: { '@type': 'Organization', name: BRAND },
            description:
                'Advisory on compensation architecture, interview design, employer positioning, and organizational planning for teams in transition. Best for founders losing candidates and leadership navigating AI-driven workforce restructuring.',
        },
    ],
};

/** FAQPage schema, derived from the shared faqs array. */
export const faqPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
    })),
};

/** Social card for an article (generated by scripts/og-cards.js). */
export const articleImage = (slug) => `${SITE_ORIGIN}/og/${slug}.jpg`;

/**
 * Structured data for a single article: the BlogPosting itself (with the
 * image Google requires for Article rich results) plus a BreadcrumbList.
 * Serialised together as one JSON-LD array.
 */
export function articleSchema(slug) {
    const a = insightBySlug[slug];
    if (!a) return null;
    const url = `${SITE_ORIGIN}/insights/${a.slug}`;
    return [
        {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: a.title,
            description: a.description,
            image: {
                '@type': 'ImageObject',
                url: articleImage(a.slug),
                width: 1200,
                height: 630,
            },
            datePublished: a.date,
            dateModified: a.date,
            author: {
                '@type': 'Person',
                name: AUTHOR.name,
                jobTitle: 'Founder & Principal',
                url: `${SITE_ORIGIN}/about`,
                sameAs: [AUTHOR.url],
            },
            publisher: ORG,
            mainEntityOfPage: { '@type': 'WebPage', '@id': url },
            url,
        },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
                {
                    '@type': 'ListItem',
                    position: 2,
                    name: 'Insights',
                    item: `${SITE_ORIGIN}/insights`,
                },
                { '@type': 'ListItem', position: 3, name: a.title, item: url },
            ],
        },
    ];
}

/** Breadcrumb helper for top-level interior pages. */
const pageBreadcrumb = (name, path) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name, item: `${SITE_ORIGIN}${path}` },
    ],
});

/** HowTo schema for the 7-stage retained search methodology (/process). */
export const processSchema = [
    {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How a Retained Search Works at Sycamore Creek Consulting',
        description:
            'Seven-stage principal-led retained search methodology — from discovery and scorecard through market mapping, passive outreach, structured evaluation, offer close, and onboarding follow-through.',
        totalTime: 'P58D',
        step: [
            {
                '@type': 'HowToStep',
                position: 1,
                name: 'Discovery & Intake',
                text: 'Deep alignment on the business context, team dynamics, technical bar, and what success looks like in the first year.',
            },
            {
                '@type': 'HowToStep',
                position: 2,
                name: 'The Scorecard',
                text: 'Define an explicit technical and cultural evaluation standard so every stakeholder evaluates candidates against the same bar.',
            },
            {
                '@type': 'HowToStep',
                position: 3,
                name: 'Market Map',
                text: 'Map where the right passive talent sits, including compensation benchmarks and competitor organizational structures.',
            },
            {
                '@type': 'HowToStep',
                position: 4,
                name: 'Outreach & Engagement',
                text: 'Discreet, high-touch direct outreach by the principal to passive candidates who are not on job boards.',
            },
            {
                '@type': 'HowToStep',
                position: 5,
                name: 'Evaluation',
                text: 'Structured assessment against the scorecard with detailed written candidate write-ups rather than raw résumé forwarding.',
            },
            {
                '@type': 'HowToStep',
                position: 6,
                name: 'Offer & Close',
                text: 'Compensation framing, counter-offer risk management, and close orchestration through signed offer.',
            },
            {
                '@type': 'HowToStep',
                position: 7,
                name: 'Follow-Through',
                text: 'Onboarding support through the critical first weeks and full handover of market intelligence gathered during the search.',
            },
        ],
    },
    pageBreadcrumb('Process', '/process'),
];

/** ContactPage schema (/contact). */
export const contactPageSchema = [
    {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: `Contact ${PRINCIPAL.name} | ${BRAND}`,
        url: `${SITE_ORIGIN}/contact`,
        mainEntity: { '@id': `${SITE_ORIGIN}/#organization` },
    },
    pageBreadcrumb('Contact', '/contact'),
];

/** CollectionPage schema listing all articles (for the /insights index). */
export const insightsIndexSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Insights — ${BRAND}`,
    url: `${SITE_ORIGIN}/insights`,
    hasPart: insights.map((a) => ({
        '@type': 'BlogPosting',
        headline: a.title,
        url: `${SITE_ORIGIN}/insights/${a.slug}`,
        datePublished: a.date,
    })),
};

/* ------------------------------------------------------------------ */
/* Per-route manifest                                                  */
/* ------------------------------------------------------------------ */

/**
 * Titles lead with what the page is about and end with the brand; keep them
 * under ~60 characters so they don't truncate in results.
 */
const pages = {
    '/': {
        title: 'Retained Search for Cleared, Defense & AI Engineering | Sycamore Creek',
        description:
            "We find the people who aren't looking. Sycamore Creek is a boutique retained search and talent advisory firm for cleared, defense, and AI-native engineering hiring — rooted in DC and NYC, placing nationwide.",
    },
    '/about': {
        title: 'Owen Howe, Founder — Sycamore Creek Consulting, Washington DC',
        description:
            "Owen Howe, Founder and Principal of Sycamore Creek Consulting — built for the searches others can't close. Boutique talent advisory in Washington, D.C.",
        jsonLdId: 'jsonld-about-person',
        jsonLd: [personSchema, pageBreadcrumb('About', '/about')],
    },
    '/services': {
        title: 'Retained Search, Embedded Recruiting & Talent Advisory | Sycamore Creek',
        description:
            'Retained search, embedded recruiting, and strategic talent advising for high-growth teams. Engagements structured around outcomes, not billable hours.',
        jsonLdId: 'jsonld-services',
        jsonLd: [servicesSchema, pageBreadcrumb('Services', '/services')],
    },
    '/process': {
        title: 'How a Retained Search Works, Step by Step | Sycamore Creek',
        description:
            'How a Sycamore Creek retained search works — from discovery and scorecard to market mapping, outreach, evaluation, offer, and follow-through. A partnership, not a transaction.',
        jsonLdId: 'jsonld-process',
        jsonLd: processSchema,
    },
    '/track-record': {
        title: 'Placements in Cleared, Defense & AI Hiring — Results | Sycamore Creek',
        description:
            '$50M+ in compensation negotiated. 87% offer acceptance, 96% of searches filled, 58-day average time to fill. Placements across stealth research labs, global media organizations, and high-growth startups in DC and NYC.',
        jsonLdId: 'jsonld-track-record',
        jsonLd: pageBreadcrumb('Track Record', '/track-record'),
    },
    '/for-candidates': {
        title: 'Confidential Representation for Cleared & AI Engineers | Sycamore Creek',
        description:
            'For exceptional engineers and leaders in the cleared, defense, and AI-native world. A confidential relationship with a principal who treats candidates as carefully as clients.',
        jsonLdId: 'jsonld-for-candidates',
        jsonLd: pageBreadcrumb('For Candidates', '/for-candidates'),
    },
    '/contact': {
        title: 'Contact Owen Howe | Sycamore Creek Consulting',
        description:
            'Start a conversation with Owen Howe. Every engagement begins with a direct conversation with the principal. No pitch decks, no pressure.',
        jsonLdId: 'jsonld-contact',
        jsonLd: contactPageSchema,
    },
    '/faq': {
        title: 'Retained Search FAQ — Fees, Timelines, Cleared Hiring | Sycamore Creek',
        description:
            'Answers to common questions about retained search, recruiting fees, timelines, cleared and defense hiring, embedded recruiting, and how Sycamore Creek works.',
        jsonLdId: 'jsonld-faq',
        jsonLd: [faqPageSchema, pageBreadcrumb('FAQ', '/faq')],
    },
    '/insights': {
        title: 'Insights on Technical & Executive Hiring | Sycamore Creek',
        description:
            'Field notes on technical and executive hiring — compensation benchmarks, recruiting models, and how to hire scarce engineering talent in defense, AI, and hardware.',
        jsonLdId: 'jsonld-insights',
        jsonLd: [insightsIndexSchema, pageBreadcrumb('Insights', '/insights')],
    },
    '/privacy': {
        title: 'Privacy | Sycamore Creek Consulting',
        description:
            'What sycamorecreekconsulting.com collects (contact form, analytics), why, who processes it, and how to ask us to correct or delete your information.',
    },
    ...Object.fromEntries(
        insights.map((a) => [
            `/insights/${a.slug}`,
            {
                title: `${a.title} | ${BRAND}`,
                description: a.description,
                lastmod: a.date,
                image: articleImage(a.slug),
                imageAlt: a.title,
                jsonLdId: `jsonld-article-${a.slug}`,
                jsonLd: articleSchema(a.slug),
            },
        ]),
    ),
    [NOT_FOUND_ROUTE]: {
        title: `Page Not Found | ${BRAND}`,
        description: `The page you're looking for doesn't exist or has moved. ${BRAND} — boutique retained search for cleared, defense, and AI-native engineering.`,
        noindex: true,
    },
};

// Every route must be described, and every description must be a route.
for (const p of routePaths) {
    if (!pages[p]) throw new Error(`seoData: no SEO entry for route ${p}`);
}
for (const p of Object.keys(pages)) {
    if (p !== NOT_FOUND_ROUTE && !routePaths.includes(p)) {
        throw new Error(`seoData: SEO entry ${p} is not a route in routes.js`);
    }
}

export const seoManifest = pages;

/** Every route the prerender script should emit as static HTML. */
export const prerenderRoutes = routePaths;
