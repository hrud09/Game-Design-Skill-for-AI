// Every picture Jhoomka needs, in production order. Beats follow the Sprites + Animation Production Bible v1.0.
export interface Job { id: string; file: string; sym: string; state: string; kind: 'static' | 'sheet'; phase: 1 | 2 | 3; loop: boolean; ms: number; calm: boolean; blank: number[]; refs: string[]; prompt: string }

const SHEET = { HER: 'file_00000000abf0921191cd20f4c79ace5b.png', FLO: 'file_000000008d9892119fdd59454b573092.png', CUR: 'file_0000000073c0921190e8551fd7361860.png', FAT: 'file_0000000005909211aff08f10d5e79c4a.png', MOT: 'file_000000003dfc92118d89e8125e462c9c.png' } as Record<string, string>;
const SYMBOL_SHEET = 'file_0000000029a49211b7e8c2331b895141.png';

interface Person { look: string; manner: string; party: string; jackpot: string; signature: string; angry: string }
const PEOPLE: Record<string, Person> = {
  FAT: { look: 'older man, bald on top with short grey hair at the sides, heavy dark eyebrows, thick dark grey moustache, large ears, stern wrinkles, cream checked collared shirt; lime-green brushed paint accent behind him', manner: 'a strict father whose dignity keeps cracking', party: 'his sternness explodes into a roaring open-mouthed laugh, both fists pumping beside his face, moustache flying up', jackpot: 'he freezes in disbelief, then throws his head back shouting with joy, both palms on his bald head, and ends with a proud chest-out nod and a tear of joy in one eye', signature: 'he slowly twirls one tip of his moustache between finger and thumb, then raises a single eyebrow', angry: 'cheeks puff up like a kettle and his moustache bristles, then he huffs it all out' },
  HER: { look: 'young woman, long dark brown wavy hair in a high ponytail with an orange-red hair tie, red and white forehead mark exactly as in the reference, winged eyeliner, red lips, gold jhumka bell earrings, gold necklace, mustard-yellow sari; magenta brushed paint accent behind her', manner: 'a confident film heroine who knows she is the star', party: 'she bursts into a dazzling open laugh, both fists raised beside her cheeks, ponytail and earrings whipping around', jackpot: 'she covers her mouth in shock, then flings both arms wide beside her head, hair fanning out, and ends in a film-poster pose with chin high and a radiant smile', signature: 'she flicks her head so one jhumka earring swings wide, catches it lightly with two fingertips, and winks', angry: 'lips purse and one brow shoots up in theatrical outrage, then she rolls her eyes and blows a strand of hair away' },
  FLO: { look: 'rugged man, tousled dark brown hair, three white horizontal forehead lines with a red dot exactly as in the reference, strong brows, thick curled moustache, open-collar blue shirt with red and white hibiscus flowers; teal brushed paint accent behind him', manner: 'a smouldering action hero who is secretly silly', party: 'he lets out a huge belly laugh, one fist punching upward beside his head, hair and collar bouncing', jackpot: 'he grips his hair with both hands in wild disbelief, then roars with delight, and ends with arms crossed and a smouldering grin', signature: 'he pops his shirt collar with one hand, tilts his chin and lets the curl of his moustache spring', angry: 'his jaw clenches and his moustache twitches from side to side, then he snorts and smirks' },
  CUR: { look: 'slim young man, huge curly blue-black hair, sleepy half-closed eyes, thin dark moustache, long neck, white sleeveless vest; cyan brushed paint accent behind him', manner: 'a lazy, lovable charmer', party: 'his sleepy eyes pop wide open and he laughs with both arms raised beside his head, curls bouncing in every direction', jackpot: 'his jaw drops and his curls spring straight up, then he shakes his whole head in joyful disbelief, and ends hugging himself with a blissful grin', signature: 'he runs one hand through his curls, they spring back up one by one, and he gives a lazy half-smile', angry: 'his lower lip sticks out and his curls droop, then he blows one curl off his forehead' },
  MOT: { look: 'elegant woman, dark hair in a low side bun with a loose strand, red forehead dot, winged eyeliner, red lips, pearl earrings, pearl necklace, purple blouse with a gold and purple sari; violet brushed paint accent behind her', manner: 'a graceful woman who hears all the gossip', party: 'her composure breaks into delighted laughter, both hands clapping beside her cheek, pearls bouncing', jackpot: 'both hands fly to her cheeks with a gasp, her bun loosens, she laughs to the sky, then tucks her hair back and ends with a regal smile', signature: 'she runs a fingertip along her pearl necklace, then raises one brow with a knowing sideways smile', angry: 'she narrows her eyes and tuts with one wagging finger, then turns her nose up' },
};
const THINGS: Record<string, { look: string; win?: string[] }> = {
  CAR: { look: 'glossy sky-blue vintage rounded sedan, chrome grille and bumper, round headlights, three-quarter front view; yellow-orange brushed paint accent behind it', win: ['parked, then the body squats down on its springs as the engine starts', 'the whole car shudders with revving, front lifting, headlights switching on', 'it bounces high on its suspension, wheels stretched below, body tilted, headlights bright and winking left then right', 'it lands, squashes, rocks once and returns exactly to frame 1, headlights off'] },
  PHO: { look: 'red rotary telephone, gold and cream dial, coiled red cord, handset on top; violet brushed paint accent behind it', win: ['at rest, then the base squashes down', 'it rings: handset rattles up off the cradle, tilting left then right, cord wobbling', 'the handset leaps highest, cord stretched, dial spinning, base hopping', 'the handset drops back, bounces once, and everything returns exactly to frame 1'] },
  CAS: { look: 'dark grey audio cassette with cream label, red stripe and two white-toothed spools; blue brushed paint accent behind it; the label carries no writing', win: ['at rest, then it tilts back as the spools start to turn', 'spools clearly rotate, cassette rocks left in rhythm, squashing slightly', 'spools spin faster, cassette rocks right and hops, a loop of brown tape springs out of the bottom edge', 'the tape winds back in, the rocking settles and it returns exactly to frame 1'] },
  ROS: { look: 'large open red rose with layered petals, green leaves and short stem; green brushed paint accent behind it', win: ['at rest, then petals tighten inward', 'petals begin to open outward layer by layer, leaves lifting', 'fully blooming, extra wide and lush, swaying left then right, leaves spread like arms', 'petals fold softly back and it returns exactly to frame 1'] },
  A: { look: 'chunky serif capital letter A, glossy red face, gold bevel edge, brown 3D depth', win: ['at rest, then squashes down', 'springs up tall and thin, a shine starts at the left edge', 'leans left then right like a dancer as the shine crosses the face', 'lands, squashes, returns exactly to frame 1'] },
  K: { look: 'chunky serif capital letter K, golden-yellow face with faint ornament, gold bevel edge, brown 3D depth', win: ['at rest, then leans back', 'kicks its lower leg outward and swings forward', 'hops with both arms of the K stretched wide, a shine crossing the face', 'lands, squashes, returns exactly to frame 1'] },
  Q: { look: 'chunky serif capital letter Q, glossy green face, gold bevel edge, brown 3D depth', win: ['at rest, then squashes wide', 'stretches tall, its tail curling up', 'sways left and right with the tail wagging, a shine circling the ring', 'settles, returns exactly to frame 1'] },
  J: { look: 'chunky serif capital letter J, glossy blue face, gold bevel edge, brown 3D depth', win: ['at rest, then the hook coils tighter', 'springs upward, uncoiling', 'swings like a hanging hook left then right, a shine running down the face', 'settles, returns exactly to frame 1'] },
  SCAT: { look: 'ornate gold jhumka bell earring with ring on top, dome with red and green gems, fringe of pearls, small clapper; deep red brushed paint accent behind it' },
  WILD: { look: 'cream envelope, slightly tilted, sealed with a big glossy red heart, a few small hearts around it; hot-pink brushed paint accent behind it' },
};

interface Move { code: string; name: string; loop: boolean; ms: number; calm: boolean; blank?: number[]; rows: (p: Person) => string[] }
const MOVES: Move[] = [
  { code: 'A01', name: 'IDLE', loop: true, ms: 2400, calm: true, rows: () => ['frame 1 neutral signature expression; frames 2-4 shoulders and chest begin to rise with an inhale', 'chest and shoulders rise clearly, head follows a little later; frames 7-8 top of the breath', 'breathing out, shoulders sinking, hair and jewellery settling a beat late', 'easing back so frame 16 flows straight into frame 1'] },
  { code: 'A02', name: 'BLINK', loop: false, ms: 420, calm: true, rows: () => ['neutral, eyes open', 'frame 5 lids a quarter down, frame 6 half down, frame 7 nearly shut, frame 8 fully closed', 'frame 9 fully closed, then lids opening step by step', 'eyes open, exactly neutral. Only the eyelids move in this whole sheet'] },
  { code: 'A03', name: 'LOOK', loop: false, ms: 1300, calm: true, rows: () => ['eyes centred, then pupils start sliding to the viewer’s right', 'pupils reach far right, brows lift slightly, a tiny head turn', 'hold the look, then pupils return', 'centred and neutral again'] },
  { code: 'A04', name: 'HAPPY', loop: false, ms: 650, calm: true, rows: () => ['neutral, a tiny dip of anticipation', 'smile begins, brows and cheeks lift, shoulders bounce up', 'biggest warm smile, head tilted, light bounce. Pleased, not ecstatic', 'settling back to neutral'] },
  { code: 'A05', name: 'EXCITED', loop: false, ms: 700, calm: false, rows: () => ['quick squashed dip, then eyes widen', 'mouth opens into an excited smile, head and shoulders pop upward, stretched', 'hold one clear peak pose, hair and jewellery still swinging', 'overshoot, then settle to neutral'] },
  { code: 'A06', name: 'CELEBRATE', loop: false, ms: 1300, calm: false, rows: p => ['deep squash with eyes squeezed shut, then an explosive launch', `peak: ${p.party}`, 'exaggerated follow-through, hair, clothes and accessories trailing behind the movement', 'landing with a strong squash, then a stable, grinning end pose'] },
  { code: 'A07', name: 'SHOCK', loop: false, ms: 900, calm: false, rows: () => ['neutral, listening; then eyes begin to widen', 'brows shoot up, mouth drops open, head recoils back', 'full comic shock held, hair lifted, readable at thumbnail size', 'shaking it off and settling to neutral'] },
  { code: 'A08', name: 'LAUGH', loop: true, ms: 1100, calm: false, rows: () => ['a smile builds and the mouth opens', 'big laugh, head tipping back, shoulders bouncing, eyes squeezed', 'second, smaller laugh pulse leaning forward', 'mouth closing, flowing back to frame 1'] },
  { code: 'A09', name: 'ANGRY', loop: false, ms: 1100, calm: true, rows: p => ['neutral, brows start to angle', 'mouth tightens, face tenses', `comic peak, playful and never threatening: ${p.angry}`, 'returning to neutral'] },
  { code: 'A10', name: 'ANTICIPATE', loop: false, ms: 600, calm: true, rows: () => ['ready, then leaning in toward the viewer', 'compressed with excitement, shoulders up, eyes bright and focused. Curious, not predicting a win', 'one quick energetic bounce', 'settling to neutral'] },
  { code: 'A11', name: 'WINPOSE', loop: true, ms: 1600, calm: true, rows: p => [`a proud, happy hero pose that suits ${p.manner}; frame 1 is already the full pose`, 'holding the pose, chest swelling, chin lifting', 'a small celebratory shoulder bounce and head tilt', 'easing back so frame 16 flows straight into frame 1'] },
  { code: 'A12', name: 'JACKPOT', loop: false, ms: 1800, calm: false, rows: p => ['dramatic compressed stillness, then the face starts to erupt', `staged performance, clearly different from an ordinary celebration: ${p.jackpot}`, 'the same performance at full energy, hair and clothes following through', 'dramatic landing and a stable hero finish'] },
  { code: 'A13', name: 'ENTER', loop: false, ms: 600, calm: false, blank: [0], rows: () => ['frame 1 completely empty; frame 2 only the top of the hair shows at the bottom of the cell; frames 3-4 shooting upward, stretched tall', 'flying past the resting height with wide eyes', 'squashed on landing, then rebounding', 'settling at rest with a smile'] },
  { code: 'A14', name: 'EXIT', loop: false, ms: 550, calm: false, blank: [14, 15], rows: () => ['resting, then a cheeky look and a dip', 'body stretching downward', 'dropping out of the bottom of the cell, only hair visible by frame 12', 'frames 13-14 the last bit of hair disappearing; frames 15 and 16 completely empty'] },
  { code: 'A16', name: 'SIGNATURE', loop: false, ms: 1500, calm: true, rows: p => ['neutral, then the hand comes into view from below', `the signature move begins: ${p.signature}`, 'the move at its clearest, strong silhouette', 'the hand leaves and the pose settles to neutral'] },
];
const SPECIAL: Record<string, { state: string; loop: boolean; ms: number; rows: string[] }[]> = {
  SCAT: [
    { state: 'LAND', loop: false, ms: 600, rows: ['the earring arrives squashed by its landing, pearls splayed outward', 'rebounding tall, swinging hard to the left', 'swinging to the right, smaller, pearls and clapper trailing', 'small swing, then hanging still at rest'] },
    { state: 'TRIGGER', loop: true, ms: 1100, rows: ['hanging at rest, then winding back to the left', 'a huge joyful swing to the right, clapper striking the bell, pearls flying out', 'a huge swing to the left, gems gleaming', 'returning through the middle so frame 16 flows into frame 1'] },
    { state: 'IDLE', loop: true, ms: 2600, rows: ['hanging at rest, beginning a gentle sway left', 'gentle sway reaching left, pearls following late', 'gentle sway to the right, a soft gleam on the gold', 'returning so frame 16 flows into frame 1'] },
  ],
  WILD: [
    { state: 'LAND', loop: false, ms: 600, rows: ['squashed by its landing, flap bulging', 'rebounding tall, flap popping slightly open, the heart seal stretched', 'settling, flap closing, small hearts drifting around', 'resting exactly like the reference'] },
    { state: 'WIN', loop: true, ms: 1300, rows: ['closed envelope, squashing in anticipation', 'the flap springs open and the big heart leaps up out of the envelope', 'the heart beats at its largest above the open envelope, small hearts scattering', 'the heart drops back, the flap shuts and it returns exactly to frame 1'] },
    { state: 'IDLE', loop: true, ms: 2200, rows: ['at rest', 'the heart seal swells in a soft heartbeat', 'a second smaller beat, small hearts bobbing', 'returning so frame 16 flows into frame 1'] },
  ],
};

const STYLE = 'Style: match the reference images exactly. Bold clean dark outlines, rich painted cel shading, saturated Indian film-poster colours, soft key light from the upper left. One continuous even white sticker border around the whole subject, including its paint accent.';
const AVOID = 'Do not include: text, numbers, labels, grid lines, cell borders, frames, drop shadows, glow, sparkles, coins, motion lines, burst marks, speed blur, watermarks or any extra object.';
const staticPrompt = (sym: string) => `Create one new, polished master illustration for a slot game symbol.
Subject: ${PEOPLE[sym]?.look ?? THINGS[sym].look}.
This is a cleaner, higher-quality redraw of the same approved design. Keep the same identity, proportions, costume, colours and angle as the first reference. Do not redesign it.
${PEOPLE[sym] ? `Head and shoulders only, neutral signature expression: ${PEOPLE[sym].manner}. The shoulders end in one clean curve at the bottom.\n` : ''}${STYLE}
It must stay readable at 90 pixels: strong silhouette, simple large shapes, clear contrast.
Canvas: square, subject centred, filling about 86% of it, with empty space on all four sides. Genuinely transparent background.
${AVOID}`;
const sheetPrompt = (sym: string, title: string, rows: string[], loop: boolean, calm: boolean) => `Create one animation sprite sheet: exactly 16 drawings of the SAME subject in a 4 column by 4 row layout, on a square canvas.
Subject: ${PEOPLE[sym]?.look ?? THINGS[sym].look}.${PEOPLE[sym] ? ` Personality: ${PEOPLE[sym].manner}. Head and shoulders, with hands only where the action needs them.` : ''}
The first reference is the approved master. Every drawing must be the same subject: same face, proportions, costume, colours, outline thickness and white sticker border. Only the pose changes.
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
  jobs.push({ id: `${sym}-${state}`, file: `Art/sheets/JH_${PEOPLE[sym] ? 'CHAR' : 'SYM'}_${sym}_${state}${name ? '_' + name : ''}.png`, sym, state, kind: 'sheet', phase, loop: o.loop, ms: o.ms, calm: o.calm, blank: o.blank ?? [], refs: [master(sym), ...(SHEET[sym] ? [SHEET[sym]] : [])], prompt: sheetPrompt(sym, (name || state).toLowerCase(), o.rows, o.loop, o.calm) });
}
const move = (sym: string, code: string, phase: 2 | 3) => { const m = MOVES.find(x => x.code === code)!; sheet(sym, code, m.name, phase, { ...m, rows: m.rows(PEOPLE[sym]) }); };
const special = (sym: string, state: string, phase: 2 | 3) => { const s = SPECIAL[sym].find(x => x.state === state)!; sheet(sym, state, '', phase, { ...s, calm: state === 'IDLE' }); };
const win = (sym: string) => sheet(sym, 'WIN', '', 3, { loop: true, ms: 1000, calm: false, rows: THINGS[sym].win! });

const CAST = ['FAT', 'HER', 'FLO', 'CUR', 'MOT'];
// Phase 1: one new master each. Bible gate G2.
for (const sym of [...CAST, 'SCAT', 'WILD', 'CAR', 'PHO', 'CAS', 'ROS', 'A', 'K', 'Q', 'J']) jobs.push({ id: `${sym}-STATIC`, file: master(sym), sym, state: 'STATIC', kind: 'static', phase: 1, loop: false, ms: 0, calm: true, blank: [], refs: [ref(sym), ...(SHEET[sym] ? [SHEET[sym]] : []), SYMBOL_SHEET], prompt: staticPrompt(sym) });
// Phase 2: three trial sheets, one calm, one wild, one object. Bible gate G3.
move('FAT', 'A01', 2); move('FAT', 'A06', 2); special('SCAT', 'LAND', 2);
// Phase 3: everything else, most-seen in play first. A15 is left out: the bible blocks it until a transformation feature exists.
special('SCAT', 'TRIGGER', 3); special('WILD', 'LAND', 3); special('WILD', 'WIN', 3);
for (const code of ['A04', 'A11', 'A05', 'A06', 'A01']) for (const c of CAST) if (!jobs.some(j => j.id === `${c}-${code}`)) move(c, code, 3);
for (const s of ['CAR', 'PHO', 'CAS', 'ROS', 'A', 'K', 'Q', 'J']) win(s);
for (const code of ['A02', 'A08', 'A07', 'A10', 'A03', 'A16', 'A12', 'A13', 'A14', 'A09']) for (const c of CAST) move(c, code, 3);
special('SCAT', 'IDLE', 3); special('WILD', 'IDLE', 3);
export const JOBS = jobs;
