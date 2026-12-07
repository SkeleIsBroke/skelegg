# SkeleGG

A responsive, dark personal website built with plain HTML, CSS and JavaScript.

## Files
- `index.html` — page structure and content
- `styles.css` — responsive visual design
- `script.js` — navigation and interactive browser tools
- `favicon.svg` — site icon

## Run locally
Open `index.html` in a browser. No build step or package installation is required.

## Deploy to Cloudflare Pages using GitHub
1. Push these files to the root of your GitHub repository.
2. In Cloudflare Dashboard, open **Workers & Pages** and create a Pages project.
3. Choose **Connect to Git** and select your `skelegg` repository.
4. Set production branch to `main`.
5. Framework preset: **None**.
6. Build command: leave blank (or use `exit 0` if the dashboard requires a command).
7. Build output directory: `/` (the repository root).
8. Save and deploy.

Cloudflare Pages will provide a `*.pages.dev` address.

## Before publishing
Search the HTML for starter text and replace it with your own details:
- About section
- Project descriptions
- GitHub and Discord links
- Email address (`hello@example.com`)

The project cards are intentionally starter placeholders; replace them with real projects when ready.
