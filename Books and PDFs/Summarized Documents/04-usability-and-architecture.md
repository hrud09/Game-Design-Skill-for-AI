# Usability & Architecture

Reference frameworks distilled from:
- *The Design of Everyday Things* (Don Norman)
- *Game Programming Patterns* (Robert Nystrom)

---

## 1. Player-Centered UI/UX (*The Design of Everyday Things*)
- **Affordances:** What actions are *possible* with an object/UI element (e.g., a button affords pressing).
- **Signifiers:** Visual, audio, or haptic *cues* that communicate *where* and *how* to act (e.g., a glowing border, hover state, or icon).
- **Mapping:** Natural spatial/logical alignment between controls and effects (e.g., pressing right moves right).
- **Feedback:** Immediate, informative confirmation that an action registered and what its result was.
- **Conceptual Models:** The player's mental model of how the game works. If the UI/mechanics contradict their mental model, confusion and frustration follow.
- **Constraints:** Physical, semantic, cultural, and logical limits that prevent invalid actions and guide the player naturally.

---

## 2. Clean Game Architecture (*Game Programming Patterns*)
When translating game design into code, use these core patterns to keep systems decoupled and maintainable:
- **Game Loop:** Decouple simulation/update ticks (fixed timestep) from rendering (variable timestep).
- **State Pattern:** Model player/enemy/UI states (Idle, Running, Attacking, Stunned) cleanly without tangled `if/else` chains.
- **Observer / Event Bus:** Decouple achievements, audio, UI, and analytics from core gameplay logic.
- **Component Pattern:** Compose entities from reusable capabilities (Health, Physics, AI, Render) rather than deep inheritance trees.
- **Command Pattern:** Encapsulate player actions as objects—enables undo/redo, input remapping, replays, and AI/player parity.
- **Object Pool:** Reuse frequently spawned/destroyed objects (bullets, particles, enemies) to avoid garbage collection spikes.
