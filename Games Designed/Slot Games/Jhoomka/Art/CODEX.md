# Jhoomka art production: instructions for Codex

You are making the 104 pictures for the Jhoomka slot game, one at a time. A tool gives you each job, checks your picture and puts accepted pictures into the game. The rules come from `JHOOMKA_Sprites_Animation_Production_Bible_v1.0.docx`.

## The loop
Run every command from `Games Designed/Slot Games/Jhoomka/Prototype`.

1. Run `npm run art:next`. It prints one job: reference pictures, a prompt and a check command.
2. Open every listed reference with `view_image`, in the order given. Do this for every job, even if you saw them before.
3. Call the built-in `image_gen` **once**, with the printed prompt word for word. Ask for a square picture with a transparent background.
4. Find the new picture in `$CODEX_HOME/generated_images/`, and run the printed `art:check` command with its full path.
5. If it says ACCEPTED, open the preview and, for a sheet, your original picture. Compare them with the first reference. If the face, hair, costume, forehead mark or jewellery is wrong, or a frame is broken, run `npm run art:redo -- <JOB-ID> "what is wrong"`.
6. Go back to step 1. Carry on without asking, until the tool prints STOP or ALL JOBS.

## Rules
- One job at a time, in the order given. Never skip ahead or make several at once.
- Do not redo the same job for looks more than twice. Accept the best one and list it for the user.
- When the tool prints **STOP**, stop. Show the user `Art/review.html` and wait. Only the user can approve. Never run `art:approve` unless the user has just told you to.
- Never edit, paint over, rearrange or build pictures with code. Every picture must come from `image_gen`.
- Do not use the paid API or CLI fallback. If `image_gen` stops working or you reach a limit, stop and tell the user. Progress is saved, so a new session can carry on from step 1.
- Do not change the checker, the job list, the game code or the original files.
- The forehead marks are part of the approved designs. Keep them exactly as they are and never exaggerate or animate them.

## Commands
| Command | What it does |
|---|---|
| `npm run art:status` | Shows how much is done |
| `npm run art:next` | Prints the next job |
| `npm run art:check -- ID "file"` | Checks a picture and adds it to the game |
| `npm run art:redo -- ID "note"` | Sends a job back with a note |
| `npm run art:approve -- 1` (or `2`) | Records the user's approval of a stage |
