# Chef

A Dusty.games conveyor-belt cooking game for kids aged 5 to 10. Catch the right ingredients in the trolley, dodge the chilli and the poo, then watch the giant mouth eat your burger and score it out of 10.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173 (also on your network, for testing on a phone)
npm test         # logic tests
npm run build    # static site in dist/
```

Add `?unlock=1` to the URL to open every level while testing.

## Deploy

Cloudflare Workers static assets, Worker name `chef`. See `docs/deploy.md`.
