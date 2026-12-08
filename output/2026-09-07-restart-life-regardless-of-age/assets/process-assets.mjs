import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.CODEX_NODE_MODULES, 'sharp'));

const assetDir = path.resolve(import.meta.dirname);
const jobs = [
  ['C:\\Users\\kuiyuan.duan\\Downloads\\ChatGPT Image 2026年9月7日 08_40_06 (1).png', 'illustration-01-cover-fork.png'],
  ['C:\\Users\\kuiyuan.duan\\Downloads\\ChatGPT Image 2026年9月7日 08_40_06 (2).png', 'illustration-02-long-road-fork.png'],
  ['C:\\Users\\kuiyuan.duan\\Downloads\\ChatGPT Image 2026年9月7日 08_40_07 (3).png', 'illustration-03-age-timeline.png'],
  ['C:\\Users\\kuiyuan.duan\\Downloads\\ChatGPT Image 2026年9月7日 08_40_07 (4).png', 'illustration-04-reorder-blocks.png'],
  ['C:\\Users\\kuiyuan.duan\\Downloads\\ChatGPT Image 2026年9月7日 08_40_07 (5).png', 'illustration-05-carry-experience.png'],
  ['C:\\Users\\kuiyuan.duan\\Downloads\\ChatGPT Image 2026年9月7日 08_40_08 (6).png', 'illustration-06-two-paths.png'],
  ['C:\\Users\\kuiyuan.duan\\Downloads\\ChatGPT Image 2026年9月7日 08_40_08 (7).png', 'illustration-07-open-door.png']
];

const results = [];
for (const [input, output] of jobs) {
  const outPath = path.join(assetDir, output);
  await sharp(input)
    .ensureAlpha()
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 2 })
    .png()
    .toFile(outPath);
  const metadata = await sharp(outPath).metadata();
  results.push({ output, width: metadata.width, height: metadata.height, channels: metadata.channels, hasAlpha: metadata.hasAlpha });
}

console.log(JSON.stringify(results, null, 2));
