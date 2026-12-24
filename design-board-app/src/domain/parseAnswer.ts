import { parse as parseYaml } from "yaml";
import type { Candidate } from "./types";

export interface ParsedAnswer {
  frontMatter: Record<string, unknown>;
  candidates: Candidate[];
}

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
// "## Candidate A — Title", "### Candidate B: Title", "**Candidate C - Title**", "Candidate A. Title"
const HEADING = /^\s*(?:#{1,6}\s*)?(?:\*\*)?\s*Candidate\s+([A-Z])\b\s*(?:[—–:.\-]\s*)?(.*?)(?:\*\*)?\s*$/i;
const FIELD = /^\s*(?:[-*]\s*)?(?:\*\*)?(Fits|Risk)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i;

/**
 * Splits an AI answer into candidates. Accepts what chat AIs actually produce:
 * markdown or bold headings, any dash after the letter, optional front matter (agent answers).
 */
export function parseAnswer(text: string): ParsedAnswer {
  let body = text.replace(/^\uFEFF/, "");
  let frontMatter: Record<string, unknown> = {};
  const fm = FRONT_MATTER.exec(body);
  if (fm) {
    try {
      const parsed = parseYaml(fm[1]);
      if (parsed && typeof parsed === "object") frontMatter = parsed as Record<string, unknown>;
    } catch {
      // Bad front matter is ignored; the candidates are what matter.
    }
    body = body.slice(fm[0].length);
  }

  const candidates: Candidate[] = [];
  let current: { c: Candidate; lines: string[] } | null = null;
  const flush = () => {
    if (!current) return;
    current.c.body = current.lines.join(" ").replace(/\s+/g, " ").trim();
    candidates.push(current.c);
  };

  for (const line of body.split(/\r?\n/)) {
    const h = HEADING.exec(line);
    if (h) {
      flush();
      current = { c: { label: h[1].toUpperCase(), title: h[2].trim() || `Candidate ${h[1].toUpperCase()}`, body: "" }, lines: [] };
      continue;
    }
    if (!current) continue;
    const f = FIELD.exec(line);
    if (f) {
      const key = f[1].toLowerCase() as "fits" | "risk";
      current.c[key] = f[2].trim();
      continue;
    }
    if (line.trim()) current.lines.push(line.trim());
  }
  flush();
  return { frontMatter, candidates };
}
