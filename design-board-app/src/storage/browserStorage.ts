import type { FileMap } from "../domain/folderFormat";
import type { ProjectStorage } from "./storage";

const KEY = "design-board:projects";

function all(): Record<string, FileMap> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Development fallback: each "folder" is a file map in localStorage, keyed by project name. */
export const browserStorage: ProjectStorage = {
  kind: "browser",
  async pickNewLocation(suggestedName) {
    return suggestedName.trim() || null;
  },
  async pickExisting() {
    const names = Object.keys(all());
    if (!names.length) return null;
    return window.prompt(`Open which project?\n${names.join("\n")}`, names[0]);
  },
  async read(location) {
    const files = all()[location];
    if (!files) throw new Error(`No project named "${location}" in this browser.`);
    return files;
  },
  async write(location, files) {
    const store = all();
    store[location] = { ...(store[location] ?? {}), ...files };
    localStorage.setItem(KEY, JSON.stringify(store));
  },
  async remove(location, paths) {
    const store = all();
    const files = { ...(store[location] ?? {}) };
    for (const p of paths) delete files[p];
    store[location] = files;
    localStorage.setItem(KEY, JSON.stringify(store));
  },
};
