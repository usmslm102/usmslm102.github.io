# Scripts

Both scripts work on the built site and use the Google Chrome installed on your machine. Set `CHROME_PATH` to use a different Chromium-based browser.

## Browser checks

```sh
pnpm build && pnpm test
```

Serves `dist/` the way GitHub Pages does and opens every page in the sitemap at 1440, 820, 390, and 320 pixels. The checks fail on:

- text that is cut off or runs off the screen
- links that are broken or redirect, and anchors with nothing to jump to
- missing images, alt text, page descriptions, or social cards
- script errors

They also use the search, filters, phone menu, theme switch, landscape controls, and copy buttons, and read every page with JavaScript off.

To check a site that is already running, set its address:

```sh
TEST_URL=https://usamaansari.com pnpm test
```

## Pixel art

```sh
pnpm build && pnpm art
```

Renders still images from the homepage landscape: the night scene behind the footer (`src/assets/scenes/`) and one social card per article (`src/assets/og/`). Run it after publishing an article or changing the landscape, then build again.
