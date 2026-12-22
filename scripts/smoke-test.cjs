// Browser checks for the built site. See scripts/README.md.
const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { launch, serve } = require('./lib/browser.cjs');

const SITE = 'https://usamaansari.com';
const MAIN_PAGES = ['/', '/work/', '/about/', '/blog/', '/uses/', '/r/', '/contact/'];
const DOCKER_POST = '/blog/containerizing-angular-application-for-production-using-docker/';

let site;
let browser;
let origin;
let routes; // every page in the sitemap
const scriptErrors = [];

// Opens a page with animations off. Requests to other sites are blocked, so they can't fail a test.
async function open(options) {
	const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
	await context.route((url) => url.origin !== origin, (route) => route.abort());
	const page = await context.newPage();
	page.on('pageerror', (error) => scriptErrors.push(`${page.url()} ${error.message}`));
	return page;
}

async function read(path) {
	const response = await fetch(origin + path);
	assert.equal(response.status, 200, path);
	return response.text();
}

async function sitemapPages() {
	const locations = (xml) => [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
	const sitemaps = await Promise.all(locations(await read('/sitemap-index.xml')).map((path) => read(path)));
	return sitemaps.flatMap(locations);
}

before(async () => {
	if (!process.env.TEST_URL) site = await serve();
	origin = new URL(process.env.TEST_URL || site.origin).origin;
	browser = await launch();
	routes = await sitemapPages();
});

after(async () => {
	await browser?.close();
	site?.close();
});

// Runs in the page. Lists text that leaves the screen, or the edge of a box that hides its overflow.
function findCutOffText() {
	const found = document.documentElement.scrollWidth > innerWidth ? ['(the page scrolls sideways)'] : [];
	const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	while (texts.nextNode()) {
		const text = texts.currentNode;
		if (!/[\p{L}\p{N}]/u.test(text.data) || text.parentElement.closest('script, style, .sr-only, .skip-link, [aria-hidden="true"]')) continue;
		const range = document.createRange();
		range.selectNodeContents(text);
		const { left, right, width } = range.getBoundingClientRect();
		let edge = innerWidth;
		for (let box = text.parentElement; box; box = box.parentElement) {
			const { overflowX } = getComputedStyle(box);
			if (overflowX === 'auto' || overflowX === 'scroll') edge = Infinity;
			else if (overflowX !== 'visible') edge = Math.min(edge, box.getBoundingClientRect().right);
			if (edge === Infinity) break;
		}
		if (width && (left < -1 || right > edge + 1)) found.push(text.data.trim().slice(0, 60));
	}
	return found;
}

for (const width of [1440, 820, 390, 320]) {
	test(`every page fits a ${width}px screen`, async () => {
		const page = await open({ viewport: { width, height: 900 } });
		for (const route of routes) {
			assert.equal((await page.goto(origin + route)).status(), 200, route);
			await page.evaluate(() => document.fonts.ready);
			assert.equal(await page.locator('h1').count(), 1, `${route} has one h1`);
			assert.deepEqual(await page.evaluate(findCutOffText), [], `cut-off text on ${route}`);
		}
	});
}

test('the sitemap has every page and no error page', async () => {
	const page = await open();
	await page.goto(`${origin}/blog/`);
	const posts = await page.locator('[data-post] h2 a').evaluateAll((links) => links.map((link) => link.pathname));
	assert.deepEqual(routes.toSorted(), [...MAIN_PAGES, ...posts].toSorted());
	assert.match(await read('/robots.txt'), /^Sitemap: https:\/\/usamaansari\.com\/sitemap-index\.xml$/m);
	assert.equal((await read('/rss.xml')).match(/<item>/g).length, posts.length);
});

test('links, anchors, and images resolve without a redirect', async () => {
	const page = await open();
	const ids = {};
	const links = new Set();
	const files = new Set();
	for (const route of routes) {
		await page.goto(origin + route);
		const found = await page.evaluate(() => {
			const images = [...document.querySelectorAll('img, source')];
			return {
				ids: [...document.querySelectorAll('[id]')].map((element) => element.id),
				links: [...document.links].map((link) => link.href),
				files: images.flatMap(({ src, srcset }) => [src, ...srcset.split(',').map((candidate) => candidate.trim().split(' ')[0])]),
				withoutAlt: [...document.images].filter((image) => !image.hasAttribute('alt')).map((image) => image.src),
			};
		});
		ids[route] = found.ids;
		assert.deepEqual(found.withoutAlt, [], `images without alt text on ${route}`);
		for (const link of found.links) links.add(new URL(link).href);
		for (const file of found.files.filter(Boolean)) files.add(new URL(file, origin + route).href);
	}
	for (const url of [...links, ...files].map((href) => new URL(href)).filter((url) => url.origin === origin)) {
		const { status } = await fetch(origin + url.pathname, { redirect: 'manual' });
		assert.equal(status, 200, url.pathname);
		if (url.hash) assert.ok(ids[url.pathname].includes(decodeURIComponent(url.hash.slice(1))), `nothing to jump to at ${url.pathname}${url.hash}`);
	}
});

test('every page has its own title, description, and social card', async () => {
	const page = await open();
	const seen = new Set();
	for (const route of routes) {
		await page.goto(origin + route);
		const head = await page.evaluate(() => {
			const content = (selector) => document.querySelector(selector)?.content;
			return {
				title: document.title,
				description: content('meta[name="description"]'),
				canonical: document.querySelector('link[rel="canonical"]').href,
				card: content('meta[property="og:image"]'),
				schemas: [...document.querySelectorAll('script[type="application/ld+json"]')].map((script) => script.textContent),
			};
		});
		assert.equal(head.canonical, SITE + route);
		for (const text of [head.title, head.description]) {
			assert.ok(text && !seen.has(text), `${route} repeats or lacks "${text}"`);
			seen.add(text);
		}
		const card = await fetch(origin + new URL(head.card).pathname);
		assert.equal(card.headers.get('content-type'), 'image/png', `social card for ${route}`);
		for (const schema of head.schemas) assert.equal(JSON.parse(schema)['@context'], 'https://schema.org');
		if (route === '/' || /^\/blog\/./.test(route)) assert.equal(head.schemas.length, 1, `structured data on ${route}`);
	}
});

test('unknown addresses get the 404 page', async () => {
	const page = await open();
	assert.equal((await page.goto(`${origin}/no-such-page/`)).status(), 404);
	assert.match(await page.locator('h1').textContent(), /The trail\s+ends here/);
	assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex');
	await page.getByRole('link', { name: 'Back to the start' }).click();
	assert.equal(new URL(page.url()).pathname, '/');
});

test('writing can be searched and filtered by topic', async () => {
	const page = await open();
	await page.goto(`${origin}/blog/`);
	const visible = page.locator('[data-post]:visible');
	const total = await visible.count();

	await page.keyboard.press('/');
	await page.keyboard.type('docker');
	assert.ok((await visible.count()) > 0 && (await visible.count()) < total);
	await page.locator('#post-search').fill('zzzz-no-match');
	assert.equal(await visible.count(), 0);
	await page.getByRole('button', { name: 'Reset search filters' }).click();
	assert.equal(await visible.count(), total);

	for (const topic of await page.locator('[data-topic]:not([data-topic="all"])').all()) {
		await topic.click();
		const name = await topic.textContent();
		assert.ok((await visible.count()) > 0, name);
		assert.deepEqual([...new Set(await visible.locator('.post-category').allTextContents())], [name]);
	}
});

test('quick search works from the keyboard', async () => {
	const page = await open();
	await page.goto(`${origin}/about/`);
	await page.locator('.search-trigger').focus();
	await page.keyboard.press('Control+K');
	await page.keyboard.press('Escape');
	assert.ok(await page.locator('.search-trigger').evaluate((button) => button === document.activeElement));

	await page.keyboard.press('Control+K');
	await page.keyboard.type('resume');
	await page.keyboard.press('Enter');
	await page.waitForURL(`${origin}/r/`);
});

test('the phone menu opens, and Escape closes it', async () => {
	const page = await open({ viewport: { width: 390, height: 844 } });
	await page.goto(`${origin}/about/`);
	const work = page.locator('#navigation-links').getByRole('link', { name: 'Work' });
	assert.equal(await work.isVisible(), false);
	await page.getByRole('button', { name: 'Open menu' }).click();
	assert.ok(await work.isVisible());
	await page.keyboard.press('Escape');
	assert.equal(await work.isVisible(), false);
});

test('the chosen theme is remembered, and night pages stay dark', async () => {
	const [light, dark] = ['rgb(255, 248, 238)', 'rgb(16, 19, 17)'];
	const page = await open({ colorScheme: 'light' });
	const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
	await page.goto(origin);
	assert.equal(await background(), dark);
	await page.goto(`${origin}/about/`);
	assert.equal(await background(), light);
	await page.getByRole('button', { name: 'Switch to dark theme' }).click();
	assert.equal(await background(), dark);
	await page.goto(`${origin}/work/`);
	assert.equal(await background(), dark);
});

test('the landscape moves, pauses, and changes scene', async () => {
	const page = await open({ reducedMotion: 'no-preference' });
	const picture = () => page.locator('.world canvas').evaluate((canvas) => canvas.toDataURL());
	const moves = async () => {
		const before = await picture();
		await page.waitForTimeout(600);
		return before !== (await picture());
	};
	await page.goto(origin);
	assert.ok(await moves());
	await page.getByRole('button', { name: 'Pause animation' }).click();
	assert.equal(await moves(), false);

	const sunset = await picture();
	await page.getByRole('button', { name: 'Next scene' }).click();
	assert.equal(await page.locator('.controls span').textContent(), 'Moonlit Lake');
	assert.notEqual(await picture(), sunset);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.reload();
	assert.equal(await moves(), false, 'holds still when reduced motion is on');
});

test('the workspace explorer and tool filters respond', async () => {
	const page = await open();
	await page.goto(`${origin}/uses/`);
	for (const part of ['editor', 'stack', 'apps', 'hardware']) {
		await page.locator(`[data-detail="${part}"]`).click();
		assert.equal(await page.locator('.detail-link').getAttribute('href'), `#${part}`);
	}
	const tools = page.locator('.tool-item:visible');
	assert.equal(await page.locator('.tool-count').textContent(), `${await tools.count()} tools`);
	await page.getByRole('button', { name: 'Essential' }).click();
	assert.equal(await page.locator('.tool-count').textContent(), `${await tools.count()} tools`);
});

test('articles list their sections and agree with the index on reading time', async () => {
	const page = await open();
	await page.goto(`${origin}/blog/`);
	const posts = await page.locator('[data-post]').evaluateAll((items) =>
		items.map((item) => ({ path: item.querySelector('h2 a').pathname, time: item.querySelector('.post-meta > :last-child').textContent })),
	);
	for (const { path, time } of posts) {
		await page.goto(origin + path);
		assert.equal(await page.locator('.reading-time').textContent(), time, path);
		const headings = await page.locator('.prose :is(h2, h3, h4)').evaluateAll((items) => items.map((item) => `#${item.id}`));
		assert.deepEqual(await page.locator('.toc-nav a').evaluateAll((items) => items.map((item) => item.hash)), headings, path);
	}
});

test('copy buttons copy', async () => {
	const page = await open({ permissions: ['clipboard-read', 'clipboard-write'] });
	const copied = () => page.evaluate(() => navigator.clipboard.readText());
	await page.goto(`${origin}/contact/`);
	await page.getByRole('button', { name: 'Copy email address' }).first().click();
	await page.getByText('Copied. Talk soon!').waitFor();
	assert.equal(await copied(), await page.locator('.email-address').textContent());

	await page.goto(origin + DOCKER_POST);
	await page.getByRole('button', { name: 'Copy article link' }).click();
	await page.getByText('Link copied').waitFor();
	assert.equal(await copied(), origin + DOCKER_POST);
	await page.locator('.copy-code').first().click();
	await page.getByText('Copied!').waitFor();
	assert.match(await copied(), /^FROM node/);
});

test('everything can be read without JavaScript', async () => {
	const page = await open({ javaScriptEnabled: false, reducedMotion: 'no-preference' });
	for (const route of routes) {
		await page.goto(origin + route);
		await page.locator('h1').waitFor();
		const hidden = await page.locator('main [data-reveal]').evaluateAll((items) => items.filter((item) => getComputedStyle(item).opacity !== '1').length);
		assert.equal(hidden, 0, `hidden sections on ${route}`);
	}
});

test('no page threw a script error', () => assert.deepEqual(scriptErrors, []));
