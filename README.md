# 41 ($41, FortyOne)

41 is a memecoin with a 3D world attached: a casino, a trading room and live multiplayer, all in the browser. this repo is the code for that world. it is open so anyone can read how it works.

- site: https://fortyone.space.fast/
- lobby (the 3D world): https://fortyone.space.fast/lobby/
- x: https://x.com/FortyOneSol
- token facts, read straight from the chain: [TOKEN.md](TOKEN.md)

41 is not a company, not financial advice, and nothing here is a promise of anything. it's a coin and a game room.

## what's in here

```
site/      the front end exactly as served live (static files, no build step)
  index.html          home page
  lobby/              the 3D lobby: casino41.js, room.js, arcade.js, audio.js, mp.js, mobile-menu.js
  lobby/mp.js         multiplayer + wallet connect + contest UI (the client side of the server)
worker/    the lobby server: a Cloudflare Worker + 3 Durable Objects (free plan)
  src/index.js        router, Hub (accounts, scores, contest, wallet check), Shard (lobbies), Stats
  src/games.js        server-run games: blackjack, slots, minute, flip, spot, memory
  src/names.js        username rules (server copy)
  test/               88 automated checks that run against `wrangler dev` (see below)
TOKEN.md   verified on-chain facts about the token
```

the only things not in the repo are the server's secrets (see `worker/.dev.vars.example`) and the 3D model files' own licenses, which are credited in `site/lobby/CREDITS.txt`.

## how the lobby works

- **solo first.** the casino and trading room work fully offline in your browser. multiplayer is an add-on: if the server is unreachable or its free daily budget is used up, the lobby fails closed to solo mode.
- **lobbies.** players are assigned to a lobby ("shard") of up to 25. movement and presence go over websockets. idle lobbies use no compute (websocket hibernation).
- **server-side scores.** points are never trusted from the browser. the games that matter run **on the server** with a crypto RNG (blackjack, slots) or server-measured timing (minute, flip, spot, memory). a client that sends a made-up score is ignored. inhumanly fast skill-game rounds score 0 and are flagged. skill games have daily per-game caps. every contest-relevant play is written to an append-only log for review.
- **read-only wallet connect.** to join the holders contest you connect a wallet. the client only ever asks the wallet to **sign a message** (`signMessage`): a free text that says it is not a transaction, with a one-time server nonce. the server checks the ed25519 signature to confirm you own the wallet. the client code never calls `signTransaction`, `signAndSendTransaction` or `sendTransaction`, and it never asks for any approval to spend. you can check this yourself in `site/lobby/mp.js` (search for `signMessage`).
- **holder check.** after the signature, the server reads (read-only RPC) whether that wallet holds the 41 token (`MIN_HOLD` raw units, default any nonzero amount). RPC errors fail closed (not eligible, retry later). it is re-checked when you join (at most every 6 hours per wallet) and again at the end of the contest.
- **one wallet per player.** one player per wallet and one wallet per player. names are unique.

## the contest (as built)

- prizes (paid manually by the dev, in SOL): 1st $10, 2nd $6, 3rd $4.
- any game counts. holders only, one wallet each, no bots or alts, top score wins.
- the clock starts automatically once **5 distinct verified holder wallets** have joined (they don't need to be online together). it then runs for 5 days and freezes.
- anti-sharing: when the clock starts, the server reads every holder wallet's balance in a single `getMultipleAccounts` call (same slot), and again at the end. you must hold at the start, at the end, and never be seen at zero in between. the same tokens can't sit in two wallets at once, so passing one bag around doesn't work.
- before any payout the top wallets get a manual transfer review (looks for 41 moving between registered player wallets). it is a review aid, not an automatic ban.
- the admin review pages (`/admin`, `/stats`) return 404 without a secret token.

## run it locally

you need node 20+ and npm.

```bash
git clone <this repo>
cd worker
npm install
cp .dev.vars.example .dev.vars    # then replace the placeholder secrets with random strings
npx wrangler dev                   # server on http://localhost:8787
```

then serve the site in another terminal and point it at your local server:

```bash
cd site
python3 -m http.server 8841
# open http://localhost:8841/lobby/?mp=http://localhost:8787
```

`.dev.vars.example` sets `ORIGINS=http://localhost:*` so your local page is allowed to call your local worker. without a `HELIUS_KEY` or `RPC_URL` the wallet holder check can't run (it fails closed), which is fine for trying the games. no wallet, key or money is needed to play solo.

### tests

the tests start from a running `wrangler dev` (with `DEV_MODE:1`, test-only routes that must never be set in production) and talk to it over http and websockets. they mock the Solana RPC, so they never touch a real key or chain. set `STATS_TOKEN` / `ADMIN_TOKEN` in the environment to the same values as in your `.dev.vars`.

```bash
cd worker
# server.test.mjs  (30 checks)
npx wrangler dev --port 8787 --var DEV_MODE:1 --var SHARD_CAP:3 --var MAX_SHARDS:3 &   node test/server.test.mjs
# contest.test.mjs (14)
npx wrangler dev --port 8788 --var DEV_MODE:1 --var CONTEST_MS:12000 --var DAILY_MSGS:300 --var FLUSH_MS:1000 &   node test/contest.test.mjs
# wallet.test.mjs  (29)  see the header of the file for its wrangler flags
# snapshot.test.mjs (15) see the header of the file for its wrangler flags
```

## deploy your own

1. cloudflare account (free plan is enough) and `npx wrangler login`
2. set the secrets: `npx wrangler secret put TICKET_SECRET` (and `STATS_TOKEN`, `ADMIN_TOKEN`, `HELIUS_KEY`)
3. edit `ORIGINS` in `worker/wrangler.jsonc` to your site's origin, then `npx wrangler deploy`
4. in `site/lobby/mp.js`, change the default `SERVER` url (or set `window.F41_MP_URL`) to your worker

the live server is built from this `worker/` folder. secret values are set as Cloudflare Worker secrets and are not in this repo.

## free tier only

the whole thing is built to run on cloudflare's free plan, so it can't bill anyone. there are built-in daily budget guards (joins, messages, per-socket rate limits). when a limit is reached the lobby falls back to solo.

## license

MIT, see [LICENSE](LICENSE). third-party assets keep their own licenses (see `site/lobby/CREDITS.txt`).

41.
