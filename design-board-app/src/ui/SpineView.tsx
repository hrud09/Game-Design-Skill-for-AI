import { pieceState, statusOf } from "../domain/project";
import { useBoard } from "../state/useBoard";

const LABEL = { locked: "Locked", drafting: "Drafting", waiting: "Waiting" } as const;

export function SpineView() {
  const { project, select, openEditor, notice } = useBoard();
  if (!project) return null;

  return (
    <div className="spine-view">
      <div className="row between end-align">
        <div>
          <h1 className="view-title">Spine</h1>
          <p className="muted">The whole design at a glance. Each piece is a decision. Locked pieces form the Game Bible that every new prompt carries.</p>
        </div>
        <button className="btn" onClick={() => openEditor("project")}>
          Edit spine
        </button>
      </div>
      {notice && (
        <div className="banner info" role="status">
          {notice}
        </div>
      )}
      <div className="spine-grid">
        {project.spine.map((p, i) => {
          const st = statusOf(project, p.id);
          const state = pieceState(project, p.id);
          const summary =
            state.locked ??
            (st === "drafting"
              ? state.candidates.length
                ? `${state.candidates.length} candidates. ${state.pickedIndex !== null ? "One picked." : "None picked yet."}`
                : "In progress. Open it to generate candidates."
              : "Unlocks after the pieces before it.");
          const notes = project.board.filter((b) => b.pieceId === p.id).length;
          return (
            <div key={p.id} className={`spine-card ${st}`}>
              <div className="row between">
                <span className="mono small muted">PIECE {String(i + 1).padStart(2, "0")}</span>
                <span className={`status ${st}`}>{LABEL[st]}</span>
              </div>
              <div className="cand-title">{p.name}</div>
              <div className="cand-body grow">{summary}</div>
              <div className="row between">
                <button className="btn small" onClick={() => select(p.id)}>
                  Open piece
                </button>
                {notes > 0 && (
                  <span className="muted small">
                    {notes} on canvas
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
