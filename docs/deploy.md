# Deploying to chef.dusty.games

The game is a static site. Cloudflare serves `dist/` as Workers static assets. There is no Worker script.

## One-off setup (Cloudflare dashboard)

1. Workers & Pages > Create > Import a repository > pick `ptcarey/chef`.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy` (the default). Production branch: `main`.
3. Once the first deploy works, open the `chef` Worker > Settings > Domains & Routes > Add > Custom domain > `chef.dusty.games`. This only works if `dusty.games` is a zone in the same Cloudflare account; Cloudflare creates the DNS record and certificate.
4. Every push to `main` then deploys automatically. Pushes to other branches get preview URLs.

## Manual deploy (fallback)

```bash
npx wrangler login
npm run deploy
```

## Before launch

- Remove `noindex` from `index.html`, `public/_headers` and `public/robots.txt` (only when Peter says so).
- Replace placeholder emoji art and synthesised sounds.
