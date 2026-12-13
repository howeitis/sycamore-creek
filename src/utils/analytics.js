import { track } from '@vercel/analytics';

/**
 * Lightweight analytics event helper (GA4 + Vercel Web Analytics).
 *
 * gtag is loaded async in index.html; Vercel Web Analytics is mounted in App.
 * Both no-op safely when unavailable — during local dev, SSR/prerendering,
 * when an ad blocker strips the script, or before the tag finishes loading —
 * so callers never need to guard.
 *
 * @param {string} name   Event name (e.g. 'cta_click', 'generate_lead').
 * @param {object} params Optional flat event parameters (string/number/boolean/null).
 */
export function trackEvent(name, params = {}) {
    if (typeof window === 'undefined') return;
    if (typeof window.gtag === 'function') {
        window.gtag('event', name, params);
    }
    track(name, params);
}
