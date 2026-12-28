// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import netlify from '@astrojs/netlify';
import keystatic from '@keystatic/astro';
import sitemap from '@astrojs/sitemap';
import reviewThreads from './integrations/review-threads.mjs'; // dev only: review threads (?review), never in the build
import devPages from './integrations/dev-pages.mjs'; // dev only: the older designs and versions (src/dev-pages/)

// https://astro.build/config
export default defineConfig({
  site: 'https://zakariaelkhachia.com',
  integrations: [
    react(), markdoc(), keystatic(), reviewThreads(), devPages(),
    // sitemap-index.xml for search engines (named in public/robots.txt): the live pages, not the CMS, the 404 or the
    // full INSO case (its canonical is the 7-minute version), the NGOsafety revamp (a version of the redesign case) or the project management edition (/portfolio/)
    sitemap({ filter: (page) => !/\/(keystatic|404)(\/|$)|\/full\/$|\/ngosafety-website-revamp\/$|^\/portfolio\//.test(new URL(page).pathname) }),
  ],
  adapter: netlify({ imageCDN: false, devFeatures: { images: false, edgeFunctions: false, environmentVariables: false } }),
  // Pages from the earlier agency version.
  redirects: {
    '/projects': '/',
    '/services': '/',
    '/blog': '/',
    '/contact': '/',
    '/portrait': '/',
    // the video test and the short INSO case became the main versions (19 Oct 2026)
    '/tests/one-alert': '/',
    '/tests/one-alert/work/mitigating-risk-with-location-based-alerts': '/work/mitigating-risk-with-location-based-alerts/',
    // the Simple format became the main INSO case (26 Oct 2026); its test address now lands there
    '/work/mitigating-risk-with-location-based-alerts-simple': '/work/mitigating-risk-with-location-based-alerts/',
  },
  prefetch: {
    prefetchAll: true,
  },
});
