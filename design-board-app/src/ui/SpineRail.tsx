import { bibleEntries, statusOf } from "../domain/project";
import { useBoard } from "../state/useBoard";

const LABEL = { locked: "Locked", drafting: "Drafting", waiting: "Waiting" } as const;

export function SpineRail() {
  const { project, activeId, select, openEditor } = useBoard();
  if (!project) return null;
  const locked = bibleEntries(project).length;

  return (
    <aside className="rail" aria-label="Puzzle spine">
      <div className="rail-head">
        <span className="eyebrow">PUZZLE SPINE</span>
        <span className="muted small">
          {locked} of {project.spine.length} locked
        </span>
      </div>
      <ol className="spine">
        {project.spine.map((p, i) => {
          const status = statusOf(project, p.id);
          return (
            <li key={p.id}>
              <button className={`spine-item ${p.id === activeId ? "active" : ""}`} onClick={() => select(p.id)} aria-current={p.id === activeId ? "step" : undefined}>
                <span className="num">{String(i + 1).padStart(2, "0")}</span>
                <span className={`dot ${status}`} aria-hidden="true" />
                <span className="spine-name">{p.name}</span>
                <span className={`status ${status}`}>{LABEL[status]}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <button className="btn dashed full" onClick={() => openEditor("project")}>
        + Add or edit pieces
      </button>
      <p className="muted small">A piece unlocks only after the one before it is locked. Locked pieces stay fixed when you edit the spine.</p>
    </aside>
  );
}
