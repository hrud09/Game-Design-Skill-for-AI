import { AgentExport } from "./ui/AgentExport";
import { BiblePanel } from "./ui/BiblePanel";
import { CanvasView } from "./ui/CanvasView";
import { PieceView } from "./ui/PieceView";
import { SpineEditor } from "./ui/SpineEditor";
import { SpineRail } from "./ui/SpineRail";
import { SpineView } from "./ui/SpineView";
import { StartScreen } from "./ui/StartScreen";
import { storageKind, useBoard, type View } from "./state/useBoard";

const TABS: { view: View; label: string }[] = [
  { view: "spine", label: "Spine" },
  { view: "canvas", label: "Canvas" },
  { view: "piece", label: "Piece" },
];

export default function App() {
  const { project, location, view, error, clearError, closeProject, setView, openEditor } = useBoard();

  let main;
  if (!project) main = view === "editor" ? <SpineEditor key="templates" /> : <StartScreen />;
  else if (view === "editor") main = <SpineEditor key="editor" />;
  else
    main = (
      <div className="workspace">
        {view !== "canvas" && <SpineRail />}
        <main className="main">
          {view === "spine" && <SpineView />}
          {view === "canvas" && <CanvasView />}
          {view === "piece" && <PieceView />}
          {view === "export" && <AgentExport />}
        </main>
        {view === "piece" && <BiblePanel />}
      </div>
    );

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="logo" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f1115" strokeWidth="2.2" strokeLinecap="round">
              <path d="M4 7h6V4h4v3h6v6h-3v4h3v3H4v-6h3v-4H4z" />
            </svg>
          </div>
          <div>
            <div className="brand-name">Studio Design Board</div>
            <div className="muted small">{project ? `${project.name} · ${location}` : storageKind === "browser" ? "Browser preview: projects are kept in this browser" : "Desktop"}</div>
          </div>
        </div>
        {project && (
          <nav aria-label="Views" className="tabs">
            {TABS.map((t) => (
              <button key={t.view} className={view === t.view ? "on" : ""} aria-current={view === t.view ? "page" : undefined} onClick={() => setView(t.view)}>
                {t.label}
              </button>
            ))}
          </nav>
        )}
        <div className="row">
          <span className="muted small">AI mode</span>
          <div className="seg compact">
            <button className="on" aria-pressed="true">
              Copy &amp; paste
            </button>
            <button disabled title="Coming in v2">
              API keys · v2
            </button>
          </div>
          {project && (
            <>
              <button className="btn ghost small" onClick={() => openEditor("templates")}>
                Templates
              </button>
              <button className="btn ghost small" onClick={closeProject}>
                Close project
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="error" role="alert">
          <span>{error}</span>
          <button className="btn ghost small" onClick={clearError}>
            Dismiss
          </button>
        </div>
      )}

      {main}
    </div>
  );
}
