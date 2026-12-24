import { TEMPLATES, type SpineTemplate } from "../domain/templates";

const KEY = "design-board:house-templates";

/** House templates are studio settings, not project files, so they live in the app's own storage. */
export function loadHouseTemplates(): SpineTemplate[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((t) => t && t.id && Array.isArray(t.spine)) : [];
  } catch {
    return [];
  }
}

export function saveHouseTemplates(list: SpineTemplate[]): void {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function allTemplates(): SpineTemplate[] {
  return [...TEMPLATES, ...loadHouseTemplates()];
}
