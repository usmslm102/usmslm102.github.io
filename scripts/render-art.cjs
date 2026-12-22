// Renders the still pixel art from the live landscape on the homepage:
//   src/assets/scenes/*.png   the night scene behind the footer and the 404 page, wide and phone-sized
//   src/assets/og/*.png       social cards: one default, one per article
// Run `pnpm build && pnpm art` after publishing an article or changing the landscape.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const { launch, serve } = require('./lib/browser.cjs');

const ASSETS = path.resolve(__dirname, '../src/assets');
const CARD = { width: 1200, height: 630 };
// At 760px and narrower the landscape switches to its portrait composition.
const NIGHT = { night: { width: 1440, height: 560 }, 'night-small': { width: 760, height: 620 } };

async function save(buffer, name) {
	const file = path.join(ASSETS, name);
	await fs.mkdir(path.dirname(file), { recursive: true });
	const { size } = await sharp(buffer).png({ palette: true, colours: 256, effort: 10 }).toFile(file);
	console.log(`${name}  ${Math.round(size / 1024)} KB`);
}

// Strips the homepage down to its landscape at an exact size.
async function openScene(page, origin, size, scene) {
	await page.setViewportSize(size);
	await page.goto(origin);
	await page.addStyleTag({
		content: `
			.world { height: ${size.height}px !important; min-height: 0 !important; }
			.site-header, .dock, .actions { display: none !important; }
		`,
	});
	for (let i = 0; i < scene; i++) await page.locator('.controls [aria-label="Next scene"]').evaluate((button) => button.click());
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(300);
}

(async () => {
	const site = await serve();
	const browser = await launch();
	// Reduced motion holds the landscape on its first frame, so every run draws the same picture.
	const page = await browser.newPage({ reducedMotion: 'reduce' });
	try {
		for (const [name, size] of Object.entries(NIGHT)) {
			await openScene(page, site.origin, size, 1);
			const pixels = await page.locator('.world canvas').evaluate((canvas) => canvas.toDataURL('image/png'));
			await save(Buffer.from(pixels.split(',')[1], 'base64'), `scenes/${name}.png`);
		}

		await openScene(page, site.origin, CARD, 0);
		await page.addStyleTag({
			content: `
				.world .intro { margin: 0 0 0 72px !important; }
				.world h1 { font-size: 132px !important; }
				.world .role { font-size: 29px !important; margin: 34px 0 10px !important; }
				.world .bio { font-size: 23px !important; }
			`,
		});
		await save(await page.screenshot(), 'og/default.png');

		await page.goto(`${site.origin}/blog/`);
		const posts = await page.locator('[data-post]').evaluateAll((items) =>
			items.map((item) => ({
				slug: item.querySelector('h2 a').getAttribute('href').split('/').filter(Boolean).pop(),
				title: item.querySelector('h2 a').textContent,
				category: item.querySelector('.post-category').textContent,
			})),
		);
		for (const [index, post] of posts.entries()) {
			await openScene(page, site.origin, CARD, index % 3);
			await page.locator('.world .intro').evaluate((intro, { title, category }) => {
				const size = title.length > 60 ? 52 : title.length > 40 ? 57 : 72;
				intro.style.cssText = 'margin:0 0 0 72px;width:690px;display:grid;gap:26px';
				intro.innerHTML = `
					<span style="font:500 21px var(--font-mono);letter-spacing:.09em;text-transform:uppercase;color:#ffa34c"></span>
					<b style="font:600 ${size}px/1.06 var(--font-display);letter-spacing:-.028em;text-wrap:balance"></b>
					<span style="font:500 22px var(--font-body);color:#d7d5c8">Usama Ansari · usamaansari.com</span>`;
				intro.children[0].textContent = category;
				intro.children[1].textContent = title;
			}, post);
			await save(await page.screenshot(), `og/${post.slug}.png`);
		}
	} finally {
		await browser.close();
		site.close();
	}
})().catch((error) => {
	console.error(error);
	process.exit(1);
});
