# Studio Design Board

A desktop app for designing games piece by piece. Each project is a **puzzle spine** (Seed → Essential Experience → … → Pitch). For each piece you get a prompt built from everything locked so far, paste the AI's answer back, pick a candidate, answer the fit questions yourself, and lock it into the **Game Bible**.

Stack: Tauri 2 · React 19 · TypeScript · Zustand · Vite · Vitest.

## Run it

Browser preview (no Rust needed; projects are kept in the browser's localStorage):

```bash
npm install
npm run dev        # http://localhost:1420
```

Desktop app (real project folders on disk). Needs Rust and the [Tauri prerequisites](https://tauri.app/start/prerequisites/):

```bash
npm run tauri dev
```

Checks:

```bash
npm run typecheck
npm test
```

## The project folder is the project

There is no hidden database. Everything is plain text, so studios can keep it in git and agents can read it.

```
tower-tantrum/
  spine.json          template id + every piece definition
  game-bible.md       locked pieces (derived; only the app writes it)
  AGENTS.md           rules for any agent working in the folder
  CLAUDE.md           "@AGENTS.md", so Claude Code reads the same rules
  board.json          the canvas: notes, questions, references, pinned candidates
  pieces/NN-<id>.md   one per piece: status, candidates, fit answers, locked text
  out/                the only folder agents write to (out/NN-<id>.md per answer)
  .agents/skills/     the design skill pack (plus .claude/skills for Claude Code), written on agent export
  .studio/manifest.json  hashes of the protected files at export time
```

Every piece file carries the `bible_hash` of the Game Bible it was written against, so a stale agent answer can be detected.

## Code map

| Path | What it does |
|---|---|
| `src/domain/types.ts` | Piece, project and candidate types |
| `src/domain/templates.ts` | Piece library and the 4 genre templates |
| `src/domain/project.ts` | Spine order, status, fit questions, lock rules |
| `src/domain/prompt.ts` | Builds the chat prompt (Game Bible + framework + fixed answer format) |
| `src/domain/parseAnswer.ts` | Splits an AI answer into Candidate A/B/C (markdown or bold headings, front matter) |
| `src/domain/folderFormat.ts` | Project ⇄ folder files, Game Bible rendering, hash |
| `src/storage/` | `ProjectStorage` with two backends: Tauri folders and browser localStorage |
| `src/state/useBoard.ts` | App state; every change is written straight to the folder |
| `src/ui/` | Start screen, spine rail, five-step piece view, Game Bible panel |
| `src-tauri/` | Desktop shell with the fs, dialog and opener plugins |

## Milestones

1. **MVP: copy and paste** ← this skeleton
2. Agent flow: copy skills into `.agents/skills/`, watch `out/`, import answers, protected-file checks
3. Canvas (tldraw or Excalidraw: check tldraw's commercial licence first)
4. Spine template editor and studio templates
5. In-app API keys (OS keychain), then tablets

## Known gaps

- The desktop build hasn't been compiled yet in this repo (Rust wasn't installed when it was scaffolded).
- `security.csp` in `src-tauri/tauri.conf.json` is still `null`; set a strict policy once the desktop build runs.
- App icons are the Tauri defaults.

## Views

- **Spine**: every piece as a card. *Edit spine* changes this project's pieces; locked pieces stay fixed.
- **Canvas**: free whiteboard. Notes, open questions, playtest notes, parked ideas and references, each linked to a piece. Pin candidates here from a piece's Collect step.
- **Piece**: Learn → Prompt → Collect → Fit check → Lock. Copy the prompt for ChatGPT or Gemini, paste the answer back (or *Paste from clipboard*), then edit, add, remove or pin candidates.
- **Agent export** (Agents buttons, or *Export for agents* in the Game Bible): choose the agent, review the files, write the folder, run the agent, then check its `out/` answer (Bible version, candidates, protected files, stray files) and import it.
- **Templates**: the spine template editor. Saves house templates (kept in the app, not in projects).
