import { bibleEntries } from "../domain/project";
import { useBoard } from "../state/useBoard";

export function BiblePanel() {
  const { project, openExport } = useBoard();
  if (!project) return null;
  const entries = bibleEntries(project);

  return (
    <aside className="bible" aria-label="Game Bible">
      <h2>Game Bible</h2>
      <p className="muted small">Locked pieces. Sent with every prompt and written to game-bible.md, so the AI always knows the design so far.</p>
      {entries.length === 0 && <p className="muted small">Nothing locked yet.</p>}
      {entries.map((e) => (
        <div key={e.def.id} className="bible-entry">
          <div className="bible-name">{e.def.name}</div>
          <div>{e.text}</div>
        </div>
      ))}
      <button className="btn ghost full" onClick={() => openExport()}>
        Export for agents
      </button>
      <p className="muted small">Writes game-bible.md, AGENTS.md, the task file and the design skills, for Claude Code, Codex or Antigravity.</p>
    </aside>
  );
}
