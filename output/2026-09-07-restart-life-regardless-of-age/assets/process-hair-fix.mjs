import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.CODEX_NODE_MODULES, 'sharp'));

const input = 'C:\\Users\\kuiyuan.duan\\.codex\\generated_images\\01a0794d-03eb-75a1-9cc9-b8bea4215452\\exec-141f15aa-028f-4407-8d73-d80effd47b7e.png';
const output = path.join(import.meta.dirname, 'illustration-01-cover-fork-hair-fixed.png');

const { data, info } = await sharp(input)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const rgba = Buffer.alloc(info.width * info.height * 4);
for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const checkerboard = low >= 235 && high - low <= 5;
  rgba[j] = r;
  rgba[j + 1] = g;
  rgba[j + 2] = b;
  rgba[j + 3] = checkerboard ? 0 : 255;
}

await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
  .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
  .png()
  .toFile(output);

const metadata = await sharp(output).metadata();
console.log(JSON.stringify({ output, width: metadata.width, height: metadata.height, channels: metadata.channels, hasAlpha: metadata.hasAlpha }, null, 2));
