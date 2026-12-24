import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { statusOf } from "../domain/project";
import type { BoardItem, BoardKind, Project } from "../domain/types";
import { useBoard } from "../state/useBoard";

const SURFACE_W = 1800;
const SURFACE_H = 1200;
const SPINE_X = 24;
const SPINE_Y = 24;
const SPINE_W = 190;
const ROW = 38;

const KINDS: { kind: BoardKind; label: string; add: string }[] = [
  { kind: "note", label: "NOTE", add: "Note" },
  { kind: "question", label: "OPEN QUESTION", add: "Open question" },
  { kind: "playtest", label: "PLAYTEST NOTE", add: "Playtest note" },
  { kind: "parked", label: "PARKED IDEA", add: "Parked idea" },
  { kind: "reference", label: "REFERENCE", add: "Reference" },
];

function labelOf(item: BoardItem): string {
  return item.title || KINDS.find((k) => k.kind === item.kind)?.label || "CANDIDATE";
}

function spineAnchor(project: Project, pieceId: string): { x: number; y: number } | null {
  const i = project.spine.findIndex((p) => p.id === pieceId);
  return i < 0 ? null : { x: SPINE_X + SPINE_W, y: SPINE_Y + i * ROW + 15 };
}

function Item({ item, project, onMove }: { item: BoardItem; project: Project; onMove: (id: string, x: number, y: number | null) => void }) {
  const { updateItem, removeItem, select, setView } = useBoard();
  const [text, setText] = useState(item.text);
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  useEffect(() => setText(item.text), [item.text]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, select")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { dx: e.clientX - item.x, dy: e.clientY - item.y };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    onMove(item.id, Math.max(0, Math.min(SURFACE_W - item.w, e.clientX - drag.current.dx)), Math.max(0, Math.min(SURFACE_H - 60, e.clientY - drag.current.dy)));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
    onMove(item.id, -1, null); // commit
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 40 : 10;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    updateItem(item.id, { x: Math.max(0, item.x + d[0]), y: Math.max(0, item.y + d[1]) });
  };

  const linked = project.spine.find((p) => p.id === item.pieceId);

  return (
    <div className={`board-item k-${item.kind}`} style={{ left: item.x, top: item.y, width: item.w }}>
      <div
        className="board-handle"
        tabIndex={0}
        role="button"
        aria-label={`Move ${labelOf(item).toLowerCase()}. Arrow keys move it.`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onKeyDown={key}
      >
        <span className="board-label">{labelOf(item)}</span>
        <button className="icon-btn" aria-label="Delete" onClick={() => removeItem(item.id)}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <label className="sr-only" htmlFor={`t-${item.id}`}>
        {labelOf(item)} text
      </label>
      <textarea
        id={`t-${item.id}`}
        className="board-text"
        value={text}
        rows={Math.min(8, Math.max(2, Math.ceil(text.length / 30)))}
        placeholder={item.kind === "reference" ? "Link or description of the reference…" : "Write here…"}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text !== item.text && updateItem(item.id, { text })}
      />
      <div className="board-foot">
        <label className="sr-only" htmlFor={`l-${item.id}`}>
          Linked piece
        </label>
        <select id={`l-${item.id}`} value={item.pieceId ?? ""} onChange={(e) => updateItem(item.id, { pieceId: e.target.value || null })}>
          <option value="">Not linked</option>
          {project.spine.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {linked && (
          <button
            className="link-btn"
            onClick={() => {
              select(linked.id);
              setView("piece");
            }}
          >
            Open
          </button>
        )}
      </div>
    </div>
  );
}

export function CanvasView() {
  const { project, activeId, addItem, updateItem, select } = useBoard();
  const scroller = useRef<HTMLDivElement>(null);
  /** Positions while dragging; written to the project on drop. */
  const [live, setLive] = useState<Record<string, { x: number; y: number }>>({});
  if (!project) return null;

  const onMove = (id: string, x: number, y: number | null) => {
    if (y === null) {
      const pos = live[id];
      if (pos) updateItem(id, pos);
      setLive((l) => Object.fromEntries(Object.entries(l).filter(([k]) => k !== id)));
      return;
    }
    setLive((l) => ({ ...l, [id]: { x, y } }));
  };

  const add = (kind: BoardKind) => {
    // Take the first free slot in a grid to the right of the spine, scanning from the visible area.
    const el = scroller.current;
    const left = Math.max(260, (el?.scrollLeft ?? 0) + 260);
    const top = (el?.scrollTop ?? 0) + 30;
    const taken = (x: number, y: number) => project.board.some((b) => x < b.x + b.w + 20 && b.x < x + 240 && y < b.y + 170 && b.y < y + 170);
    for (let row = 0; row < 12; row++)
      for (let col = 0; col < 5; col++) {
        const x = left + col * 260;
        const y = top + row * 180;
        if (x + 240 <= SURFACE_W && y + 160 <= SURFACE_H && !taken(x, y)) {
          addItem(kind, x, y, { pieceId: activeId });
          el?.scrollTo({ left: Math.max(0, x - 260), top: Math.max(0, y - 30), behavior: "smooth" });
          return;
        }
      }
    addItem(kind, left, top, { pieceId: activeId });
  };

  const items = project.board.map((b) => (live[b.id] ? { ...b, ...live[b.id] } : b));

  return (
    <div className="canvas-view">
      <div className="row between">
        <div>
          <h1 className="view-title">Canvas</h1>
          <p className="muted">The free whiteboard. The spine runs down the left; notes, references, parked ideas and pinned candidates sit next to the piece they belong to.</p>
        </div>
      </div>
      <div className="row">
        {KINDS.map((k) => (
          <button key={k.kind} className="btn small" onClick={() => add(k.kind)}>
            + {k.add}
          </button>
        ))}
        <span className="muted small">New items link to the open piece. Drag by the top bar, or focus it and use the arrow keys.</span>
      </div>
      <div className="surface-wrap" ref={scroller}>
        <div className="surface" style={{ width: SURFACE_W, height: SURFACE_H }}>
          <svg className="links" width={SURFACE_W} height={SURFACE_H} aria-hidden="true">
            {items.map((b) => {
              const a = b.pieceId ? spineAnchor(project, b.pieceId) : null;
              if (!a) return null;
              const tx = b.x;
              const ty = b.y + 14;
              const mid = (a.x + tx) / 2;
              return <path key={b.id} d={`M${a.x} ${a.y} C${mid} ${a.y}, ${mid} ${ty}, ${tx} ${ty}`} className={b.pieceId === activeId ? "link on" : "link"} />;
            })}
          </svg>
          <ol className="mini-spine" style={{ left: SPINE_X, top: SPINE_Y, width: SPINE_W }}>
            {project.spine.map((p) => {
              const st = statusOf(project, p.id);
              return (
                <li key={p.id}>
                  <button className={`mini ${p.id === activeId ? "on" : ""}`} onClick={() => select(p.id)} title={`Open ${p.name}`}>
                    <span className={`dot ${st}`} aria-hidden="true" />
                    {p.name}
                  </button>
                </li>
              );
            })}
          </ol>
          {items.map((b) => (
            <Item key={b.id} item={b} project={project} onMove={onMove} />
          ))}
          {!items.length && (
            <div className="surface-empty" style={{ left: 300, top: 120 }}>
              Empty board. Add a note above, or pin a candidate from a piece's Collect step.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
