// The project management edition of the site at /portfolio/ (noindex, base "/portfolio/"): the same cases in another
// order, with consultant roles, two fixed hero lines, the name beside the logo, and its own CV.
import { getProjects } from './data';

export const PM_BASE = '/portfolio/';
// the featured cases, in this order; the rest follow as "Other work" (as on the site home)
export const PM_FEATURED = [
  'ngosafety-website-revamp',
  'mitigating-risk-with-location-based-alerts',
  'daga-architects',
  'inso-generation2-portal',
  'inso-training-game',
  '3e-international',
  'conflict-and-humanitarian-data-centre',
];
// the Role shown on the cards and in the cases (else the case's own)
export const PM_ROLES: Record<string, string> = {
  'ngosafety-website-revamp': 'Web design and development consultant',
  'mitigating-risk-with-location-based-alerts': 'UX and PM consultant',
  'inso-generation2-portal': 'UX and PM consultant',
  'daga-architects': 'Web design and development consultant',
  'inso-training-game': 'UX consultant',
  '3e-international': 'Web design and development consultant',
  'conflict-and-humanitarian-data-centre': 'UX consultant',
  'alwin-capital': 'Web design and development consultant',
  canlife: 'Web design and development consultant',
  grace: 'Web design and development consultant',
  triotech: 'Web design and development consultant',
};
export const PM_CV = '/cv/Zakaria-El-Khachia-CV.pdf';
export const isPm = (path: string) => path.startsWith(PM_BASE);

/** The cases of the edition, in its order: the featured ones, then the rest (not the versions of another case, nor the
 *  case a featured version stands for). */
export async function pmProjects() {
  const all = await getProjects();
  const featured = PM_FEATURED.map((id) => all.find((p) => p.id === id)!);
  const shownAs = new Set(featured.map((p) => p.data.variantOf).filter(Boolean));
  const more = all.filter((p) => !PM_FEATURED.includes(p.id) && !p.data.variantOf && !shownAs.has(p.id));
  return { all, featured, more };
}
