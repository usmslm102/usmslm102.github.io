# usamaansari.com

Source for [usamaansari.com](https://usamaansari.com): selected work, writing, and a pixel-art landscape drawn on one canvas. Built with [Astro](https://astro.build), plain CSS, and a little TypeScript.

## Run it

You need Node 22.23.4 or newer and pnpm 10.

```sh
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # writes dist/
pnpm preview   # serves dist/
pnpm test      # browser checks on dist/
pnpm art       # re-renders the social cards
```

The last two are described in [scripts/README.md](scripts/README.md). Pushing to `master` deploys to GitHub Pages.

## Where to change things

| To change | Edit |
| --- | --- |
| Email, social links, résumé file, navigation | `src/consts.ts` |
| Case studies | `src/pages/work.astro` |
| Projects on the homepage | `src/components/PersonalProjects.astro` |
| Experience and skills | `src/pages/about.astro`, `src/pages/r.astro` |
| Colors, type, and spacing | `src/styles/global.css` |
| The landscape | `src/scripts/landscape.ts` |

## Write an article

Add a Markdown file to `src/content/blog/`. The file name becomes its address.

```md
---
title: "Building foundations for AI agents"
description: "Shown under the title, in search results, and in link previews."
pubDate: "2026-10-27"
category: "AI platforms"
---
```

Each category becomes a filter on the writing page. To give the article its own social card, run `pnpm build && pnpm art` and commit the new image. Until then it uses the default card.
