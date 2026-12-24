import { useEffect, useMemo, useRef, useState } from "react";
import { agentFiles, AGENTS, checkAgentAnswer, outPathFor, runInstructions, type AnswerReport } from "../domain/agentExport";
import { pieceFileName, type FileMap } from "../domain/folderFormat";
import { nextPieceId } from "../domain/project";
import { SKILL_PACK } from "../domain/skillPack";
import { projectStorage, storageKind, useBoard } from "../state/useBoard";

type Step = 1 | 2 | 3 | 4;
const LABELS = ["Agent", "Review", "Run", "Import"];

interface Row {
  path: string;
  access: "read-only" | "agent writes" | "app only";
  why: string;
  body: string;
}

/** Groups the export's files into the rows the review step shows; skill folders collapse to one row each. */
function reviewRows(files: FileMap, pieceFile: string, outPath: string): Row[] {
  const rows: Row[] = [];
  const add = (path: string, access: Row["access"], why: string) => files[path] !== undefined && rows.push({ path, access, why, body: files[path] });
  add("game-bible.md", "read-only", "Every locked piece. The agent reads it first.");
  add("AGENTS.md", "read-only", "Shared rules, read by most agents.");
  add("CLAUDE.md", "read-only", "Claude Code reads this name; it imports the shared rules.");
  add(pieceFile, "read-only", "The current task: one piece, its framework and fit question.");
  for (const dir of [".agents/skills/", ".claude/skills/"]) {
    const inside = Object.keys(files).filter((p) => p.startsWith(dir));
    if (inside.length)
      rows.push({
        path: dir,
        access: "read-only",
        why: dir.startsWith(".claude") ? "The same skills, where Claude Code looks for them." : "Your design skills, for the piece's named skill.",
        body: inside.map((p) => p.slice(dir.length)).join("\n"),
      });
  }
  rows.push({ path: "out/", access: "agent writes", why: "The only place the agent may write. The app watches it.", body: `(empty until the agent answers)\n\nExpected: ${outPath}` });
  add(".studio/manifest.json", "app only", "Lets the app spot changes to protected files.");
  const other = Object.keys(files).filter((p) => p.startsWith("pieces/") && p !== pieceFile);
  rows.push({ path: "pieces/ (others)", access: "read-only", why: "Every other piece, with its status. Only the drafting one is the task.", body: other.join("\n") });
  add("spine.json", "read-only", "The spine: every piece definition.");
  return rows;
}

export function AgentExport() {
  const { project, location, exportAgent, setView, importCandidates, addItem, setError } = useBoard();
  const [step, setStep] = useState<Step>(1);
  const [agent, setAgent] = useState(exportAgent);
  const [watch, setWatch] = useState(true);
  const [file, setFile] = useState<string | null>(null);
  const [before, setBefore] = useState<FileMap | null>(null);
  const [report, setReport] = useState<AnswerReport | null>(null);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");
  const [handled, setHandled] = useState<string[]>([]);
  const busy = useRef(false);

  const pieceId = project ? nextPieceId(project) : null;
  const files = useMemo(() => (project && pieceId ? agentFiles(project, agent, SKILL_PACK, pieceId) : {}), [project, agent, pieceId]);

  const check = async (): Promise<AnswerReport | null> => {
    if (!project || !pieceId || !location || !before || busy.current) return null;
    busy.current = true;
    try {
      const r = checkAgentAnswer(project, pieceId, await projectStorage.read(location), before);
      setReport(r);
      return r;
    } catch (e) {
      setError(`Could not read the folder: ${(e as Error).message}`);
      return null;
    } finally {
      busy.current = false;
    }
  };

  // Watch out/ while the agent runs: poll the folder until the answer file appears.
  useEffect(() => {
    if (step !== 3 || !watch || !before) return;
    const t = window.setInterval(async () => {
      const r = await check();
      if (r?.outText !== null && r?.outText !== undefined) setStep(4);
    }, 2000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, watch, before]);

  if (!project || !location) return null;
  if (!pieceId) {
    return (
      <div className="flow">
        <h1>Send to an agent</h1>
        <div className="banner ok">Every piece is locked. There is nothing left for an agent to draft.</div>
        <button className="btn" onClick={() => setView("piece")}>
          Back to the board
        </button>
      </div>
    );
  }

  const def = project.spine.find((p) => p.id === pieceId)!;
  const pieceFile = pieceFileName(project, pieceId);
  const outPath = outPathFor(project, pieceId);
  const info = AGENTS.find((a) => a.id === agent)!;
  const run = runInstructions(agent, location, pieceFile);
  const rows = reviewRows(files, pieceFile, outPath);
  const shown = rows.find((r) => r.path === file) ?? rows.find((r) => r.path === pieceFile) ?? rows[0];
  const num = String(project.spine.indexOf(def) + 1).padStart(2, "0");

  const writeFolder = async () => {
    try {
      await projectStorage.write(location, files);
      setBefore(await projectStorage.read(location));
      setReport(null);
      setHandled([]);
      setStep(3);
    } catch (e) {
      setError(`Could not write the folder: ${(e as Error).message}`);
    }
  };

  const submitManual = async () => {
    try {
      await projectStorage.write(location, { [outPath]: manual });
      setManual("");
      const r = await check();
      if (r) setStep(4);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const keepAsNote = async (path: string) => {
    const disk = await projectStorage.read(location);
    const text = (disk[path] ?? "").slice(0, 1200);
    addItem("note", 820, 60 + handled.length * 30, { title: path.toUpperCase(), text, pieceId });
    setHandled([...handled, path]);
  };

  const discard = async (path: string) => {
    await projectStorage.remove(location, [path]);
    setHandled([...handled, path]);
  };

  return (
    <div className="flow">
      <div className="flow-head">
        <div>
          <div className="eyebrow mono">
            PIECE {num} · {def.name.toUpperCase()} · SEND TO AGENT
          </div>
          <h1>Agent export</h1>
          <p className="muted">The app writes the project folder, the agent works inside it, and the app imports its answer back onto the board. The Game Bible only changes when you lock a piece here.</p>
        </div>
        <ol className="stepper">
          {LABELS.map((l, i) => {
            const n = (i + 1) as Step;
            const reachable = n === 1 || n === 2 || ((n === 3 || n === 4) && !!before);
            return (
              <li key={l}>
                <button className={`pill ${n === step ? "on" : n < step ? "past" : ""}`} onClick={() => reachable && setStep(n)} disabled={!reachable} aria-current={n === step ? "step" : undefined}>
                  <span className="pill-num">{n}</span>
                  {l}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {step === 1 && (
        <section className="step">
          <h2>1 · Choose the agent</h2>
          <div className="agent-grid">
            {AGENTS.map((a) => (
              <button key={a.id} className={`agent-card ${a.id === agent ? "on" : ""}`} onClick={() => setAgent(a.id)} aria-pressed={a.id === agent}>
                <span className="cand-title">{a.name}</span>
                <span className="muted small">Reads {a.reads}</span>
                <span className="cand-body">{a.note}</span>
              </button>
            ))}
          </div>
          <div className="row wide">
            <div className="field grow">
              Project folder
              <code className="path">{storageKind === "browser" ? `${location} (kept in this browser)` : location}</code>
            </div>
            <div className="field grow">
              When the agent finishes
              <div className="seg">
                <button className={watch ? "on" : ""} onClick={() => setWatch(true)} aria-pressed={watch}>
                  Import automatically
                </button>
                <button className={!watch ? "on" : ""} onClick={() => setWatch(false)} aria-pressed={!watch}>
                  I'll check it myself
                </button>
              </div>
            </div>
          </div>
          <div className="row end">
            <button className="btn ghost" onClick={() => setView("piece")}>
              Cancel
            </button>
            <button className="btn primary" onClick={() => setStep(2)}>
              Review the folder
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="step">
          <h2>
            2 · Review what gets written for {info.name} <span className="muted small">Click a file to preview it</span>
          </h2>
          <div className="review">
            <div className="tree">
              {rows.map((r) => (
                <button key={r.path} className={`tree-row ${r.path === shown.path ? "on" : ""}`} onClick={() => setFile(r.path)}>
                  <span className="mono grow">{r.path}</span>
                  <span className={`access ${r.access.replace(" ", "-")}`}>{r.access}</span>
                </button>
              ))}
            </div>
            <div className="preview">
              <div className="row between">
                <span className="mono">{shown.path}</span>
                <span className="muted small">{shown.why}</span>
              </div>
              <pre className="prompt tall">{shown.body}</pre>
            </div>
          </div>
          <div className="row between">
            <button className="btn ghost" onClick={() => setStep(1)}>
              Back
            </button>
            <button className="btn primary" onClick={writeFolder}>
              Write folder
            </button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="step">
          <h2>3 · Run it in {info.name}</h2>
          <div className="row top wide">
            <div className="grow col">
              <p>{run.intro}</p>
              <pre className="prompt cmd">{run.cmd}</pre>
              <div className="row">
                <button
                  className="btn"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(run.cmd);
                      setCopied(true);
                    } catch {
                      setError("Could not copy. Select the text and copy it by hand.");
                    }
                  }}
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                {projectStorage.reveal && (
                  <button className="btn" onClick={() => projectStorage.reveal!(location).catch((e) => setError((e as Error).message))}>
                    Open folder
                  </button>
                )}
              </div>
            </div>
            <div className="watch">
              <div className="row">
                <span className={`pulse ${report?.outText ? "done" : ""}`} aria-hidden="true" />
                <strong>{report?.outText ? "Answer arrived" : watch ? "Watching out/" : "Waiting for you"}</strong>
              </div>
              <p className="muted small">{watch ? `The app checks the folder every 2 seconds. When ${outPath} appears, you go to the check step.` : "When the agent is done, press Check the answer."}</p>
              <label className="field">
                No agent here? Paste its answer file
                <textarea rows={3} value={manual} onChange={(e) => setManual(e.target.value)} placeholder={`Contents for ${outPath}`} />
              </label>
              <button className="btn small" disabled={!manual.trim()} onClick={submitManual}>
                Save to {outPath}
              </button>
            </div>
          </div>
          <div className="row between">
            <button className="btn ghost" onClick={() => setStep(2)}>
              Back
            </button>
            <button
              className="btn primary"
              onClick={async () => {
                if (await check()) setStep(4);
              }}
            >
              Check the answer
            </button>
          </div>
        </section>
      )}

      {step === 4 && report && (
        <section className="step">
          <h2>4 · Check and import the answer</h2>
          <div className="row top wide">
            <div className="col grow narrow">
              {report.checks.map((c) => (
                <div key={c.title} className="check-row">
                  <span className={`check-icon ${c.level}`} aria-label={c.level}>
                    {c.level === "ok" ? "✓" : c.level === "warn" ? "!" : "×"}
                  </span>
                  <div className="col tight">
                    <strong className="small-strong">{c.title}</strong>
                    <span className="muted small">{c.text}</span>
                  </div>
                </div>
              ))}
              {report.stray
                .filter((p) => !handled.includes(p))
                .map((p) => (
                  <div key={p} className="row stray">
                    <span className="mono small grow">{p}</span>
                    <button className="btn small" onClick={() => keepAsNote(p)}>
                      Keep as canvas note
                    </button>
                    <button className="btn small ghost" onClick={() => discard(p)}>
                      Discard
                    </button>
                  </div>
                ))}
            </div>
            <div className="col answer-col">
              <span className="mono">{report.outPath}</span>
              <pre className="prompt tall">{report.outText ?? "(no file yet)"}</pre>
            </div>
          </div>
          <div className="row between">
            <button className="btn ghost" onClick={() => setStep(3)}>
              Back
            </button>
            <div className="row">
              <button className="btn ghost" onClick={check}>
                Check again
              </button>
              <button className="btn lock" disabled={!report.canImport} onClick={() => importCandidates(pieceId, report.candidates)}>
                Import {report.candidates.length} candidate{report.candidates.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </section>
      )}

      <section aria-label="Folder rules" className="rules">
        {[
          ["RULE 1 · BIBLE IS READ-ONLY", "The agent may read game-bible.md but never change it. Only locking a piece in the app changes it."],
          ["RULE 2 · WRITE ONLY TO OUT/", "One answer file per piece. Files written anywhere else are shown to you, to keep or discard."],
          ["RULE 3 · FIXED ANSWER FORMAT", "A header naming the piece and Bible version, then Candidate A, B, C, each with Fits and Risk lines."],
          ["RULE 4 · RE-EXPORT ON LOCK", "Every lock rewrites the Bible and the piece files, so the agent never works from an old design."],
        ].map(([t, d]) => (
          <div key={t} className="rule">
            <div className="rule-title">{t}</div>
            <div>{d}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
