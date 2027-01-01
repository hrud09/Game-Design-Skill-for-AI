// Every picture Jhoomka needs, in production order. Beats follow the Sprites + Animation Production Bible v1.0.
export interface Job { id: string; file: string; sym: string; state: string; kind: 'static' | 'sheet'; phase: 1 | 2 | 3; loop: boolean; ms: number; calm: boolean; blank: number[]; refs: string[]; prompt: string }

const BOARD = 'Art/Bombay_Pop_B.png';
interface Person { look: string; manner: string; party: string; jackpot: string; signature: string; angry: string }
const PEOPLE: Record<string, Person> = {
  FAT: { look: 'older Indian father as enlarged at upper right, bald with swept silver side hair, thick black moustache, raised eyebrow and amused half-smile, looking screen right', manner: 'a strict father whose dignity keeps cracking', party: 'his sternness explodes into a roaring open-mouthed laugh, brows bouncing, moustache flying up', jackpot: 'he freezes in disbelief, then throws his head back shouting with joy, eyes squeezed shut, and ends with a proud chin-up nod and a tear of joy in one eye', signature: 'he slowly twitches one tip of his moustache, then raises a single eyebrow', angry: 'cheeks puff up like a kettle and his moustache bristles, then he huffs it all out' },
  HER: { look: 'adult Indian heroine as enlarged at top right, high wavy black ponytail, single round red bindi, gold bell earrings, joyful toothy smile and playful glance screen left', manner: 'a confident film heroine who knows she is the star', party: 'she bursts into a dazzling open laugh, eyes crinkling, ponytail and earrings whipping around', jackpot: 'she gasps in shock, then laughs with her head tipped back, hair fanning out, and ends in a film-poster pose with chin high and a radiant smile', signature: 'she flicks her head so one jhumka earring swings wide, tilts her chin, and winks', angry: 'lips purse and one brow shoots up in theatrical outrage, then she rolls her eyes and blows a strand of hair away' },
  FLO: { look: 'rugged Indian man, tousled brown hair, three white horizontal forehead lines and red dot exactly as second reference, curled moustache, cocky grin', manner: 'a smouldering action hero who is secretly silly', party: 'he lets out a huge belly laugh, chin lifting, hair bouncing', jackpot: 'his hair rises in wild disbelief, then roars with delight, and ends with a smouldering grin', signature: 'he arches one eyebrow, tilts his chin and lets the curl of his moustache spring', angry: 'his jaw clenches and his moustache twitches from side to side, then he snorts and smirks' },
  CUR: { look: 'young adult Indian man, huge blue-black curls, sleepy half-closed eyes, thin moustache and lazy smile', manner: 'a lazy, lovable charmer', party: 'his sleepy eyes pop wide open and he laughs with his head tilted back, curls bouncing in every direction', jackpot: 'his jaw drops and his curls spring straight up, then he shakes his whole head in joyful disbelief, and ends wearing a blissful grin', signature: 'he tosses his curls, they spring back up one by one, and he gives a lazy half-smile', angry: 'his lower lip sticks out and his curls droop, then he blows one curl off his forehead' },
  MOT: { look: 'elegant mature Indian woman with low side bun, red forehead dot, pearl drop earrings, knowing smile', manner: 'a graceful woman who hears all the gossip', party: 'her composure breaks into delighted laughter, pearl earrings bouncing', jackpot: 'she gasps, her bun loosens, she laughs to the sky, then turns her head and ends with a regal smile', signature: 'she tilts her head towards one pearl earring, then raises one brow with a knowing sideways smile', angry: 'she narrows her eyes and tuts with one sharp head shake, then turns her nose up' },
};
const THINGS: Record<string, { look: string; win?: string[] }> = {
  CAR: { look: 'blue vintage sedan as enlarged on board, chrome grille and bumper, front three-quarter view', win: ['parked, then the body squats down on its springs as the engine starts', 'the whole car shudders with revving, front lifting, headlights switching on', 'it bounces high on its suspension, wheels stretched below, body tilted, headlights bright and winking left then right', 'it lands, squashes, rocks once and returns exactly to frame 1, headlights off'] },
  PHO: { look: 'cherry red rotary telephone with cream and gold dial, red coiled cord and handset on top', win: ['at rest, then the base squashes down', 'it rings: handset rattles up off the cradle, tilting left then right, cord wobbling', 'the handset leaps highest, cord stretched, dial spinning, base hopping', 'the handset drops back, bounces once, and everything returns exactly to frame 1'] },
  CAS: { look: 'slightly tilted audio cassette, cool silver grey shell, broad hot pink top stripe and yellow lower stripe, black horizontal tape window containing two black spools with cool grey rims, narrow red slot across bottom, no writing', win: ['at rest, then it tilts back as the spools start to turn', 'spools clearly rotate, cassette rocks left in rhythm, squashing slightly', 'spools spin faster, cassette rocks right and hops, a loop of brown tape springs out of the bottom edge', 'the tape winds back in, the rocking settles and it returns exactly to frame 1'] },
  ROS: { look: 'open raspberry red rose, layered sculpted petals and two green leaves', win: ['at rest, then petals tighten inward', 'petals begin to open outward layer by layer, leaves lifting', 'fully blooming, extra wide and lush, swaying left then right, leaves spread like arms', 'petals fold softly back and it returns exactly to frame 1'] },
  A: { look: 'one uppercase letter A, vivid raspberry cherry red with broad bright pink-red upper half (#ff0054), crimson red lower half (#ef002d), flared wide flat feet in the inflated rounded slab serif font on the board, solid single colour throughout, no gold trim', win: ['at rest, then squashes down', 'springs up tall and thin, a shine starts at the left edge', 'leans left then right like a dancer as the shine crosses the face', 'lands, squashes, returns exactly to frame 1'] },
  K: { look: 'one uppercase letter sunshine yellow K in the inflated rounded slab serif font on the board, solid single colour throughout, no gold trim', win: ['at rest, then leans back', 'kicks its lower leg outward and swings forward', 'hops with both arms of the K stretched wide, a shine crossing the face', 'lands, squashes, returns exactly to frame 1'] },
  Q: { look: 'one uppercase letter turquoise aqua Q in the inflated rounded slab serif font on the board, solid single colour throughout, no gold trim', win: ['at rest, then squashes wide', 'stretches tall, its tail curling up', 'sways left and right with the tail wagging, a shine circling the ring', 'settles, returns exactly to frame 1'] },
  J: { look: 'one uppercase letter sky blue J in the inflated rounded slab serif font on the board, solid single colour throughout, no gold trim', win: ['at rest, then the hook coils tighter', 'springs upward, uncoiling', 'swings like a hanging hook left then right, a shine running down the face', 'settles, returns exactly to frame 1'] },
  SCAT: { look: 'one upright polished yellow gold jhumka earring with flower stud, sculpted bell dome and round gold bead fringe' },
  WILD: { look: 'slightly tilted cream envelope sealed with a large glossy red heart, small candy pink hearts on the envelope, thick hot pink enamel sides and pink bevels around the pale warm buttercream panels, echo the vivid pink in the second reference within the object' },
};

interface Move { code: string; name: string; loop: boolean; ms: number; calm: boolean; blank?: number[]; rows: (p: Person) => string[] }
const MOVES: Move[] = [
  { code: 'A01', name: 'IDLE', loop: true, ms: 2400, calm: true, rows: () => ['frame 1 neutral signature expression; frames 2-4 head begins to rise with an inhale', 'head rises clearly, hair follows a little later; frames 7-8 top of the breath', 'breathing out, head sinking, hair and jewellery settling a beat late', 'easing back so frame 16 flows straight into frame 1'] },
  { code: 'A02', name: 'BLINK', loop: false, ms: 420, calm: true, rows: () => ['neutral, eyes open', 'frame 5 lids a quarter down, frame 6 half down, frame 7 nearly shut, frame 8 fully closed', 'frame 9 fully closed, then lids opening step by step', 'eyes open, exactly neutral. Only the eyelids move in this whole sheet'] },
  { code: 'A03', name: 'LOOK', loop: false, ms: 1300, calm: true, rows: () => ['eyes at master gaze, then pupils start sliding to the viewer’s right', 'pupils reach far right, brows lift slightly, a tiny head turn', 'hold the look, then pupils return', 'back at the master gaze'] },
  { code: 'A04', name: 'HAPPY', loop: false, ms: 650, calm: true, rows: () => ['neutral, a tiny dip of anticipation', 'smile begins, brows and cheeks lift, head bounces up', 'biggest warm smile, head tilted, light bounce. Pleased, not ecstatic', 'settling back to neutral'] },
  { code: 'A05', name: 'EXCITED', loop: false, ms: 700, calm: false, rows: () => ['quick squashed dip, then eyes widen', 'mouth opens into an excited smile, head pops upward, stretched', 'hold one clear peak pose, hair and jewellery still swinging', 'overshoot, then settle to neutral'] },
  { code: 'A06', name: 'CELEBRATE', loop: false, ms: 1300, calm: false, rows: p => ['deep squash with eyes squeezed shut, then an explosive launch', `peak: ${p.party}`, 'exaggerated follow-through, hair and accessories trailing behind the movement', 'landing with a strong squash, then a stable, grinning end pose'] },
  { code: 'A07', name: 'SHOCK', loop: false, ms: 900, calm: false, rows: () => ['neutral, listening; then eyes begin to widen', 'brows shoot up, mouth drops open, head recoils back', 'full comic shock held, hair lifted, readable at thumbnail size', 'shaking it off and settling to neutral'] },
  { code: 'A08', name: 'LAUGH', loop: true, ms: 1100, calm: false, rows: () => ['a smile builds and the mouth opens', 'big laugh, head tipping back, cheeks bouncing, eyes squeezed', 'second, smaller laugh pulse leaning forward', 'mouth closing, flowing back to frame 1'] },
  { code: 'A09', name: 'ANGRY', loop: false, ms: 1100, calm: true, rows: p => ['neutral, brows start to angle', 'mouth tightens, face tenses', `comic peak, playful and never threatening: ${p.angry}`, 'returning to neutral'] },
  { code: 'A10', name: 'ANTICIPATE', loop: false, ms: 600, calm: true, rows: () => ['ready, then leaning in toward the viewer', 'compressed with excitement, brows up, eyes bright and focused. Curious, not predicting a win', 'one quick energetic bounce', 'settling to neutral'] },
  { code: 'A11', name: 'WINPOSE', loop: true, ms: 1600, calm: true, rows: p => [`a proud, happy hero pose that suits ${p.manner}; frame 1 is already the full pose`, 'holding the pose, eyes shining, chin lifting', 'a small celebratory upward bounce and head tilt', 'easing back so frame 16 flows straight into frame 1'] },
  { code: 'A12', name: 'JACKPOT', loop: false, ms: 1800, calm: false, rows: p => ['dramatic compressed stillness, then the face starts to erupt', `staged performance, clearly different from an ordinary celebration: ${p.jackpot}`, 'the same performance at full energy, hair and accessories following through', 'dramatic landing and a stable hero finish'] },
  { code: 'A13', name: 'ENTER', loop: false, ms: 600, calm: false, blank: [0], rows: () => ['frame 1 completely empty; frame 2 only the top of the hair shows at the bottom of the cell; frames 3-4 shooting upward, stretched tall', 'flying past the resting height with wide eyes', 'squashed on landing, then rebounding', 'settling at rest with a smile'] },
  { code: 'A14', name: 'EXIT', loop: false, ms: 550, calm: false, blank: [14, 15], rows: () => ['resting, then a cheeky look and a dip', 'head stretching downward', 'dropping out of the bottom of the cell, only hair visible by frame 12', 'frames 13-14 the last bit of hair disappearing; frames 15 and 16 completely empty'] },
  { code: 'A16', name: 'SIGNATURE', loop: false, ms: 1500, calm: true, rows: p => ['neutral, then anticipation builds', `the signature move begins: ${p.signature}`, 'the move at its clearest, strong silhouette', 'the pose settles to neutral'] },
];
const SPECIAL: Record<string, { state: string; loop: boolean; ms: number; rows: string[] }[]> = {
  SCAT: [
    { state: 'LAND', loop: false, ms: 600, rows: ['the earring arrives squashed by its landing, gold beads splayed outward', 'rebounding tall, swinging hard to the left', 'swinging to the right, smaller, gold beads trailing', 'small swing, then hanging still at rest'] },
    { state: 'TRIGGER', loop: true, ms: 1100, rows: ['hanging at rest, then winding back to the left', 'a huge joyful swing to the right, gold beads flying out', 'a huge swing to the left, gold gleaming', 'returning through the middle so frame 16 flows into frame 1'] },
    { state: 'IDLE', loop: true, ms: 2600, rows: ['hanging at rest, beginning a gentle sway left', 'gentle sway reaching left, pearls following late', 'gentle sway to the right, a soft gleam on the gold', 'returning so frame 16 flows into frame 1'] },
  ],
  WILD: [
    { state: 'LAND', loop: false, ms: 600, rows: ['squashed by its landing, flap bulging', 'rebounding tall, flap popping slightly open, the heart seal stretched', 'settling, flap closing, small hearts drifting around', 'resting exactly like the reference'] },
    { state: 'WIN', loop: true, ms: 1300, rows: ['closed envelope, squashing in anticipation', 'the flap springs open and the big heart leaps up out of the envelope', 'the heart beats at its largest above the open envelope, small hearts scattering', 'the heart drops back, the flap shuts and it returns exactly to frame 1'] },
    { state: 'IDLE', loop: true, ms: 2200, rows: ['at rest', 'the heart seal swells in a soft heartbeat', 'a second smaller beat, small hearts bobbing', 'returning so frame 16 flows into frame 1'] },
  ],
};

const STYLE = 'Bombay Pop Premium B. High-end sculpted 3D, warm upper left studio key, subtle pink rim. Clean cutout, no outline, sticker, paint accent, base or scenery.';
const AVOID = 'No extra text, numbers, labels, grid lines, frames, cast shadows, glow, sparkles, watermark or extra objects.';
const material = (sym: string) => PEOPLE[sym] ? 'Floating head only ending at jaw. No neck, shoulders or hands. Semi-realistic adult facial acting, soft satin skin, groomed hair and expressive natural eyes. Keep forehead markings exact and static.' : 'Glossy dimensional collectible, broad studio highlights, crisp silhouette.';
const staticPrompt = (sym: string) => `Create ONE isolated slot symbol: ${PEOPLE[sym]?.look ?? THINGS[sym].look}.
First reference is the approved style board. Reproduce only this symbol, matching its shape, angle, palette and finish. Never include the board or UI. Any second image is legacy identity guidance only, ignore its rendering, costume, background and outline.
${STYLE} ${material(sym)}
It must stay readable at 90 pixels: strong silhouette, simple large shapes, clear contrast.
Canvas: square, subject centred, filling about 86% of it, with empty space on all four sides. Genuinely transparent background.
${AVOID}`;
const sheetPrompt = (sym: string, title: string, rows: string[], loop: boolean, calm: boolean) => `Create one animation sprite sheet: exactly 16 drawings of the SAME subject in a 4 column by 4 row layout, on a square canvas.
Subject: ${PEOPLE[sym]?.look ?? THINGS[sym].look}.${PEOPLE[sym] ? ` Personality: ${PEOPLE[sym].manner}. Floating head only. Translate body gestures into facial acting and head motion.` : ''}
The first reference is the approved master. Every drawing must be the same subject: same face, proportions, colours, materials, silhouette and fixed forehead marks. Only the pose changes.
Animation: ${title}. Read left to right, then top to bottom:
Row 1 (frames 1-4): ${rows[0]}.
Row 2 (frames 5-8): ${rows[1]}.
Row 3 (frames 9-12): ${rows[2]}.
Row 4 (frames 13-16): ${rows[3]}.
Every frame must be a visibly different step of one smooth movement, never a copy of its neighbour. ${calm ? 'Keep the movement small in size but clearly visible.' : 'Push the poses: strong anticipation, squash and stretch, one clear peak, follow-through.'} ${loop ? 'It loops: frame 16 leads straight back into frame 1.' : 'It plays once.'}
Layout: divide the canvas into 16 equal square cells. One drawing per cell, same scale in each, resting at the same spot. ${calm ? 'The subject fills about 78% of the cell height.' : 'The resting subject fills about 64% of the cell height, leaving room for big movement.'} Nothing may touch or cross a cell edge, not even hair or hands. Leave clear empty space between all drawings.
${STYLE} Genuinely transparent background.
${AVOID}`;

const jobs: Job[] = [];
const ref = (sym: string) => `Art/refs/${sym}.png`, master = (sym: string) => `Art/masters/JH_SYM_${sym}_STATIC.png`;
function sheet(sym: string, state: string, name: string, phase: 2 | 3, o: { loop: boolean; ms: number; calm: boolean; blank?: number[]; rows: string[] }) {
  jobs.push({ id: `${sym}-${state}`, file: `Art/sheets/JH_${PEOPLE[sym] ? 'CHAR' : 'SYM'}_${sym}_${state}${name ? '_' + name : ''}.png`, sym, state, kind: 'sheet', phase, loop: o.loop, ms: o.ms, calm: o.calm, blank: o.blank ?? [], refs: [master(sym), BOARD], prompt: sheetPrompt(sym, (name || state).toLowerCase(), o.rows, o.loop, o.calm) });
}
const move = (sym: string, code: string, phase: 2 | 3) => { const m = MOVES.find(x => x.code === code)!; sheet(sym, code, m.name, phase, { ...m, rows: m.rows(PEOPLE[sym]) }); };
const special = (sym: string, state: string, phase: 2 | 3) => { const s = SPECIAL[sym].find(x => x.state === state)!; sheet(sym, state, '', phase, { ...s, calm: state === 'IDLE' }); };
const win = (sym: string) => sheet(sym, 'WIN', '', 3, { loop: true, ms: 1000, calm: false, rows: THINGS[sym].win! });

const CAST = ['FAT', 'HER', 'FLO', 'CUR', 'MOT'];
// Phase 1: one new master each. Bible gate G2.
for (const sym of [...CAST, 'SCAT', 'WILD', 'CAR', 'PHO', 'CAS', 'ROS', 'A', 'K', 'Q', 'J']) jobs.push({ id: `${sym}-STATIC`, file: master(sym), sym, state: 'STATIC', kind: 'static', phase: 1, loop: false, ms: 0, calm: true, blank: [], refs: [BOARD, ...(['FLO','CUR','MOT','WILD'].includes(sym) ? [ref(sym)] : [])], prompt: staticPrompt(sym) });
// Phase 2: three trial sheets, one calm, one wild, one object. Bible gate G3.
move('FAT', 'A01', 2); move('FAT', 'A06', 2); special('SCAT', 'LAND', 2);
// Phase 3: everything else, most-seen in play first. A15 is left out: the bible blocks it until a transformation feature exists.
special('SCAT', 'TRIGGER', 3); special('WILD', 'LAND', 3); special('WILD', 'WIN', 3);
for (const code of ['A04', 'A11', 'A05', 'A06', 'A01']) for (const c of CAST) if (!jobs.some(j => j.id === `${c}-${code}`)) move(c, code, 3);
for (const s of ['CAR', 'PHO', 'CAS', 'ROS', 'A', 'K', 'Q', 'J']) win(s);
for (const code of ['A02', 'A08', 'A07', 'A10', 'A03', 'A16', 'A12', 'A13', 'A14', 'A09']) for (const c of CAST) move(c, code, 3);
special('SCAT', 'IDLE', 3); special('WILD', 'IDLE', 3);
export const JOBS = jobs;
