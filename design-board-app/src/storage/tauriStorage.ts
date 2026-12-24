import { join } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";
import { exists, mkdir, readDir, readTextFile, remove, writeTextFile } from "@tauri-apps/plugin-fs";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import type { FileMap } from "../domain/folderFormat";
import type { ProjectStorage } from "./storage";

const TEXT_FILE = /\.(md|json|txt|ya?ml)$/i;
/** Folders the app never reads into memory: copied skills, agent scratch, version control. */
const SKIP_DIRS = new Set([".git", ".agents", ".claude", "node_modules"]);

async function readTree(root: string, rel: string, out: FileMap): Promise<void> {
  const dir = rel ? await join(root, rel) : root;
  for (const entry of await readDir(dir)) {
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory) {
      if (!SKIP_DIRS.has(entry.name)) await readTree(root, childRel, out);
    } else if (entry.isFile && TEXT_FILE.test(entry.name)) {
      out[childRel] = await readTextFile(await join(root, ...childRel.split("/")));
    }
  }
}

/** Desktop storage: real folders on disk. Folders picked in the dialog are added to the fs scope by Tauri. */
export const tauriStorage: ProjectStorage = {
  kind: "folder",
  async pickNewLocation(suggestedName) {
    const parent = await open({ directory: true, title: "Choose where to create the project folder" });
    if (typeof parent !== "string") return null;
    const slug = suggestedName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "game";
    const location = await join(parent, slug);
    if (await exists(location)) throw new Error(`A folder named "${slug}" already exists there.`);
    await mkdir(location, { recursive: true });
    return location;
  },
  async pickExisting() {
    const picked = await open({ directory: true, title: "Open a project folder" });
    return typeof picked === "string" ? picked : null;
  },
  async read(location) {
    const files: FileMap = {};
    await readTree(location, "", files);
    return files;
  },
  async write(location, files) {
    for (const [rel, text] of Object.entries(files)) {
      const parts = rel.split("/");
      if (parts.length > 1) await mkdir(await join(location, ...parts.slice(0, -1)), { recursive: true });
      await writeTextFile(await join(location, ...parts), text);
    }
  },
  async remove(location, paths) {
    for (const rel of paths) {
      const full = await join(location, ...rel.split("/"));
      if (await exists(full)) await remove(full);
    }
  },
  async reveal(location) {
    await revealItemInDir(location);
  },
};
