import { openUrl } from "@tauri-apps/plugin-opener";
import { isTauri } from "@tauri-apps/api/core";
import { useState } from "react";
import { AGENTS } from "../domain/agentExport";
import { buildPrompt } from "../domain/prompt";
import { canLock, fitQuestions, nextPieceId, pieceState, statusOf } from "../domain/project";
import type { Candidate } from "../domain/types";
import { useBoard } from "../state/useBoard";

const CHAT_SITES = [
  { name: "ChatGPT", url: "https://chatgpt.com/" },
  { name: "Gemini", url: "https://gemini.google.com/app" },
];

async function openExternal(url: string) {
  if (isTauri()) await openUrl(url);
  else window.open(url, "_blank", "noopener");
}

function CandidateCard({ c, index, picked, editable }: { c: Candidate; index: number; picked: boolean; editable: boolean }) {
  const { pick, editCandidate, removeCandidate, pinCandidate } = useBoard();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(c);

  if (editing) {
    const field = (key: "title" | "body" | "fits" | "risk", label: string, rows = 1) => (
      <label className="field">
        {label}
        {rows > 1 ? (
          <textarea rows={rows} value={draft[key] ?? ""} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
        ) : (
          <input value={draft[key] ?? ""} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
        )}
      </label>
    );
    return (
      <div className={`cand editing ${picked ? "on" : ""}`}>
        <span className="cand-tag">EDITING CANDIDATE {c.label}</span>
        {field("title", "Title")}
        {field("body", "Text", 4)}
        {field("fits", "Fits")}
        {field("risk", "Risk")}
        <div className="row">
          <button
            className="btn small primary"
            onClick={() => {
              editCandidate(index, { title: draft.title.trim() || c.title, body: draft.body.trim(), fits: draft.fits?.trim() || undefined, risk: draft.risk?.trim() || undefined });
              setEditing(false);
            }}
          >
            Save
          </button>
          <button className="btn small ghost" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`cand ${picked ? "on" : ""}`}>
      <button className="cand-main" onClick={() => pick(index)} disabled={!editable} aria-pressed={picked}>
        <span className="cand-tag">
          CANDIDATE {c.label}
          {picked ? " · PICKED" : ""}
        </span>
        <span className="cand-title">{c.title}</span>
        {c.body && <span className="cand-body">{c.body}</span>}
        {c.fits && <span className="cand-meta">Fits: {c.fits}</span>}
        {c.risk && <span className="cand-meta">Risk: {c.risk}</span>}
      </button>
      <div className="cand-actions">
        {editable && (
          <button
            className="link-btn"
            onClick={() => {
              setDraft(c);
              setEditing(true);
            }}
          >
            Edit
          </button>
        )}
        <button className="link-btn" onClick={() => pinCandidate(index)}>
          Pin to canvas
        </button>
        {editable && (
          <button className="link-btn danger" onClick={() => removeCandidate(index)} aria-label={`Remove candidate ${c.label}`}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

export function PieceView() {
  const { project, activeId, notice, pasteAnswer, addCandidate, toggleCheck, lock, setNotice, openExport } = useBoard();
  const [paste, setPaste] = useState("");
  if (!project || !activeId) return null;

  const index = project.spine.findIndex((p) => p.id === activeId);
  const def = project.spine[index];
  const state = pieceState(project, activeId);
  const status = statusOf(project, activeId);
  const questions = fitQuestions(project, activeId);
  const lockCheck = canLock(project, activeId);
  const prompt = buildPrompt(project, activeId);
  const nextName = project.spine.find((p) => p.id === nextPieceId(project))?.name;
  const editable = status !== "locked";
  const hasCands = state.candidates.length > 0;

  const copy = async (site?: (typeof CHAT_SITES)[number]) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setNotice(site ? `Prompt copied. Paste it into ${site.name}, then paste the answer into Collect.` : "Prompt copied.");
      if (site) await openExternal(site.url);
    } catch {
      setNotice("Could not copy. Select the prompt text and copy it by hand.");
    }
  };

  const submit = (text: string, mode: "replace" | "add") => {
    if (pasteAnswer(text, mode)) setPaste("");
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) return setNotice("The clipboard is empty. Copy the AI's whole answer first.");
      submit(text, hasCands ? "add" : "replace");
    } catch {
      setNotice("Could not read the clipboard. Paste the answer into the box instead.");
    }
  };

  return (
    <div className="piece">
      <div className="piece-head">
        <div>
          <div className="eyebrow mono">
            PIECE {String(index + 1).padStart(2, "0")} OF {project.spine.length}
          </div>
          <h1>{def.name}</h1>
        </div>
        <span className={`status ${status}`}>{status === "locked" ? "Locked" : status === "drafting" ? "Drafting" : "Waiting"}</span>
      </div>

      {status === "waiting" && nextName && (
        <div className="banner warn">
          This piece is waiting. Lock <strong>{nextName}</strong> first, so this one can be checked against it.
        </div>
      )}
      {status === "locked" && <div className="banner ok">Locked: {state.locked}</div>}
      {notice && (
        <div className="banner info" role="status">
          {notice}
        </div>
      )}

      <section className="step">
        <h2>
          <span className="badge">1</span> Learn <span className="muted small">{def.framework}</span>
        </h2>
        <p>{def.learn}</p>
      </section>

      <section className="step">
        <h2>
          <span className="badge">2</span> Prompt <span className="muted small">Built from every locked piece</span>
        </h2>
        <pre className="prompt">{prompt}</pre>
        <div className="row">
          <span className="muted small">Chat AIs</span>
          {CHAT_SITES.map((s) => (
            <button key={s.name} className="btn primary" onClick={() => copy(s)}>
              Copy for {s.name}
            </button>
          ))}
          <button className="btn" onClick={() => copy()}>
            Copy prompt
          </button>
        </div>
        <div className="row">
          <span className="muted small">Agents</span>
          {AGENTS.filter((a) => a.id !== "other").map((a) => (
            <button key={a.id} className="btn" onClick={() => openExport(a.id)} disabled={status !== "drafting"}>
              {a.name}
            </button>
          ))}
          <span className="muted small">{status === "drafting" ? "Writes the project folder and brings the agent's answer back here." : "Agents work on the drafting piece."}</span>
        </div>
      </section>

      <section className="step">
        <h2>
          <span className="badge">3</span> Collect <span className="muted small">Paste the answer back; it splits into candidates</span>
        </h2>
        {editable && (
          <>
            <div className="row">
              <label className="sr-only" htmlFor="paste">
                AI answer
              </label>
              <textarea id="paste" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste the AI's answer here…" />
            </div>
            <div className="row">
              <button className="btn" onClick={pasteFromClipboard}>
                Paste from clipboard
              </button>
              <button className="btn" disabled={!paste.trim()} onClick={() => submit(paste, "replace")}>
                {hasCands ? "Replace candidates" : "Split into candidates"}
              </button>
              {hasCands && (
                <button className="btn" disabled={!paste.trim()} onClick={() => submit(paste, "add")}>
                  Add to candidates
                </button>
              )}
              <button className="btn ghost" onClick={addCandidate}>
                + Write one yourself
              </button>
            </div>
          </>
        )}
        {hasCands && (
          <div className="cands">
            {state.candidates.map((c, i) => (
              <CandidateCard key={`${i}-${c.label}-${c.title}`} c={c} index={i} picked={state.pickedIndex === i} editable={editable} />
            ))}
          </div>
        )}
      </section>

      <section className="step">
        <h2>
          <span className="badge">4</span> Fit check <span className="muted small">You answer each question against the locked pieces</span>
        </h2>
        <div className="checks">
          {questions.map((q) => (
            <label key={q.id} className="check">
              <input type="checkbox" checked={!!state.checks[q.id]} onChange={() => toggleCheck(q.id)} disabled={status !== "drafting"} />
              <span>
                <span className="against">AGAINST {q.against.toUpperCase()}</span>
                {q.text}
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="step lock-row">
        <h2>
          <span className="badge">5</span> Lock <span className="muted small">{lockCheck.ok ? "Ready. Locking adds it to the Game Bible." : lockCheck.reason}</span>
        </h2>
        <button className="btn lock" disabled={!lockCheck.ok} onClick={lock}>
          Lock {def.name}
        </button>
      </section>
    </div>
  );
}
