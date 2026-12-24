import { useState } from "react";
import { allTemplates } from "../storage/templateStore";
import { storageKind, useBoard } from "../state/useBoard";

export function StartScreen() {
  const { newProject, openProject, openEditor } = useBoard();
  const templates = allTemplates();
  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState(templates[0].id);

  return (
    <div className="start">
      <h1>Start a game design</h1>
      <p className="muted">
        Each project is a folder of plain files: the spine, one file per piece, and a Game Bible that agents can read.
        {storageKind === "browser" && " In this browser preview, projects are kept in the browser instead."}
      </p>

      <label className="field">
        Working title
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tower Tantrum" />
      </label>

      <fieldset className="templates">
        <legend>Spine template</legend>
        {templates.map((t) => (
          <label key={t.id} className={`template ${t.id === templateId ? "on" : ""}`}>
            <input type="radio" name="template" value={t.id} checked={t.id === templateId} onChange={() => setTemplateId(t.id)} />
            <span className="template-name">{t.name}</span>
            <span className="muted small">
              {t.house ? "House template" : t.description} · {(t.spine ?? t.pieceIds).length} pieces
            </span>
          </label>
        ))}
      </fieldset>

      <div className="row">
        <button className="btn primary" disabled={!name.trim()} onClick={() => newProject(name, templateId)}>
          {storageKind === "folder" ? "Create project folder…" : "Create project"}
        </button>
        <button className="btn ghost" onClick={openProject}>
          Open existing…
        </button>
        <button className="btn ghost" onClick={() => openEditor("templates")}>
          Edit spine templates…
        </button>
      </div>
    </div>
  );
}
