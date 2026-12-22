// Shared by the smoke test and the art script.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const DIST = path.resolve(__dirname, '../../dist');
const TYPES = {
	'.css': 'text/css; charset=utf-8',
	'.html': 'text/html; charset=utf-8',
	'.ico': 'image/x-icon',
	'.js': 'text/javascript; charset=utf-8',
	'.pdf': 'application/pdf',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.txt': 'text/plain; charset=utf-8',
	'.webp': 'image/webp',
	'.woff2': 'font/woff2',
	'.xml': 'application/xml',
};

// Serves dist/ the way GitHub Pages does: `/work` redirects to `/work/`, and unknown paths get 404.html.
// `astro preview` does neither, so it hides exactly the problems worth testing for.
function serve() {
	if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ is empty. Run `pnpm build` first.');
	const server = http.createServer((request, response) => {
		const { pathname } = new URL(request.url, 'http://localhost');
		let file = path.join(DIST, decodeURIComponent(pathname));
		let status = 200;
		if (file !== DIST && !file.startsWith(DIST + path.sep)) return response.writeHead(403).end();
		if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
			if (!pathname.endsWith('/')) return response.writeHead(301, { location: `${pathname}/` }).end();
			file = path.join(file, 'index.html');
		}
		if (!fs.existsSync(file)) {
			status = 404;
			file = path.join(DIST, '404.html');
		}
		response.writeHead(status, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
		response.end(fs.existsSync(file) ? fs.readFileSync(file) : 'Not found');
	});
	return new Promise((resolve) => {
		server.listen(0, '127.0.0.1', () => {
			resolve({ origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() });
		});
	});
}

// Uses the installed Google Chrome, so there is no browser to download. CHROME_PATH overrides it.
function launch() {
	const { chromium } = require('playwright-core');
	const executablePath = process.env.CHROME_PATH;
	return chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
}

module.exports = { launch, serve };
