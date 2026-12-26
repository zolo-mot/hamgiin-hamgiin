# Хамгийн хамгийн

A live party voting game. Players vote on their phones, and the host runs the show on a TV.

Built with Cloudflare Workers and Durable Objects.

## Requirements

- Node.js 22.19 or newer
- A Cloudflare account, only to put it online

## Run locally

```bash
git clone https://github.com/zolo-mot/hamgiin-hamgiin.git
cd hamgiin-hamgiin
npm install
echo "HOST_KEY=$(openssl rand -hex 16)" > .dev.vars
npm start
```

| Screen | Link |
| --- | --- |
| Players | `http://localhost:8787` |
| Host / TV | `http://localhost:8787/host#YOUR_HOST_KEY` |

Run `cat .dev.vars` to see your key.

## Environment

| Name | Required | What it does |
| --- | --- | --- |
| `HOST_KEY` | Yes | Secret that unlocks the host controls |

Anyone with the host link can control the game, so keep the key private. Git ignores `.dev.vars`; never commit it.

## Put it online

```bash
npx wrangler login
npm run deploy
npx wrangler secret put HOST_KEY
```

Paste a key when asked. The host link is `https://<your-site>/host#YOUR_HOST_KEY`. Changing the key breaks the old host link.

## Names and nominations

`seed.js` fills in a brand new game only. After that, edit names and nominations on the host screen.

## Tests

```bash
npm test
```
