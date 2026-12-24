import type { PieceDef } from "./types";

type LibEntry = Omit<PieceDef, "id" | "answersTo"> & { answersTo: string[] };

/** The piece library. Templates pick and order from it; studios can add their own. */
export const PIECE_LIBRARY: Record<string, LibEntry> = {
  seed: { name: "Seed", framework: "Concepting", skill: "design-game", learn: "One sentence that names the fantasy and the twist.", task: "Write 3 one-sentence game seeds.", fit: "Can you say it in one breath?", answersTo: [] },
  exp: { name: "Essential Experience", framework: "Schell: Lens of Essential Experience", skill: "design-game", learn: "The one feeling the player must have. Every later piece is judged against it.", task: "Propose 3 essential experiences.", fit: "Is it a feeling, not a feature?", answersTo: ["seed"] },
  players: { name: "Target Players", framework: "Player types, market fit", skill: "analyze-game", learn: "Who plays, where they already gather, and what they watch.", task: "Describe 3 target player groups.", fit: "Can you find 1,000 of them online today?", answersTo: ["seed", "exp"] },
  verb: { name: "Core Verb", framework: "3 Cs: Character, Controls, Camera", skill: "game-feel", learn: "The single action the player repeats most.", task: "Propose 3 core verbs.", fit: "Does it work with one thumb?", answersTo: ["exp", "players"] },
  loop: { name: "Core Loop", framework: "Adams & Dormans: feedback loops", skill: "design-economy", learn: "The action you repeat every 30 to 90 seconds, plus the reward that feeds the next round.", task: "Propose 3 core loops of 30 to 90 seconds. For each: the steps, the reward, and how the reward feeds the next round.", fit: "Does the reward feed straight into the next round?", answersTo: ["exp", "players", "verb"] },
  feel: { name: "Game Feel", framework: "Swink: Game Feel", skill: "game-feel", learn: "How the core verb responds: timing, juice, feedback.", task: "Propose 3 juice and response plans for the core verb.", fit: "Does the input feel good with no goal at all?", answersTo: ["exp", "verb"] },
  fail: { name: "Fail State", framework: "Juul: The Art of Failure", skill: "game-feel", learn: "How losing feels. Fast, funny failure makes players retry.", task: "Propose 3 fail states.", fit: "Is the retry under 3 seconds?", answersTo: ["exp", "verb", "loop"] },
  econ: { name: "Economy", framework: "Sources, drains, converters, traders", skill: "design-economy", learn: "Resources, where they come from, and where they go.", task: "Design 3 economy sketches.", fit: "Is every source matched by a drain?", answersTo: ["loop"] },
  meta: { name: "Meta Loop", framework: "Progression, long-term goals", skill: "design-economy", learn: "What players chase across days and weeks.", task: "Propose 3 meta loops.", fit: "Does it give a reason to return tomorrow?", answersTo: ["loop", "econ"] },
  social: { name: "Social Hook", framework: "Bartle, community design", skill: "design-game", learn: "Why players bring friends, and why viewers want to watch.", task: "Propose 3 social hooks.", fit: "Would a streamer play this live?", answersTo: ["players", "loop"] },
  spect: { name: "Spectator Hook", framework: "Watchability, readable tension", skill: "game-feel", learn: "What makes the game fun to watch, not just to play.", task: "Propose 3 ways the game is fun to watch.", fit: "Can a viewer predict the next 5 seconds?", answersTo: ["exp", "players"] },
  chat: { name: "Chat Interaction", framework: "Audience participation", skill: "design-game", learn: "How a live audience changes the game.", task: "Propose 3 ways chat changes a live game.", fit: "Does chat help and hurt in equal measure?", answersTo: ["spect", "loop"] },
  rand: { name: "Randomness", framework: "Costikyan: Uncertainty in Games", skill: "design-economy", learn: "Input vs output randomness, and where tension comes from.", task: "Propose 3 randomness models: input vs output.", fit: "Does a bad draw still leave a choice?", answersTo: ["loop"] },
  syn: { name: "Synergies", framework: "Combos, multiplicative scoring", skill: "design-economy", learn: "How pieces combine into builds players discover.", task: "Propose 3 synergy systems.", fit: "Can a player discover a broken combo by themselves?", answersTo: ["rand", "loop"] },
  run: { name: "Run Structure", framework: "Roguelike pacing", skill: "level-design", learn: "The shape of one run, from start to win or loss.", task: "Propose 3 run structures.", fit: "Is a full run under 30 minutes?", answersTo: ["loop", "syn"] },
  curve: { name: "Difficulty Curve", framework: "Flow channel", skill: "level-design", learn: "How challenge rises against skill.", task: "Propose 3 difficulty curves.", fit: "Does the first death come within 10 seconds?", answersTo: ["fail", "feel"] },
  share: { name: "Shareability", framework: "Berger: Contagious", skill: "design-game", learn: "Why players share a score, a clip or a fail.", task: "Propose 3 reasons players share a score or clip.", fit: "Is there a moment worth clipping?", answersTo: ["exp", "fail"] },
  art: { name: "Art Direction", framework: "Readability, silhouette", skill: "concept-art", learn: "A look that reads in a 5-second clip with no sound.", task: "Propose 3 art directions.", fit: "Is it readable as a thumbnail?", answersTo: ["exp", "players"] },
  money: { name: "Monetization", framework: "Free-to-play design", skill: "design-economy", learn: "How the game earns without breaking the essential experience.", task: "Propose 3 monetization models.", fit: "Would a paying player still feel the game is fair?", answersTo: ["exp", "econ"] },
  pitch: { name: "Pitch / GDD", framework: "One-page pitch", skill: "design-game", learn: "Everything locked, written up for the studio.", task: "Write a one-page pitch from the Game Bible.", fit: "Could a new hire build from it?", answersTo: [] },
};

export interface SpineTemplate {
  id: string;
  name: string;
  description: string;
  pieceIds: string[];
  /** A house template carries its own piece definitions (custom pieces, edited prompts). */
  spine?: PieceDef[];
  house?: boolean;
}

export const TEMPLATES: SpineTemplate[] = [
  { id: "base", name: "Long-term strategy", description: "Base builder", pieceIds: ["seed", "exp", "players", "verb", "loop", "econ", "meta", "social", "fail", "art", "money", "pitch"] },
  { id: "tap", name: "One-tap casual", description: "Hyper-casual", pieceIds: ["seed", "exp", "verb", "feel", "fail", "loop", "curve", "share", "art", "pitch"] },
  { id: "deck", name: "Roguelike deckbuilder", description: "Runs and combos", pieceIds: ["seed", "exp", "verb", "loop", "rand", "syn", "run", "meta", "art", "pitch"] },
  { id: "stream", name: "Streamer party / rage", description: "Made to be watched", pieceIds: ["seed", "exp", "players", "spect", "verb", "fail", "chat", "art", "pitch"] },
];

/**
 * Builds a spine from a template. A piece keeps only the links to pieces that come
 * before it; Pitch answers to everything before it.
 */
export function buildSpine(template: SpineTemplate): PieceDef[] {
  if (template.spine) return template.spine.map((p) => ({ ...p, answersTo: [...p.answersTo] }));
  const seen: string[] = [];
  return template.pieceIds.map((id) => {
    const entry = PIECE_LIBRARY[id];
    if (!entry) throw new Error(`Unknown piece "${id}" in template "${template.id}"`);
    const answersTo = id === "pitch" ? [...seen] : entry.answersTo.filter((d) => seen.includes(d));
    seen.push(id);
    return { id, ...entry, answersTo };
  });
}
