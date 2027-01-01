# Jhoomka prototype

Playable browser slot. PixiJS + TypeScript client, Node.js (Fastify) server, PostgreSQL for balances and rounds, Redis for sessions and locks. Virtual coins only.

## Run it
    npm install
    npm run dev
Open http://127.0.0.1:5173. With no `.env`, a real PostgreSQL starts from npm (data in `.pgdata/`) and memory stands in for Redis.

To use your own databases: `docker compose up -d`, then copy `.env.example` to `.env`.

| Command | What it does |
|---|---|
| `npm test` | Game rules, 96% return, double-charge and bonus tests |
| `npm run build` then `npm start` | Production build, served by Node. Needs `DATABASE_URL` (and `REDIS_URL` when `NODE_ENV=production`) |
| `npm run art` | Cuts the sheets in the folder above into `client/public/art/` |

## How it fits together
- `../Math/config.json` is the only source of game rules. Restart the server after changing it.
- `shared/engine.ts` works out spins. Only the server runs it with real randomness; the client just shows results.
- `server/service.ts` takes the bet, stores the round and pays the win in one database transaction. Sending a request twice never charges twice.
- `client/src/main.ts` runs the game flow: title, guided first play, spins, bonus.
- `scene.ts` is the PixiJS stage. `world.ts` shows the neon street (night and party), `actor.ts` animates characters, `reel.ts` the reels, `fx.ts` the particles, `sound.ts` the music and effects, `art.ts` loads pictures.
- Buttons and dialogs are HTML so they work with a keyboard and screen reader.

## New art, made with Codex
`../Art/CODEX.md` tells Codex how to make every symbol and animation, one job at a time. `npm run art:status` shows progress and `../Art/review.html` shows every accepted picture moving. Accepted art goes to `client/public/anim/` and the game uses it after a reload. Anything not made yet keeps the current picture and motion. The job list is in `scripts/art/jobs.ts`.

## Interface art
`client/public/ui/` holds the cabinet, logo, buttons, panels, 3D lettering and backdrops. `scripts/ui/build.py` makes all of it: the cabinet, logo and spin button are cut from the approved board (`../Art/Bombay_Pop_B.png`), and the rest is rendered to match. To rebuild: `pip install numpy scipy pillow fonttools brotli`, then `python scripts/ui/build.py`. The earlier stone-style kit is in `../Art/old/ui_stone_kit/`. `scene.ts` places the cabinet and tells the page where it is, so the HTML buttons line up with it.

## Not in the prototype
Accounts, daily and timed gifts, purchases, autoplay, story meter, frame-by-frame character animation. Music and sounds are made in code as placeholders. Names (charmer, hero, father, mother, heroine) are placeholders too.
`DEV_TOOLS=1` lets players force results and add coins. Never set it on a public server.
