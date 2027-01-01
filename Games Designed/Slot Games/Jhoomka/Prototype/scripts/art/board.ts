import { read, type Img } from './sheet.ts';

// Pixel bounds in the approved 1536 × 1024 concept. Dark-haired cast share
// the heroine's material palette. WILD has no board counterpart.
const areas: Record<string, number[]> = {
  FAT:[1000,162,1255,398], HER:[1255,146,1522,408],
  SCAT:[1010,418,1248,671], PHO:[1260,432,1519,667],
  CAR:[1007,708,1253,950], A:[1280,700,1510,954],
  ROS:[373,327,506,429], CAS:[522,330,643,425],
  K:[258,221,361,317], Q:[659,220,765,319], J:[135,329,214,425]
};
export async function boardPalette(file: string, sym: string) {
  const area = areas[['FLO','CUR','MOT'].includes(sym) ? 'HER' : sym];
  if (!area) return undefined;
  const {d,w,h}: Img = await read(file);
  if (w !== 1536 || h !== 1024) throw Error('Unexpected Bombay Pop B board dimensions');
  const [left,top,right,bottom] = area;
  const counts = new Float64Array(64);
  let n = 0;
  for (let y=top; y<bottom; y++) for (let x=left; x<right; x++) {
    const i = 4*(y*w+x), r=d[i], g=d[i+1], b=d[i+2];
    // Ignore navy backdrop and white specular reflections.
    if ((r<26 && g<42 && b>r+22 && b<115) || Math.min(r,g,b)>=225) continue;
    counts[(r>>6)*16+(g>>6)*4+(b>>6)]++;
    n++;
  }
  return counts.map(c=>c/n);
}
