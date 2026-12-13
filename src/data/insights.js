/**
 * Insights / articles registry — single source of truth for metadata.
 *
 * Consumed by:
 *   - src/pages/Insights.jsx           → renders the article index cards
 *   - src/pages/insights/*.jsx         → each article reads its own entry for the byline/date
 *   - src/seo/seoData.js               → derives BlogPosting JSON-LD per article
 *   - scripts/prerender.js (indirect)  → routes come from seoData.prerenderRoutes
 *
 * Article *bodies* live in their page components (they are richly formatted).
 * This file holds only the shared metadata so titles, descriptions, dates, and
 * URLs never drift between the visible page, the index card, and the schema.
 *
 * `slug` is the path segment under /insights. Keep dates in ISO (YYYY-MM-DD).
 */
import { FIRM, PRINCIPAL } from './firm.js';

export const AUTHOR = {
    name: PRINCIPAL.name,
    title: `${PRINCIPAL.jobTitle}, ${FIRM.name}`,
    url: PRINCIPAL.linkedin,
    bio: 'Owen runs every Sycamore Creek search personally, from scoping to signed offer. Before founding the firm he built and scaled recruiting functions inside high-growth startups and global institutions, hiring across the full seniority spectrum in cleared, defense, and AI-native engineering.',
};

/**
 * Other articles to suggest at the foot of `slug`: same category first, then
 * the most recent, never the article itself.
 */
export function relatedInsights(slug, count = 2) {
    const current = insightBySlug[slug];
    const others = insights.filter((a) => a.slug !== slug);
    const same = others.filter((a) => a.category === current?.category);
    const rest = others.filter((a) => a.category !== current?.category);
    return [...same, ...rest].slice(0, count);
}

export const insights = [
    {
        slug: 'recursive-self-improvement-top-expert-ai',
        title: 'Recursive Self-Improvement Is No Longer Theory — and AI Is Crossing Into Top-Expert Dominance',
        ogTitle: 'RSI Is No Longer Theory',
        description:
            'What METR’s time-horizon data, Anthropic’s December 2026 Risk Report, Google DeepMind’s AlphaEvolve, and RAND’s October 2026 RSI study mean for the dawn of top-expert AI — and for the teams we build.',
        excerpt:
            'Recursive self-improvement has moved from a speculative alignment scenario to an empirical engineering reality. Four frontier safety and capability signals show we are at the dawn of AI becoming top-expert dominant in every field — and why most org charts are still hiring for the world that just ended.',
        category: 'AI & Talent Strategy',
        date: '2026-12-12',
        readingTime: '8 min read',
    },
    {
        slug: 'how-to-hire-executives',
        title: 'How to Hire Executives: Running a VP and C-Level Search That Actually Sticks',
        ogTitle: 'How to Hire Executives That Stick',
        description:
            'A practical guide to executive search — hiring a VP of Engineering, General Counsel, or other senior leader: how it differs from every other hire, how to define the role, where the candidates are, and how to evaluate and close them.',
        excerpt:
            'An executive hire is the highest-leverage and highest-risk decision a company makes. The wrong VP sets a team back a year; the right one compounds for years. Here is how to run a senior search deliberately — and why the usual hiring playbook breaks at this level.',
        category: 'Executive Search',
        date: '2026-07-08',
        readingTime: '10 min read',
    },
    {
        slug: 'how-to-hire-product-leaders',
        title: 'How to Hire Product Leaders: Staff PMs, Principal Designers, and Directors of Product',
        ogTitle: 'How to Hire Product Leaders',
        description:
            'A hiring manager’s guide to recruiting senior product talent — staff and principal product managers and designers, and directors of product: how to scope the role, read judgment on a résumé, and evaluate leaders whose main output is decisions, not artifacts.',
        excerpt:
            'Senior product roles are where hiring goes wrong quietly. The résumés all look strong, everyone interviews well, and the gap between a good staff PM and a great one is almost invisible until the work ships. Here is how to hire product leaders on judgment, not polish.',
        category: 'Product Leadership',
        date: '2026-07-01',
        readingTime: '9 min read',
    },
    {
        slug: 'cleared-defense-ai-engineer-salary-guide-dc',
        title: 'Cleared & Defense AI/ML Engineer Salary Guide (DC & Northern Virginia, 2026)',
        ogTitle: 'Cleared & Defense AI Salary Guide (2026)',
        description:
            'What cleared and defense-sector AI, ML, and FPGA engineers actually earn in the DC / Northern Virginia market in 2026 — base, total comp, and the premiums driven by clearance level and scarcity.',
        excerpt:
            'Clearance level, not just seniority, is the single biggest multiplier on engineering compensation in the DC market. Here is how the numbers break down in 2026 — and why the posted salary band is almost never the real one.',
        category: 'Compensation',
        date: '2026-06-24',
        readingTime: '7 min read',
    },
    {
        slug: 'retained-vs-contingency-vs-embedded-recruiting',
        title: 'Retained vs. Contingency vs. Embedded Recruiting: Which Model Should You Use?',
        ogTitle: 'Retained vs. Contingency vs. Embedded',
        description:
            'A practical comparison of the three ways to buy recruiting help — retained search, contingency recruiting, and embedded recruiting — with a decision framework for which fits which hiring problem.',
        excerpt:
            'Most hiring teams choose a recruiting model by habit or by whoever emailed them last. The three models solve genuinely different problems. Here is a straight comparison and a simple way to pick.',
        category: 'Hiring Strategy',
        date: '2026-06-17',
        readingTime: '8 min read',
    },
    {
        slug: 'how-to-hire-fpga-engineers',
        title: 'How to Hire FPGA Engineers (When Almost None of Them Are Looking)',
        ogTitle: 'How to Hire FPGA Engineers',
        description:
            'A hiring manager’s guide to recruiting FPGA and hardware engineers: why the talent pool is so thin, how to write a role that lands, where the candidates actually are, and how to evaluate them.',
        excerpt:
            'FPGA engineering is one of the tightest talent markets in tech: a small population, deeply specialized, and almost entirely passive. A job posting will not reach them. Here is what works instead.',
        category: 'Technical Hiring',
        date: '2026-06-10',
        readingTime: '9 min read',
    },
];

/** Convenience lookup by slug. */
export const insightBySlug = Object.fromEntries(insights.map((a) => [a.slug, a]));
