# x1sauce.github.io

My personal portfolio site, live at https://x1sauce.github.io/.

Built with plain HTML, CSS, and vanilla ES modules — no bundler or frontend framework. The career timeline uses Leaflet with OpenStreetMap tiles, and there's also a separate terminal-style resume at `/terminal.html` with split panes, themes, and a small Snake game.

## Running locally

Needs Node.js 20+ (no third-party packages required):

```bash
npm start
```

This regenerates the meta tags / `robots.txt` / `sitemap.xml` from `data/portfolio.js` and starts a small local static server on `http://127.0.0.1:4173/`.

## Updating content

All profile copy, experience entries, map coordinates, skills, and project links live in `data/portfolio.js` and are shared by both `index.html` and `terminal.html`.

After editing metadata or URLs, run:

```bash
npm run seo
```

## Notes

- Static files sit at the repo root so GitHub Pages can serve them directly.
- `scripts/serve.mjs` is just for local preview (ES modules and map tiles need HTTP instead of `file://`).
