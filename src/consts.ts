export const SITE_TITLE = 'Usama Ansari';
export const SITE_DESCRIPTION = 'Usama Ansari on distributed systems, AI platforms, and open-source tools.';
export const CONTACT_EMAIL = 'hello@usamaansari.com';
export const RESUME_PDF = '/Resumes_Usama_12yrs.pdf';

export const SOCIAL_LINKS = {
	github: 'https://github.com/usmslm102',
	linkedin: 'https://www.linkedin.com/in/usamaansari/',
	x: 'https://x.com/usmslm102',
};

// Internal links end in a slash: GitHub Pages answers `/work` with a redirect to `/work/`.
export const NAV_LINKS = [
	{ href: '/work/', label: 'Work' },
	{ href: '/about/', label: 'About' },
	{ href: '/blog/', label: 'Writing' },
	{ href: '/uses/', label: 'Uses' },
	{ href: '/r/', label: 'Résumé' },
];

// Counted from the first role, so "N+ years" is right on every build.
const CAREER_START = Date.UTC(2013, 10, 1);
export const YEARS_OF_EXPERIENCE = Math.floor((Date.now() - CAREER_START) / (365.25 * 24 * 60 * 60 * 1000));
