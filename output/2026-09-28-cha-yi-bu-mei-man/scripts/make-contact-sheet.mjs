#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = loadSharp();

function loadSharp() {
  for (const candidate of [process.env.CODEX_NODE_MODULES && path.join(process.env.CODEX_NODE_MODULES, 'sharp'), 'sharp'].filter(Boolean)) {
    try { return require(candidate); } catch { /* next */ }
  }
  throw new Error('Cannot load sharp. Set CODEX_NODE_MODULES to the bundled Node.js packages directory.');
}

function help() { console.log('Usage: node make-contact-sheet.mjs --input <rendered-directory> --out <preview.png>'); }

function args(argv) {
  if (argv.includes('--help') || argv.includes('-h')) return { help:true };
  const inputAt = argv.indexOf('--input'), outAt = argv.indexOf('--out');
  if (inputAt < 0 || outAt < 0 || !argv[inputAt + 1] || !argv[outAt + 1]) throw new Error('Expected --input <directory> --out <preview.png>.');
  return { input:path.resolve(argv[inputAt + 1]), out:path.resolve(argv[outAt + 1]) };
}

async function main() {
  const parsed = args(process.argv.slice(2));
  if (parsed.help) return help();
  const entries = await fs.readdir(parsed.input);
  const files = entries.filter(name => /^\d{2}-(cover|learning|thinking)\.png$/i.test(name)).sort();
  if (!files.length) throw new Error('No rendered page PNGs found.');
  const thumbW = 270, thumbH = 360, gap = 28, pad = 44;
  const cols = Math.min(4, files.length), rows = Math.ceil(files.length / cols);
  const sheetW = pad * 2 + cols * thumbW + (cols - 1) * gap;
  const sheetH = pad * 2 + rows * thumbH + (rows - 1) * gap;
  const composites = [];
  for (let i = 0; i < files.length; i++) {
    const thumb = await sharp(path.join(parsed.input, files[i])).resize(thumbW, thumbH).png().toBuffer();
    composites.push({ input:thumb, left:pad + (i % cols) * (thumbW + gap), top:pad + Math.floor(i / cols) * (thumbH + gap) });
  }
  await fs.mkdir(path.dirname(parsed.out), { recursive:true });
  await fs.writeFile(parsed.out, await sharp({ create:{ width:sheetW, height:sheetH, channels:4, background:'#E8E3D8' } }).composite(composites).png().toBuffer());
  console.log(JSON.stringify({ out:parsed.out, pages:files.length, columns:cols, rows }, null, 2));
}

main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
