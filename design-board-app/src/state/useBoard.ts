import { create } from "zustand";
import type { AgentId } from "../domain/agentExport";
import { blankCandidate, editCandidate, mergeCandidates, removeCandidate, type PasteMode } from "../domain/candidates";
import { fromFiles, PATHS, toFiles } from "../domain/folderFormat";
import { parseAnswer } from "../domain/parseAnswer";
import { createProject, lockPiece, nextPieceId, pieceState, updatePiece } from "../domain/project";
import { applySpineToProject } from "../domain/spineEdit";
import type { BoardItem, BoardKind, Candidate, PieceDef, Project } from "../domain/types";
import { getStorage } from "../storage/storage";
import { allTemplates } from "../storage/templateStore";

export type View = "spine" | "canvas" | "piece" | "export" | "editor";

interface BoardState {
  project: Project | null;
  location: string | null;
  activeId: string | null;
  view: View;
  /** Agent preselected when the export flow opens from a piece's Agents buttons. */
  exportAgent: AgentId;
  /** Spine editor target: the open project's spine, or the studio's templates. */
  editorMode: "project" | "templates";
  error: string | null;
  notice: string | null;

  newProject(name: string, templateId: string): Promise<void>;
  openProject(): Promise<void>;
  closeProject(): void;
  setView(view: View): void;
  openExport(agent?: AgentId): void;
  openEditor(mode: "project" | "templates"): void;
  select(id: string): void;

  pasteAnswer(text: string, mode: PasteMode): boolean;
  importCandidates(pieceId: string, candidates: Candidate[]): void;
  addCandidate(): void;
  editCandidate(index: number, patch: Partial<Omit<Candidate, "label">>): void;
  removeCandidate(index: number): void;
  pick(index: number): void;
  toggleCheck(questionId: string): void;
  lock(): Promise<void>;

  addItem(kind: BoardKind, x: number, y: number, init?: Partial<BoardItem>): string;
  updateItem(id: string, patch: Partial<BoardItem>): void;
  removeItem(id: string): void;
  pinCandidate(index: number): void;

  applySpine(spine: PieceDef[]): boolean;

  setNotice(text: string | null): void;
  setError(text: string | null): void;
  clearError(): void;
}

const storage = getStorage();

function newId(): string {
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const useBoard = create<BoardState>((set, get) => {
  /**
   * Applies a change and writes the project folder. The folder is the source of truth.
   * Piece files are named by position, so a spine edit can leave old names behind: remove them.
   */
  const commit = async (project: Project, extra: Partial<BoardState> = {}) => {
    const before = get().project;
    set({ project, ...extra });
    const { location } = get();
    if (!location) return;
    try {
      const files = toFiles(project);
      await storage.write(location, files);
      if (before) {
        const stale = Object.keys(toFiles(before)).filter((p) => p.startsWith(`${PATHS.piecesDir}/`) && !(p in files));
        if (stale.length) await storage.remove(location, stale);
      }
    } catch (e) {
      set({ error: `Could not save: ${(e as Error).message}` });
    }
  };

  const active = () => {
    const { project, activeId } = get();
    if (!project || !activeId) throw new Error("No piece selected.");
    return { project, id: activeId, state: pieceState(project, activeId) };
  };

  const fail = (e: unknown) => set({ error: (e as Error).message });

  return {
    project: null,
    location: null,
    activeId: null,
    view: "piece",
    exportAgent: "claude",
    editorMode: "templates",
    error: null,
    notice: null,

    async newProject(name, templateId) {
      try {
        const location = await storage.pickNewLocation(name);
        if (!location) return;
        const project = createProject(name.trim() || "Untitled game", templateId, new Date(), allTemplates());
        set({ location, activeId: nextPieceId(project), view: "piece", error: null, notice: null });
        await commit(project);
      } catch (e) {
        fail(e);
      }
    },

    async openProject() {
      try {
        const location = await storage.pickExisting();
        if (!location) return;
        const project = fromFiles(await storage.read(location));
        set({ project, location, activeId: nextPieceId(project) ?? project.spine[0]?.id ?? null, view: "piece", error: null, notice: null });
      } catch (e) {
        fail(e);
      }
    },

    closeProject() {
      set({ project: null, location: null, activeId: null, notice: null, view: "piece" });
    },

    setView(view) {
      set({ view, notice: null });
    },

    openExport(agent) {
      set({ view: "export", exportAgent: agent ?? get().exportAgent, notice: null });
    },

    openEditor(mode) {
      set({ view: "editor", editorMode: mode, notice: null });
    },

    select(id) {
      set({ activeId: id, notice: null, view: get().view === "spine" || get().view === "editor" || get().view === "export" ? "piece" : get().view });
    },

    pasteAnswer(text, mode) {
      const { project, id, state } = active();
      const { candidates } = parseAnswer(text);
      if (!candidates.length) {
        set({ notice: 'No candidates found. The answer needs headings like "## Candidate A — Title".' });
        return false;
      }
      void commit(updatePiece(project, id, mergeCandidates(state, candidates, mode)), {
        notice: mode === "add" ? `${candidates.length} candidates added.` : `${candidates.length} candidates ready. Pick one, edit it if you like, then answer the fit check.`,
      });
      return true;
    },

    importCandidates(pieceId, candidates) {
      const { project } = get();
      if (!project) return;
      const merged = mergeCandidates(pieceState(project, pieceId), candidates, "replace");
      const name = project.spine.find((p) => p.id === pieceId)?.name;
      void commit(updatePiece(project, pieceId, merged), { activeId: pieceId, view: "piece", notice: `${candidates.length} candidates imported into ${name}. Pick one there to lock it.` });
    },

    addCandidate() {
      const { project, id, state } = active();
      void commit(updatePiece(project, id, mergeCandidates(state, [blankCandidate()], "add")));
    },

    editCandidate(index, patch) {
      const { project, id, state } = active();
      void commit(updatePiece(project, id, editCandidate(state, index, patch)));
    },

    removeCandidate(index) {
      const { project, id, state } = active();
      void commit(updatePiece(project, id, removeCandidate(state, index)));
    },

    pick(index) {
      const { project, id } = active();
      void commit(updatePiece(project, id, { pickedIndex: index }));
    },

    toggleCheck(questionId) {
      const { project, id, state } = active();
      void commit(updatePiece(project, id, { checks: { ...state.checks, [questionId]: !state.checks[questionId] } }));
    },

    async lock() {
      try {
        const { project, id } = active();
        const next = lockPiece(project, id);
        const name = project.spine.find((p) => p.id === id)?.name;
        await commit(next, { activeId: nextPieceId(next) ?? id, notice: `${name} locked and added to the Game Bible.` });
      } catch (e) {
        fail(e);
      }
    },

    addItem(kind, x, y, init = {}) {
      const { project } = get();
      if (!project) return "";
      const item: BoardItem = { id: newId(), kind, x, y, w: kind === "reference" ? 260 : 220, text: "", pieceId: null, ...init };
      void commit({ ...project, board: [...project.board, item] });
      return item.id;
    },

    updateItem(id, patch) {
      const { project } = get();
      if (!project) return;
      void commit({ ...project, board: project.board.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
    },

    removeItem(id) {
      const { project } = get();
      if (!project) return;
      void commit({ ...project, board: project.board.filter((b) => b.id !== id) });
    },

    pinCandidate(index) {
      const { project, id, state } = active();
      const c = state.candidates[index];
      if (!c) return;
      const def = project.spine.find((p) => p.id === id)!;
      const siblings = project.board.filter((b) => b.pieceId === id).length;
      const item: BoardItem = {
        id: newId(),
        kind: "candidate",
        x: 290 + (siblings % 3) * 240,
        y: 40 + project.spine.indexOf(def) * 38 + Math.floor(siblings / 3) * 130,
        w: 220,
        title: `${def.name.toUpperCase()} · CANDIDATE ${c.label}`,
        text: c.body ? `${c.title}. ${c.body}` : c.title,
        pieceId: id,
      };
      void commit({ ...project, board: [...project.board, item] }, { notice: `Candidate ${c.label} pinned to the canvas next to ${def.name}.` });
    },

    applySpine(spine) {
      const { project, activeId } = get();
      if (!project) return false;
      try {
        const next = applySpineToProject(project, spine);
        const stillThere = next.spine.some((p) => p.id === activeId);
        void commit(next, { activeId: stillThere ? activeId : nextPieceId(next), view: "spine", notice: "Spine updated. The piece files were renamed to match the new order." });
        return true;
      } catch (e) {
        fail(e);
        return false;
      }
    },

    setNotice(text) {
      set({ notice: text });
    },

    setError(text) {
      set({ error: text });
    },

    clearError() {
      set({ error: null });
    },
  };
});

export const storageKind = storage.kind;
export const projectStorage = storage;
