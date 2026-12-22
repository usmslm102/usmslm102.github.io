// schema.org data, embedded as JSON-LD so search engines can connect the site to its author.
import { SITE_DESCRIPTION, SITE_TITLE, SOCIAL_LINKS } from './consts';

const PERSON_ID = '/#person';
const absolute = (path: string, site: URL) => new URL(path, site).href;

export function personSchema(site: URL) {
	return {
		'@type': 'Person',
		'@id': absolute(PERSON_ID, site),
		name: SITE_TITLE,
		url: absolute('/', site),
		jobTitle: 'Senior Software Engineer',
		worksFor: { '@type': 'Organization', name: 'Microsoft' },
		address: { '@type': 'PostalAddress', addressLocality: 'Hyderabad', addressCountry: 'IN' },
		alumniOf: { '@type': 'CollegeOrUniversity', name: 'Mumbai University' },
		knowsAbout: ['Distributed systems', 'AI agent platforms', 'Microsoft Azure', 'Developer tools'],
		sameAs: Object.values(SOCIAL_LINKS),
	};
}

export function homeSchema(site: URL) {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebSite',
				'@id': absolute('/#website', site),
				url: absolute('/', site),
				name: SITE_TITLE,
				description: SITE_DESCRIPTION,
				inLanguage: 'en',
				publisher: { '@id': absolute(PERSON_ID, site) },
			},
			personSchema(site),
		],
	};
}

export function profileSchema(site: URL, url: URL) {
	return { '@context': 'https://schema.org', '@type': 'ProfilePage', url: url.href, mainEntity: personSchema(site) };
}

interface Article {
	title: string;
	description: string;
	published: Date;
	modified?: Date;
	image: string;
}

export function articleSchema(site: URL, url: URL, { title, description, published, modified, image }: Article) {
	return {
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: title,
		description,
		datePublished: published.toISOString(),
		dateModified: (modified ?? published).toISOString(),
		image: absolute(image, site),
		mainEntityOfPage: url.href,
		author: personSchema(site),
	};
}
