import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.CODEX_NODE_MODULES, 'sharp'));

const assetDir = path.resolve(import.meta.dirname);
const skillDir = 'C:\\Users\\kuiyuan.duan\\.codex\\skills\\create-qinxue-mansi-note';

const backgrounds = {
  cover: path.join(skillDir, 'assets', 'backgrounds', 'title-page-background.png'),
  learning: path.join(skillDir, 'assets', 'backgrounds', 'learning-page-background.png'),
  thinking: path.join(skillDir, 'assets', 'backgrounds', 'thinking-page-background.png')
};

const jobs = [
  { input:'raw-cover-open-cage.png', output:'cover-open-cage.png', kind:'cover', x:90, y:580, w:900, h:580, crop:{left:120, top:430, width:840, height:650}, alpha:0.90 },
  { input:'raw-wall-path.png', output:'cover-wall-path.png', kind:'cover', x:70, y:520, w:940, h:760, crop:{left:0, top:340, width:1024, height:860}, alpha:0.88 },
  { input:'raw-wall-path.png', output:'wall-path.png', kind:'learning', x:72, y:470, w:936, h:620, crop:{left:0, top:360, width:1024, height:800}, alpha:0.86 },
  { input:'raw-self-circle.png', output:'self-circle.png', kind:'learning', x:72, y:540, w:936, h:540, crop:{left:0, top:470, width:1024, height:680}, alpha:0.88 },
  { input:'raw-past-baggage.png', output:'past-baggage.png', kind:'learning', x:72, y:460, w:936, h:630, crop:{left:0, top:570, width:1024, height:650}, alpha:0.88 },
  { input:'raw-unknown-hourglass.png', output:'unknown-hourglass.png', kind:'learning', x:72, y:460, w:936, h:620, crop:{left:0, top:360, width:1024, height:790}, alpha:0.88 },
  { input:'raw-should-arrows.png', output:'should-arrows.png', kind:'learning', x:72, y:555, w:936, h:525, crop:{left:0, top:160, width:1024, height:1120}, alpha:0.86 },
  { input:'raw-waiting-door.png', output:'waiting-door.png', kind:'learning', x:72, y:440, w:936, h:610, crop:{left:0, top:380, width:1024, height:800}, alpha:0.88 },
  { input:'raw-thinking-walk-out.png', output:'thinking-walk-out.png', kind:'thinking', x:72, y:450, w:936, h:790, crop:{left:0, top:350, width:1024, height:900}, alpha:0.90 }
];

function maskSvg(w, h, alpha) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>
      <radialGradient id="fade" cx="50%" cy="50%" r="68%">
        <stop offset="0%" stop-color="white" stop-opacity="${alpha}"/>
        <stop offset="68%" stop-color="white" stop-opacity="${alpha}"/>
        <stop offset="88%" stop-color="white" stop-opacity="${alpha * 0.72}"/>
        <stop offset="100%" stop-color="white" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#fade)"/>
  </svg>`);
}

const requested = new Set(process.argv.slice(2));
const selectedJobs = requested.size ? jobs.filter(job => requested.has(job.output)) : jobs;

for (const job of selectedJobs) {
  const base = await sharp(backgrounds[job.kind]).resize(1080, 1440).extract({ left:job.x, top:job.y, width:job.w, height:job.h }).png().toBuffer();
  const art = await sharp(path.join(assetDir, job.input))
    .extract(job.crop)
    .resize({ width:job.w, height:job.h, fit:'contain', background:{r:0,g:0,b:0,alpha:0} })
    .modulate({ brightness:1.08, saturation:0.78 })
    .ensureAlpha()
    .composite([{ input:maskSvg(job.w, job.h, job.alpha), blend:'dest-in' }])
    .png()
    .toBuffer();
  await sharp(base)
    .composite([{ input:art, left:0, top:0, blend:'over' }])
    .png()
    .toFile(path.join(assetDir, job.output));
}

console.log(JSON.stringify({ generated:selectedJobs.map(job => job.output) }, null, 2));
