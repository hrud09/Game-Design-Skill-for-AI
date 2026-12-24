import { isTauri } from "@tauri-apps/api/core";
import type { FileMap } from "../domain/folderFormat";
import { browserStorage } from "./browserStorage";
import { tauriStorage } from "./tauriStorage";

/**
 * Where a project folder lives. The desktop app writes real folders; the browser build
 * (plain `npm run dev`) keeps them in localStorage so the UI can be developed without Rust.
 */
export interface ProjectStorage {
  kind: "folder" | "browser";
  /** Asks the user where to put a new project. Returns a location, or null if cancelled. */
  pickNewLocation(suggestedName: string): Promise<string | null>;
  /** Asks the user for an existing project. Returns a location, or null if cancelled. */
  pickExisting(): Promise<string | null>;
  /** Reads every text file of the project, keyed by relative path. */
  read(location: string): Promise<FileMap>;
  /** Writes the given files (relative paths), creating folders as needed. Other files are left alone. */
  write(location: string, files: FileMap): Promise<void>;
  /** Deletes the given files (relative paths). Missing files are ignored. */
  remove(location: string, paths: string[]): Promise<void>;
  /** Shows the folder in Finder / Explorer. Not available in the browser preview. */
  reveal?(location: string): Promise<void>;
}

export function getStorage(): ProjectStorage {
  return isTauri() ? tauriStorage : browserStorage;
}
