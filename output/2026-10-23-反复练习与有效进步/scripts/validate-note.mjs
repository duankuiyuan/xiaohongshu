#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = loadSharp();
const WIDTH = 1080;
const HEIGHT = 1440;
const DEFAULT_PILL_MIN_HEIGHT = 60;
const DEFAULT_TEXT_BOX_MIN_HEIGHT = 68;

function loadSharp() {
  for (const candidate of [process.env.CODEX_NODE_MODULES && path.join(process.env.CODEX_NODE_MODULES, 'sharp'), 'sharp'].filter(Boolean)) {
    try { return require(candidate); } catch { /* next */ }
  }
  throw new Error('Cannot load sharp. Set CODEX_NODE_MODULES to the bundled Node.js packages directory.');
}

function help() { console.log('Usage: node validate-note.mjs <note.json> --out <rendered-directory> [--page <cover|1-based-index>]'); }

function args(argv) {
  if (argv.includes('--help') || argv.includes('-h')) return { help:true };
  const at = argv.indexOf('--out');
  if (!argv[0] || at < 0 || !argv[at + 1]) throw new Error('Expected <note.json> and --out <directory>.');
  const pageAt = argv.indexOf('--page');
  if (pageAt >= 0 && !argv[pageAt + 1]) throw new Error('Expected --page <cover|1-based-index>.');
  return { json:path.resolve(argv[0]), out:path.resolve(argv[at + 1]), page:pageAt >= 0 ? argv[pageAt + 1] : null };
}

function selectedPageIndices(pages, selector) {
  if (!selector) return pages.map((_, index) => index);
  if (String(selector).toLowerCase() === 'cover') {
    const index = pages.findIndex(page => page.kind === 'cover');
    if (index < 0) throw new Error('Cannot select cover: note has no cover page.');
    return [index];
  }
  const oneBased = Number(selector);
  if (!Number.isInteger(oneBased) || oneBased < 1 || oneBased > pages.length) {
    throw new Error(`--page must be "cover" or an integer from 1 to ${pages.length}.`);
  }
  return [oneBased - 1];
}

function filename(page, index) {
  if (page.kind === 'cover') return '00-cover.png';
  if (page.kind === 'thinking') return `${String(index).padStart(2, '0')}-thinking.png`;
  return `${String(index).padStart(2, '0')}-learning.png`;
}

function approxUnits(text) {
  return [...String(text)].reduce((sum, ch) => sum + (/^[\x00-\xff]$/.test(ch) ? 0.56 : 1), 0);
}

function wrappedLineCount(text, width, fontSize, maxLines = Infinity) {
  const maxUnits = Math.max(1, width / fontSize);
  let lines = 0;
  for (const paragraph of String(text ?? '').split(/\r?\n/)) {
    lines += paragraph ? Math.max(1, Math.ceil(approxUnits(paragraph) / maxUnits)) : 1;
  }
  return Math.max(1, Math.min(lines, maxLines));
}

function estimatedTextBottom(y, lineCount, fontSize, lineHeight) {
  return y + fontSize + Math.max(0, lineCount - 1) * fontSize * lineHeight;
}

function estimatedTextBoxHeight(e) {
  const fontSize = Number(e.fontSize ?? 34), lineHeight = Number(e.lineHeight ?? 1.42);
  const paddingX = Number(e.paddingX ?? 18), paddingY = Number(e.paddingY ?? 10);
  const textWidth = Math.max(1, Number(e.w ?? 800) - paddingX * 2);
  const lines = wrappedLineCount(e.text, textWidth, fontSize, Number(e.maxLines ?? Infinity));
  const contentHeight = fontSize + Math.max(0, lines - 1) * fontSize * lineHeight;
  return Math.max(Number(e.h ?? DEFAULT_TEXT_BOX_MIN_HEIGHT), Number(e.minHeight ?? DEFAULT_TEXT_BOX_MIN_HEIGHT), contentHeight + paddingY * 2);
}

function estimatedLabelRowHeight(e) {
  const labelFontSize = Number(e.labelFontSize ?? 28), fontSize = Number(e.fontSize ?? 34);
  const labelHeight = Math.max(Number(e.labelH ?? e.h ?? 76), DEFAULT_PILL_MIN_HEIGHT, labelFontSize + 28);
  const gap = Number(e.gap ?? 36), labelW = Number(e.labelW ?? 240);
  const textWidth = Math.max(1, Number(e.w ?? 840) - labelW - gap);
  const lines = wrappedLineCount(e.text, textWidth, fontSize, Number(e.maxLines ?? 2));
  const textHeight = fontSize + Math.max(0, lines - 1) * fontSize * Number(e.lineHeight ?? 1.4);
  return Math.max(Number(e.h ?? labelHeight), labelHeight, textHeight);
}

function estimatedNumberedRowHeight(e) {
  const numberFontSize = Number(e.numberFontSize ?? 28), fontSize = Number(e.fontSize ?? 34);
  const diameter = Math.max(Number(e.diameter ?? 56), numberFontSize + 28);
  const gap = Number(e.gap ?? 24), width = Number(e.w ?? 840);
  const textWidth = Math.max(1, width - diameter - gap);
  const lines = wrappedLineCount(e.text, textWidth, fontSize, Number(e.maxLines ?? 2));
  const textHeight = fontSize + Math.max(0, lines - 1) * fontSize * Number(e.lineHeight ?? 1.4);
  return Math.max(Number(e.h ?? diameter), diameter, textHeight);
}

function estimatedListHeight(e) {
  const items = Array.isArray(e.items) ? e.items : [];
  const fontSize = Number(e.fontSize ?? 32), lineHeight = Number(e.lineHeight ?? 1.4);
  const bulletRadius = Number(e.bulletRadius ?? 7), bulletGap = Number(e.bulletGap ?? 28), rowGap = Number(e.rowGap ?? 24);
  const textWidth = Math.max(1, Number(e.w ?? 800) - bulletRadius * 2 - bulletGap);
  return items.reduce((sum, item, index) => {
    const data = typeof item === 'string' ? { text:item } : item ?? {};
    const lines = wrappedLineCount(data.text, textWidth, fontSize, Number(data.maxLines ?? e.maxLines ?? 3));
    const height = fontSize + Math.max(0, lines - 1) * fontSize * lineHeight;
    return sum + height + (index < items.length - 1 ? rowGap : 0);
  }, 0);
}

function estimatedHeaderBottom(page) {
  const isCover = page.kind === 'cover';
  const titleY = isCover ? 156 : 124;
  const titleW = WIDTH - 48 * 2;
  const titleSize = Number(page.titleSize ?? (isCover ? 76 : 54));
  const titleLineHeight = 1.25;
  const titleLines = wrappedLineCount(page.title, titleW, titleSize, isCover ? 4 : 3);
  let bottom = estimatedTextBottom(titleY, titleLines, titleSize, titleLineHeight);
  if (isCover && page.subtitle) {
    const subtitleSize = Number(page.subtitleSize ?? 32);
    const subtitleY = Number(page.subtitleY ?? (titleY + titleLines * titleSize * titleLineHeight + 34));
    const subtitleLines = wrappedLineCount(page.subtitle, titleW, subtitleSize, 2);
    bottom = Math.max(bottom, estimatedTextBottom(subtitleY, subtitleLines, subtitleSize, 1.45));
  }
  return bottom;
}

function inspectElement(e, pageIndex, errors, warnings) {
  const where = `page ${pageIndex + 1} element ${e.type ?? '?'}`;
  if (!e.type) errors.push(`${where}: missing type`);
  const rectTypes = new Set(['text','rect','card','comparison','steps','spectrum','image','pill','textBox','labelRow','numberedRow','list']);
  if (rectTypes.has(e.type)) {
    for (const key of ['x','y']) if (!Number.isFinite(Number(e[key]))) errors.push(`${where}: missing numeric ${key}`);
  }
  if (e.type === 'text') {
    if (!String(e.text ?? '').trim()) errors.push(`${where}: empty text`);
    if (Number(e.fontSize ?? 36) < 28) warnings.push(`${where}: fontSize below 28px may be hard to read`);
    const fontSize = Number(e.fontSize ?? 36);
    const lineHeight = Number(e.lineHeight ?? 1.45);
    const width = Math.max(1, Number(e.w ?? 800));
    const units = [...String(e.text ?? '')].reduce((sum, ch) => sum + (/^[\x00-\xff]$/.test(ch) ? 0.56 : 1), 0);
    const estimatedLines = Math.max(1, Math.ceil(units / Math.max(1, width / fontSize)));
    const estimatedBottom = Number(e.y ?? 0) + estimatedLines * fontSize * lineHeight;
    if (estimatedBottom > 1350) warnings.push(`${where}: estimated text may enter the footer or crop area`);
  }
  if (e.type === 'textBox') {
    if (!String(e.text ?? '').trim()) errors.push(`${where}: empty text`);
    if (Number(e.fontSize ?? 34) < 28) warnings.push(`${where}: fontSize below 28px may be hard to read`);
  }
  if (e.type === 'labelRow') {
    if (!String(e.label ?? '').trim()) errors.push(`${where}: label is required`);
    if (!String(e.text ?? '').trim()) errors.push(`${where}: text is required`);
    if (Number(e.labelFontSize ?? 28) < 28) warnings.push(`${where}: labelFontSize below 28px may be hard to read`);
    if (Number(e.fontSize ?? 34) < 28) warnings.push(`${where}: fontSize below 28px may be hard to read`);
    const labelW = Number(e.labelW ?? 240), gap = Number(e.gap ?? 36), width = Number(e.w ?? 840);
    if (labelW + gap >= width) errors.push(`${where}: labelW + gap must be smaller than w`);
  }
  if (e.type === 'numberedRow') {
    if (!String(e.number ?? '').trim()) errors.push(`${where}: number is required`);
    if (!String(e.text ?? '').trim()) errors.push(`${where}: text is required`);
    const numberFontSize = Number(e.numberFontSize ?? 28), fontSize = Number(e.fontSize ?? 34);
    const diameter = Number(e.diameter ?? 56), gap = Number(e.gap ?? 24), width = Number(e.w ?? 840);
    if (numberFontSize < 28) warnings.push(`${where}: numberFontSize below 28px may be hard to read`);
    if (fontSize < 28) warnings.push(`${where}: fontSize below 28px may be hard to read`);
    if (diameter < numberFontSize + 16) errors.push(`${where}: diameter is too small to center the number with comfortable padding`);
    if (diameter + gap >= width) errors.push(`${where}: diameter + gap must be smaller than w`);
  }
  if (e.type === 'list') {
    if (!Array.isArray(e.items) || e.items.length === 0) errors.push(`${where}: items must be a non-empty array`);
    if (Number(e.fontSize ?? 32) < 28) warnings.push(`${where}: fontSize below 28px may be hard to read`);
  }
  const x = Number(e.x), y = Number(e.y), w = Number(e.w ?? 0), h = Number(e.h ?? 0);
  if (Number.isFinite(x) && (x < 0 || x > WIDTH)) errors.push(`${where}: x outside canvas`);
  if (Number.isFinite(y) && (y < 0 || y > HEIGHT)) errors.push(`${where}: y outside canvas`);
  if (Number.isFinite(x + w) && w > 0 && x + w > WIDTH) errors.push(`${where}: exceeds right edge`);
  if (Number.isFinite(y + h) && h > 0 && y + h > HEIGHT) errors.push(`${where}: exceeds bottom edge`);
  if (e.type === 'steps' && Array.isArray(e.items) && e.direction !== 'horizontal') {
    const estimatedBottom = Number(e.y) + Math.max(0, e.items.length - 1) * Number(e.gap ?? 150) + 120;
    if (estimatedBottom > 1350) warnings.push(`${where}: vertical steps may enter the footer or crop area`);
  }
}

function elementVerticalBounds(e) {
  if (['rect','card','comparison','image'].includes(e.type)) return [Number(e.y), Number(e.y) + Number(e.h ?? 0)];
  if (e.type === 'textBox') return [Number(e.y), Number(e.y) + estimatedTextBoxHeight(e)];
  if (e.type === 'labelRow') return [Number(e.y), Number(e.y) + estimatedLabelRowHeight(e)];
  if (e.type === 'numberedRow') return [Number(e.y), Number(e.y) + estimatedNumberedRowHeight(e)];
  if (e.type === 'list') return [Number(e.y), Number(e.y) + estimatedListHeight(e)];
  if (e.type === 'text') {
    const fontSize = Number(e.fontSize ?? 36), lineHeight = Number(e.lineHeight ?? 1.45), width = Math.max(1, Number(e.w ?? 800));
    const units = [...String(e.text ?? '')].reduce((sum, ch) => sum + (/^[\x00-\xff]$/.test(ch) ? 0.56 : 1), 0);
    const lines = Math.max(1, Math.ceil(units / Math.max(1, width / fontSize)));
    return [Number(e.y), Number(e.y) + lines * fontSize * lineHeight];
  }
  if (e.type === 'circle') return [Number(e.cy) - Number(e.r), Number(e.cy) + Number(e.r)];
  if (e.type === 'node') return [Number(e.cy) - Number(e.r ?? 16), Number(e.labelY ?? (Number(e.cy) + Number(e.r ?? 16) + 16)) + 80];
  if (e.type === 'line' || e.type === 'arrow') return [Math.min(Number(e.y1), Number(e.y2)), Math.max(Number(e.y1), Number(e.y2))];
  if (e.type === 'steps') {
    const count = e.items?.length ?? 0;
    return e.direction === 'horizontal' ? [Number(e.y) - 20, Number(e.y) + 180] : [Number(e.y), Number(e.y) + Math.max(0, count - 1) * Number(e.gap ?? 150) + 120];
  }
  if (e.type === 'spectrum') return [Number(e.y) - 80, Number(e.y) + 130];
  if (e.type === 'pill') return [Number(e.y), Number(e.y) + Math.max(Number(e.h ?? DEFAULT_PILL_MIN_HEIGHT), Number(e.minHeight ?? DEFAULT_PILL_MIN_HEIGHT), Number(e.fontSize ?? 28) + 28)];
  return null;
}

async function main() {
  const parsed = args(process.argv.slice(2));
  if (parsed.help) return help();
  const note = JSON.parse((await fs.readFile(parsed.json, 'utf8')).replace(/^\uFEFF/, ''));
  const errors = [], warnings = [];
  const pages = Array.isArray(note.pages) ? note.pages : [];
  if (!pages.length) errors.push('pages must contain at least one page');
  const pageIndices = pages.length ? selectedPageIndices(pages, parsed.page) : [];
  const partial = Boolean(parsed.page);

  if (!partial) {
    if (!note.meta?.topic) warnings.push('meta.topic is empty');
    if (!note.meta?.publishTitle) warnings.push('meta.publishTitle is empty');
    if (!String(note.meta?.designPlanVersion ?? '').trim()) warnings.push('meta.designPlanVersion is empty; keep it aligned with design-plan.md');
    if (!String(note.meta?.coverPromise ?? '').trim()) warnings.push('meta.coverPromise is empty; record the confirmed cover promise for manual review');
    if (pages.length < 3) errors.push('pages must contain cover, at least one learning page, and thinking page');
    if (pages[0]?.kind !== 'cover') errors.push('first page must be kind=cover');
    if (pages.at(-1)?.kind !== 'thinking') errors.push('last page must be kind=thinking');
    if (pages.filter(p => p.kind === 'cover').length !== 1) errors.push('exactly one cover page is required');
    if (pages.filter(p => p.kind === 'thinking').length !== 1) errors.push('exactly one thinking page is required');
    if (!pages.some(p => p.kind === 'learning')) errors.push('at least one learning page is required');

  }

  pageIndices.forEach(i => {
    const page = pages[i];
    if (!['cover','learning','thinking'].includes(page.kind)) errors.push(`page ${i + 1}: invalid kind`);
    if (!String(page.title ?? '').trim()) errors.push(`page ${i + 1}: title is required`);
    if (page.kind !== 'cover' && (page.section || page.kicker || page.subtitle)) {
      warnings.push(`page ${i + 1}: learning/thinking label is automatic; extra section/kicker/subtitle are hidden, move necessary context into content elements`);
    }
    const pageBounds = (page.elements ?? []).map(elementVerticalBounds).filter(Boolean).filter(([top, bottom]) => Number.isFinite(top) && Number.isFinite(bottom));
    if (pageBounds.length) {
      const firstContentY = Math.min(...pageBounds.map(([top]) => top));
      const headerGap = firstContentY - estimatedHeaderBottom(page);
      const target = page.kind === 'cover' ? '36–52px' : '32–56px';
      const maximum = page.kind === 'cover' ? 68 : 72;
      if (headerGap > maximum) warnings.push(`page ${i + 1}: header-to-content gap is about ${Math.round(headerGap)}px; tighten it toward ${target} by moving the content group upward`);
    }
    if (page.kind === 'cover') {
      const title = String(page.title ?? '').replace(/\s/g, '');
      const subtitle = String(page.subtitle ?? '').replace(/\s/g, '');
      const elements = Array.isArray(page.elements) ? page.elements : [];
      const largeBareNumber = elements.some(e => e.type === 'text' && /^\s*[0-9一二三四五六七八九十]+\s*$/.test(String(e.text ?? '')) && Number(e.fontSize ?? 36) >= 96);
      if (title.length > 24) warnings.push('page 1: cover title is long; compress it to a clear 1–2 line promise for thumbnail reading');
      if (subtitle.length > 24) warnings.push('page 1: cover subtitle is long; keep only information that does not repeat the title');
      if (largeBareNumber) warnings.push('page 1: a large standalone number dominates the cover; keep it only when the quantity itself is meaningful, not merely the count of steps or categories');
      if (!elements.length) warnings.push('page 1: cover has no content elements beyond the automatic title area; verify this is the confirmed title-led design');
    }
    if (page.kind === 'learning') {
      const elements = Array.isArray(page.elements) ? page.elements : [];
      if (!elements.length) warnings.push(`page ${i + 1}: learning page has no content elements beyond the automatic title area`);
    }
    const elements = Array.isArray(page.elements) ? page.elements : [];
    const manualNumberCircle = elements.some(circle => circle.type === 'circle' && elements.some(text => {
      if (text.type !== 'text' || !/^\s*\d+\s*$/.test(String(text.text ?? ''))) return false;
      const fontSize = Number(text.fontSize ?? 36);
      const textCenterX = Number(text.x ?? 0) + Number(text.w ?? 800) / 2;
      const textCenterY = Number(text.y ?? 0) + fontSize / 2;
      return Math.abs(textCenterX - Number(circle.cx)) <= Number(circle.r) && Math.abs(textCenterY - Number(circle.cy)) <= Number(circle.r);
    }));
    if (manualNumberCircle) warnings.push(`page ${i + 1}: manual circle + numeric text detected; use numberedRow so the number, circle, and row text share a computed center axis`);
    (page.elements ?? []).forEach(e => inspectElement(e, i, errors, warnings));
  });
  for (const i of pageIndices) {
    const file = path.join(parsed.out, filename(pages[i], i));
    try {
      const metadata = await sharp(file).metadata();
      if (metadata.width !== WIDTH || metadata.height !== HEIGHT) errors.push(`${path.basename(file)}: expected ${WIDTH}x${HEIGHT}, got ${metadata.width}x${metadata.height}`);
      if (metadata.format !== 'png') errors.push(`${path.basename(file)}: expected PNG`);
    } catch (error) { errors.push(`${path.basename(file)}: missing or unreadable (${error.message})`); }
  }
  console.log(JSON.stringify({ valid:errors.length === 0, scope:parsed.page ?? 'all', errors, warnings }, null, 2));
  if (errors.length) process.exitCode = 1;
}

main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
