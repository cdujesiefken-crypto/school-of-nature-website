import site from '../site.json';
import type { Page } from './pages';
import { absUrl, h1Of } from './pages';
import { img, ogSrc } from './images';

const ORG = `${site.url}/#organization`;
const WEB = `${site.url}/#website`;
const strip = (s = '') => s.replace(/<[^>]+>|\*\*|\*/g, '').trim();

export function globalGraph() {
  const o: any = site.org;
  const graph: any[] = [
    {
      '@type': o.type, '@id': ORG, name: o.name, legalName: o.legalName, url: site.url,
      description: o.description, slogan: o.slogan, email: o.email, telephone: o.telephone,
      logo: o.logo ? `${site.url}${o.logo}` : undefined,
      image: o.image ? `${site.url}${ogSrc(img(o.image)!)}` : undefined,
      foundingDate: o.foundingDate,
      address: o.address ? { '@type': 'PostalAddress', ...o.address } : undefined,
      areaServed: o.areaServed, knowsAbout: o.knowsAbout, knowsLanguage: o.languages,
      priceRange: o.priceRange,
      founder: (site.people ?? []).filter((p: any) => p.founder).map((p: any) => ({ '@id': `${site.url}/#${p.id}` })),
      member: (site.people ?? []).filter((p: any) => !p.founder).map((p: any) => ({ '@id': `${site.url}/#${p.id}` })),
      sameAs: o.sameAs,
      parentOrganization: o.parentOrganization,
    },
    { '@type': 'WebSite', '@id': WEB, url: site.url, name: site.name, description: site.description, inLanguage: site.lang, publisher: { '@id': ORG } },
    ...(site.people ?? []).map((p: any) => ({
      '@type': 'Person', '@id': `${site.url}/#${p.id}`, name: p.name, jobTitle: p.jobTitle, description: p.description,
      image: p.image ? `${site.url}${ogSrc(img(p.image)!)}` : undefined, url: p.url, sameAs: p.sameAs,
      knowsAbout: p.knowsAbout, alumniOf: p.alumniOf, worksFor: p.worksFor ?? { '@id': ORG },
    })),
  ];
  return graph;
}

export function pageGraph(p: Page) {
  const url = absUrl(p.path);
  const image = p.image ? `${site.url}${ogSrc(img(p.image)!)}` : undefined;
  const crumbs = [{ name: 'Start', path: '/' }, ...(p.breadcrumb ?? []), ...(p.path === '/' ? [] : [{ name: p.nav ?? strip(h1Of(p)), path: p.path }])];
  const out: any[] = [
    {
      '@type': p.pageType ?? 'WebPage', '@id': `${url}#webpage`, url, name: p.title, description: p.description,
      inLanguage: site.lang, isPartOf: { '@id': WEB }, about: { '@id': ORG },
      primaryImageOfPage: image ? { '@type': 'ImageObject', url: image } : undefined,
      dateModified: p.updated, datePublished: p.published,
      breadcrumb: crumbs.length > 1 ? { '@id': `${url}#breadcrumb` } : undefined,
    },
  ];
  if (crumbs.length > 1)
    out.push({
      '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absUrl(c.path) })),
    });
  const faqs = p.blocks.filter((b) => b.type === 'faq').flatMap((b) => b.items ?? []);
  if (faqs.length)
    out.push({
      '@type': 'FAQPage', '@id': `${url}#faq`, isPartOf: { '@id': `${url}#webpage` },
      mainEntity: faqs.map((f: any) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  for (const extra of p.jsonld ?? []) {
    const e = JSON.parse(JSON.stringify(extra).replaceAll('{{url}}', url).replaceAll('{{site}}', site.url));
    if (image && !e.image && ['Article', 'BlogPosting', 'Service', 'Course', 'Event', 'Product', 'TouristTrip'].includes(e['@type'])) e.image = image;
    out.push(e);
  }
  return out;
}

export const jsonLd = (p: Page) => JSON.stringify({ '@context': 'https://schema.org', '@graph': [...globalGraph(), ...pageGraph(p)] });
