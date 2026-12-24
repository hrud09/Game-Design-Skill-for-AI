import { useState } from "react";
import { pieceState } from "../domain/project";
import { SKILL_NAMES } from "../domain/skillPack";
import { customPiece, dependents, frozenCount, insertPiece, libraryPiece, movePiece, removePiece, spineIssues, toggleDep, updateDef } from "../domain/spineEdit";
import { buildSpine, PIECE_LIBRARY, TEMPLATES, type SpineTemplate } from "../domain/templates";
import type { PieceDef } from "../domain/types";
import { useBoard } from "../state/useBoard";
import { loadHouseTemplates, saveHouseTemplates } from "../storage/templateStore";

function slug(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "house";
}

export function SpineEditor() {
  const { project, editorMode, applySpine, setView } = useBoard();
  const projectMode = editorMode === "project" && !!project;

  const [house, setHouse] = useState<SpineTemplate[]>(loadHouseTemplates);
  const templates = [...TEMPLATES, ...house];
  const [tplId, setTplId] = useState<string>(projectMode ? "" : TEMPLATES[0].id);
  const [spine, setSpine] = useState<PieceDef[]>(() => (projectMode ? project!.spine.map((p) => ({ ...p, answersTo: [...p.answersTo] })) : buildSpine(TEMPLATES[0])));
  const [sel, setSel] = useState<string>(spine[Math.min(4, spine.length - 1)]?.id ?? "");
  const [pending, setPending] = useState<{ id: string; msg: string } | null>(null);
  const [saveName, setSaveName] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const frozen = projectMode ? frozenCount(project!) : 0;
  const tpl = templates.find((t) => t.id === tplId);
  const issues = spineIssues(spine);
  const issueFor = (id: string) => issues.filter((i) => i.pieceId === id);

  const change = (next: PieceDef[]) => {
    setSpine(next);
    setDirty(true);
    setSaved(null);
  };

  const pickTemplate = (t: SpineTemplate) => {
    const b = buildSpine(t);
    setTplId(t.id);
    setSpine(b);
    setSel(b[Math.min(4, b.length - 1)].id);
    setPending(null);
    setDirty(false);
    setSaved(null);
    setSaveName(t.house ? t.name : "");
  };

  const si = Math.max(0, spine.findIndex((p) => p.id === sel));
  const cur = spine[si];
  const curFrozen = si < frozen;
  const ids = spine.map((p) => p.id);
  const nameOf = (id: string) => spine.find((p) => p.id === id)?.name ?? id;

  const doRemove = (id: string) => {
    const next = removePiece(spine, id);
    change(next);
    setPending(null);
    if (sel === id) setSel(next[Math.max(0, Math.min(si, next.length - 1))]?.id ?? "");
  };

  const askRemove = (p: PieceDef) => {
    const users = dependents(spine, p.id).map((q) => q.name);
    const work = projectMode && (pieceState(project!, p.id).candidates.length > 0 || Object.keys(pieceState(project!, p.id).checks).length > 0);
    if (!users.length && !work) return doRemove(p.id);
    const parts = [`Remove ${p.name}?`];
    if (users.length) parts.push(`${users.join(", ")} ${users.length > 1 ? "answer" : "answers"} to it; their fit checks lose that question.`);
    if (work) parts.push("Its candidates and fit answers in this project are deleted too.");
    setPending({ id: p.id, msg: parts.join(" ") });
  };

  const saveHouse = () => {
    const name = saveName.trim();
    if (!name) return;
    const existing = house.find((t) => t.name.toLowerCase() === name.toLowerCase());
    let id = existing?.id ?? `house-${slug(name)}`;
    while (!existing && templates.some((t) => t.id === id)) id += "-2";
    const t: SpineTemplate = { id, name, description: "House template", pieceIds: spine.map((p) => p.id), spine, house: true };
    const next = existing ? house.map((h) => (h.id === existing.id ? t : h)) : [...house, t];
    saveHouseTemplates(next);
    setHouse(next);
    if (!projectMode) setTplId(id);
    setDirty(false);
    setSaved(`Saved as "${name}". New projects can start from it.`);
  };

  const deleteHouse = () => {
    if (!tpl?.house) return;
    const next = house.filter((h) => h.id !== tpl.id);
    saveHouseTemplates(next);
    setHouse(next);
    pickTemplate(TEMPLATES[0]);
  };

  const preview = cur
    ? [
        ...cur.answersTo.filter((d) => ids.indexOf(d) >= 0 && ids.indexOf(d) < si).map((d) => ({ against: nameOf(d).toUpperCase(), text: `Does it fit the locked ${nameOf(d)}?` })),
        { against: "THIS PIECE", text: cur.fit || "(write a fit question)" },
      ]
    : [];
  const later = cur ? cur.answersTo.filter((d) => ids.indexOf(d) > si) : [];
  const library = Object.keys(PIECE_LIBRARY).filter((k) => !ids.includes(k));
  const field = (key: "name" | "framework" | "task" | "fit" | "learn") => ({
    value: cur?.[key] ?? "",
    disabled: curFrozen,
    onChange: (e: { target: { value: string } }) => cur && change(updateDef(spine, cur.id, { [key]: e.target.value })),
  });

  return (
    <div className="editor">
      <div className="row between end-align">
        <div>
          <div className="eyebrow mono">{projectMode ? `PROJECT · ${project!.name.toUpperCase()}` : "STUDIO SETTINGS · SPINE TEMPLATES"}</div>
          <h1 className="view-title">{projectMode ? "Edit this project's spine" : "Spine template editor"}</h1>
          <p className="muted">
            {projectMode
              ? "Add, rename, reorder or remove pieces for this game. Locked pieces stay where they are; new and moved pieces must come after them."
              : "Shape the puzzle spine for a genre or for your studio's own process. Each piece decides its own prompt, its fit question and which earlier pieces it must answer to."}
          </p>
        </div>
        <div className="row">
          {projectMode ? (
            <>
              <button className="btn ghost" onClick={() => setView("spine")}>
                Cancel
              </button>
              <button className="btn primary" disabled={!!issues.length || !dirty} onClick={() => applySpine(spine)}>
                Apply to project
              </button>
            </>
          ) : (
            <>
              <button className="btn ghost" onClick={() => tpl && pickTemplate(tpl)} disabled={!dirty}>
                Reset template
              </button>
              <button className="btn ghost" onClick={() => setView("piece")}>
                Done
              </button>
            </>
          )}
        </div>
      </div>

      <div className="editor-cols">
        <aside className="ed-templates">
          {projectMode ? (
            <>
              <div className="eyebrow pad">THIS PROJECT</div>
              <p className="muted small pad">
                {frozen} locked piece{frozen === 1 ? "" : "s"} frozen. Started from {templates.find((t) => t.id === project!.templateId)?.name ?? project!.templateId}.
              </p>
            </>
          ) : (
            <>
              <div className="eyebrow pad">TEMPLATES</div>
              {templates.map((t) => (
                <button key={t.id} className={`tpl-row ${t.id === tplId ? "on" : ""}`} onClick={() => pickTemplate(t)}>
                  <span className="tpl-name">{t.name}</span>
                  <span className="muted small">
                    {t.house ? "House template · yours" : t.description} · {(t.spine ?? t.pieceIds).length} pieces
                  </span>
                </button>
              ))}
              <p className="muted small pad">Projects copy a template when they start. Editing a template never changes a project already running.</p>
            </>
          )}
          <div className="save-box">
            <label className="field">
              {tpl?.house && !projectMode ? "House template name" : "Save as house template"}
              <input value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="e.g. Studio standard" />
            </label>
            <button className="btn primary small" disabled={!saveName.trim() || !!issues.length} onClick={saveHouse}>
              {house.some((h) => h.name.toLowerCase() === saveName.trim().toLowerCase()) ? "Update house template" : "Save as house template"}
            </button>
            {tpl?.house && !projectMode && (
              <button className="btn ghost small" onClick={deleteHouse}>
                Delete this house template
              </button>
            )}
            {saved && (
              <span className="ok-text small" role="status">
                {saved}
              </span>
            )}
          </div>
        </aside>

        <section className="ed-list">
          <div className="row between">
            <h2>{projectMode ? project!.name : tpl?.name ?? "Spine"}</h2>
            <span className="muted small">{spine.length} pieces</span>
          </div>
          {pending && (
            <div className="banner warn col">
              <span>{pending.msg}</span>
              <div className="row">
                <button className="btn small primary" onClick={() => doRemove(pending.id)}>
                  Remove anyway
                </button>
                <button className="btn small ghost" onClick={() => setPending(null)}>
                  Keep it
                </button>
              </div>
            </div>
          )}
          <ol className="ed-spine">
            {spine.map((p, i) => {
              const bad = issueFor(p.id);
              const fz = i < frozen;
              return (
                <li key={p.id} className={`ed-row ${p.id === sel ? "on" : ""} ${bad.length ? "bad" : ""}`}>
                  <span className="num">{String(i + 1).padStart(2, "0")}</span>
                  <button className="ed-pick" onClick={() => setSel(p.id)} aria-current={p.id === sel ? "true" : undefined}>
                    <span className="ed-name">
                      {p.name || "(no name)"}
                      {fz && <span className="status locked"> · Locked</span>}
                    </span>
                    <span className={`small ${bad.length ? "warn-text" : "muted"}`}>{bad.length ? bad[0].text : `Answers to ${p.answersTo.length || "none"} · ${p.skill}`}</span>
                  </button>
                  <button className="icon-btn boxed" aria-label={`Move ${p.name} up`} disabled={fz || i - 1 < frozen} onClick={() => change(movePiece(spine, i, -1))}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="m6 15 6-6 6 6" />
                    </svg>
                  </button>
                  <button className="icon-btn boxed" aria-label={`Move ${p.name} down`} disabled={fz || i === spine.length - 1} onClick={() => change(movePiece(spine, i, 1))}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  <button className="icon-btn boxed" aria-label={`Remove ${p.name}`} disabled={fz} onClick={() => askRemove(p)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="ed-library">
            <span className="muted small">Add from the piece library</span>
            <div className="row">
              {library.map((k) => (
                <button
                  key={k}
                  className="chip dashed"
                  onClick={() => {
                    change(insertPiece(spine, libraryPiece(k)));
                    setSel(k);
                  }}
                >
                  + {PIECE_LIBRARY[k].name}
                </button>
              ))}
              <button
                className="chip dashed accent"
                onClick={() => {
                  const c = customPiece(spine);
                  change(insertPiece(spine, c));
                  setSel(c.id);
                }}
              >
                + Blank custom piece
              </button>
            </div>
          </div>
        </section>

        {cur && (
          <section className="ed-def">
            <div className="row between">
              <h2>Piece definition</h2>
              <span className="mono small muted">
                PIECE {String(si + 1).padStart(2, "0")} · {cur.id}
              </span>
            </div>
            {curFrozen && <div className="banner ok">Locked in this project, so its definition can't change.</div>}
            <label className="field">
              Name
              <input {...field("name")} />
            </label>
            <div className="row top">
              <label className="field grow">
                Framework
                <input {...field("framework")} />
              </label>
              <label className="field">
                Agent skill
                <select value={cur.skill} disabled={curFrozen} onChange={(e) => change(updateDef(spine, cur.id, { skill: e.target.value }))}>
                  {[...new Set([...SKILL_NAMES, cur.skill])].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              Learn (shown to the designer)
              <textarea rows={2} {...field("learn")} />
            </label>
            <label className="field">
              Prompt task (what the AI is asked for)
              <textarea rows={2} {...field("task")} />
            </label>
            <label className="field">
              Its own fit question
              <input {...field("fit")} />
            </label>
            <div className="col">
              <span className="muted small">Must answer to (earlier pieces only)</span>
              <div className="row">
                {spine.slice(0, si).map((q) => {
                  const on = cur.answersTo.includes(q.id);
                  return (
                    <button key={q.id} className={`chip ${on ? "on" : ""}`} aria-pressed={on} disabled={curFrozen} onClick={() => change(toggleDep(spine, cur.id, q.id))}>
                      {on ? "✓" : "+"} {q.name}
                    </button>
                  );
                })}
              </div>
              {si === 0 && <span className="muted small">The first piece has nothing to answer to.</span>}
              {later.length > 0 && (
                <span className="warn-text small">
                  Still answers to {later.map(nameOf).join(", ")}, which now comes later.{" "}
                  <button className="link-btn" disabled={curFrozen} onClick={() => change(updateDef(spine, cur.id, { answersTo: cur.answersTo.filter((d) => !later.includes(d)) }))}>
                    Drop those links
                  </button>
                </span>
              )}
            </div>
            <div className="fit-preview">
              <span className="eyebrow">PREVIEW · FIT CHECK THE DESIGNER WILL SEE</span>
              {preview.map((q) => (
                <div key={q.against} className="row top tight">
                  <span className="box" aria-hidden="true" />
                  <span>
                    <span className="muted small strong">{q.against} · </span>
                    {q.text}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
