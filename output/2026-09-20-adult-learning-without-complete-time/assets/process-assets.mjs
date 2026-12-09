import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require(path.join(process.env.CODEX_NODE_MODULES, 'sharp'));
const assetDir = path.resolve(import.meta.dirname);

const jobs = [
  ['cover-source.png', 'cover-trim.png'],
  ['learning-01-source.png', 'learning-01-trim.png'],
  ['learning-03-source.png', 'learning-03-trim.png'],
  ['learning-04-source.png', 'learning-04-trim.png'],
  ['thinking-source.png', 'thinking-trim.png']
];

const results = [];
for (const [input, output] of jobs) {
  const inputPath = path.join(assetDir, input);
  const outputPath = path.join(assetDir, output);
  const before = await sharp(inputPath).metadata();
  await sharp(inputPath)
    .ensureAlpha()
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 2 })
    .png()
    .toFile(outputPath);
  const after = await sharp(outputPath).metadata();
  results.push({
    input,
    inputWidth: before.width,
    inputHeight: before.height,
    inputHasAlpha: before.hasAlpha,
    output,
    outputWidth: after.width,
    outputHeight: after.height,
    outputHasAlpha: after.hasAlpha
  });
}

console.log(JSON.stringify(results, null, 2));

