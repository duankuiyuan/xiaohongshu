#!/usr/bin/env node
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fontCacheDir = path.join(process.env.TEMP || os.tmpdir(), 'qinxue-mansi-font-cache');
fsSync.mkdirSync(fontCacheDir, { recursive: true });
process.env.XDG_CACHE_HOME = fontCacheDir;
const fontConfigPath = path.join(fontCacheDir, 'fonts.conf');
if (!fsSync.existsSync(fontConfigPath)) {
  const cacheXml = fontCacheDir.replaceAll('\\', '/');
  fsSync.writeFileSync(fontConfigPath, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><cachedir>${cacheXml}</cachedir></fontconfig>`, 'utf8');
}
process.env.FONTCONFIG_FILE = fontConfigPath;
process.env.FONTCONFIG_PATH = fontCacheDir;
const sharp = loadSharp();
const SKILL_DIR = process.env.QINXUE_NOTE_SKILL_DIR ?? path.join(os.homedir(), '.codex', 'skills', 'create-qinxue-mansi-note');
const WIDTH = 1080;
const HEIGHT = 1440;
const DEFAULT_PILL_MIN_HEIGHT = 60;
const DEFAULT_TEXT_BOX_MIN_HEIGHT = 68;
const PALETTE = {
  ink: '#252724', paper: '#F4F0E6', sage: '#879B82',
  blue: '#718395', terracotta: '#B97855', ochre: '#D9C9A5'
};
const FONT = "'Noto Sans SC','Microsoft YaHei','PingFang SC',sans-serif";
const STAMP_FONT = "'STKaiti','KaiTi','Noto Serif SC',serif";

function loadSharp() {
  const candidates = [
    process.env.CODEX_NODE_MODULES && path.join(process.env.CODEX_NODE_MODULES, 'sharp'),
    'sharp'
  ].filter(Boolean);
  for (const candidate of candidates) {
    try { return require(candidate); } catch { /* try next */ }
  }
  throw new Error('Cannot load sharp. Set CODEX_NODE_MODULES to the bundled Node.js packages directory.');
}

function help() {
  console.log('Usage: node render-note.mjs <note.json> --out <output-directory> [--page <cover|1-based-index>]');
}

function parseArgs(argv) {
  if (argv.includes('--help') || argv.includes('-h')) return { help: true };
  const jsonPath = argv[0];
  const outAt = argv.indexOf('--out');
  if (!jsonPath || outAt < 0 || !argv[outAt + 1]) throw new Error('Expected <note.json> and --out <directory>.');
  const pageAt = argv.indexOf('--page');
  if (pageAt >= 0 && !argv[pageAt + 1]) throw new Error('Expected --page <cover|1-based-index>.');
  return { jsonPath: path.resolve(jsonPath), outDir: path.resolve(argv[outAt + 1]), page:pageAt >= 0 ? argv[pageAt + 1] : null };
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

function esc(value = '') {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function num(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function approxUnits(text) {
  return [...String(text)].reduce((sum, ch) => sum + (/^[\x00-\xff]$/.test(ch) ? 0.56 : 1), 0);
}

function wrap(text, width, fontSize, maxLines = Infinity) {
  const paragraphs = String(text ?? '').split(/\r?\n/);
  const maxUnits = Math.max(1, width / fontSize);
  const lines = [];
  for (const paragraph of paragraphs) {
    if (!paragraph) { lines.push(''); continue; }
    let line = '';
    for (const ch of [...paragraph]) {
      if (approxUnits(line + ch) > maxUnits && line) {
        lines.push(line);
        line = ch;
      } else {
        line += ch;
      }
    }
    if (line) lines.push(line);
  }
  if (lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    clipped[maxLines - 1] = clipped[maxLines - 1].replace(/[，。；、：！？,.!?;:]*$/, '') + '…';
    return clipped;
  }
  return lines;
}

function textBlockHeight(text, width, fontSize, lineHeight = 1.45, maxLines = Infinity) {
  const lines = wrap(text, width, fontSize, maxLines);
  return fontSize + Math.max(0, lines.length - 1) * fontSize * lineHeight;
}

function verticallyCenteredTextY({ y, h, text, w, fontSize, lineHeight = 1.45, maxLines = Infinity }) {
  return y + Math.max(0, (h - textBlockHeight(text, w, fontSize, lineHeight, maxLines)) / 2);
}

function textSvg({ x, y, w = 800, text = '', fontSize = 36, fontWeight = 400, lineHeight = 1.45,
  color = PALETTE.ink, align = 'left', opacity = 1, maxLines = Infinity, letterSpacing = 0 }) {
  const lines = wrap(text, w, fontSize, maxLines);
  const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
  const tx = align === 'center' ? x + w / 2 : align === 'right' ? x + w : x;
  const spans = lines.map((line, index) => `<tspan x="${tx}" dy="${index ? fontSize * lineHeight : 0}">${esc(line)}</tspan>`).join('');
  return `<text x="${tx}" y="${y}" fill="${color}" opacity="${opacity}" font-family="${FONT}" font-size="${fontSize}" font-weight="${fontWeight}" letter-spacing="${letterSpacing}" text-anchor="${anchor}" dominant-baseline="hanging">${spans}</text>`;
}

function roundedRect(e) {
  return `<rect x="${num(e.x)}" y="${num(e.y)}" width="${num(e.w)}" height="${num(e.h)}" rx="${num(e.radius, 0)}" fill="${e.fill ?? 'none'}" fill-opacity="${num(e.fillOpacity, 1)}" stroke="${e.stroke ?? 'none'}" stroke-opacity="${num(e.strokeOpacity, 1)}" stroke-width="${num(e.strokeWidth, 0)}" stroke-dasharray="${esc(e.strokeDasharray ?? 'none')}" opacity="${num(e.opacity, 1)}"/>`;
}

function arrowSvg(e) {
  const x = num(e.x2), y = num(e.y2), x1 = num(e.x1), y1 = num(e.y1);
  const length = Math.hypot(x - x1, y - y1);
  if (!length) return '';
  const ux = (x - x1) / length, uy = (y - y1) / length;
  const thickness = num(e.strokeWidth, 3), size = Math.min(13, length * 0.48);
  const baseX = x - ux * size, baseY = y - uy * size, wing = size * 0.44;
  const stroke = e.stroke ?? PALETTE.sage;
  const points = [baseX - uy * wing, baseY + ux * wing, x, y, baseX + uy * wing, baseY - ux * wing].join(' ');
  return '<g fill="none" stroke="' + stroke + '" stroke-width="' + thickness +
    '" stroke-linecap="round" stroke-linejoin="round" opacity="' + num(e.opacity, 1) +
    '"><line x1="' + x1 + '" y1="' + y1 + '" x2="' + x + '" y2="' + y +
    '" stroke-dasharray="' + esc(e.strokeDasharray ?? 'none') + '"/><polyline points="' + points + '"/></g>';
}

function elementSvg(e, noteDir) {
  const opacity = num(e.opacity, 1);
  switch (e.type) {
    case 'text': return textSvg(e);
    case 'rect': return roundedRect(e);
    case 'circle': return `<circle cx="${num(e.cx)}" cy="${num(e.cy)}" r="${num(e.r)}" fill="${e.fill ?? 'none'}" stroke="${e.stroke ?? 'none'}" stroke-width="${num(e.strokeWidth)}" stroke-dasharray="${esc(e.strokeDasharray ?? 'none')}" opacity="${opacity}"/>`;
    case 'line': return `<line x1="${num(e.x1)}" y1="${num(e.y1)}" x2="${num(e.x2)}" y2="${num(e.y2)}" stroke="${e.stroke ?? PALETTE.blue}" stroke-width="${num(e.strokeWidth, 3)}" stroke-dasharray="${esc(e.strokeDasharray ?? 'none')}" stroke-linecap="round" opacity="${opacity}"/>`;
    case 'arrow': return arrowSvg(e);
    case 'path': return `<path d="${esc(e.d)}" fill="${e.fill ?? 'none'}" stroke="${e.stroke ?? PALETTE.blue}" stroke-width="${num(e.strokeWidth, 3)}" stroke-dasharray="${esc(e.strokeDasharray ?? 'none')}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
    case 'pill': {
      const fs = num(e.fontSize, 28);
      const w = num(e.w, Math.max(110, approxUnits(e.text) * fs + 48));
      const minHeight = num(e.minHeight, DEFAULT_PILL_MIN_HEIGHT);
      const h = Math.max(num(e.h, minHeight), minHeight, fs + 28);
      const textY = verticallyCenteredTextY({ y:num(e.y), h, text:e.text, w, fontSize:fs, lineHeight:1, maxLines:1 });
      return `<g opacity="${opacity}">${roundedRect({ x:e.x, y:e.y, w, h, radius:num(e.radius, h / 2), fill:e.fill ?? PALETTE.sage, stroke:e.stroke, strokeWidth:e.strokeWidth })}${textSvg({ x:num(e.x), y:textY, w, text:e.text, fontSize:fs, fontWeight:num(e.fontWeight, 600), lineHeight:1, color:e.color ?? PALETTE.paper, align:'center', maxLines:1 })}</g>`;
    }
    case 'textBox': return textBoxSvg(e);
    case 'labelRow': return labelRowSvg(e);
    case 'relationRow': return relationRowSvg(e);
    case 'numberedRow': return numberedRowSvg(e);
    case 'list': return listSvg(e);
    case 'node': {
      const cx = num(e.cx), cy = num(e.cy), r = num(e.r, 16);
      return `<g opacity="${opacity}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${e.fill ?? PALETTE.terracotta}" stroke="${e.stroke ?? PALETTE.paper}" stroke-width="${num(e.strokeWidth, 5)}"/>${e.label ? textSvg({ x:num(e.labelX, cx - 90), y:num(e.labelY, cy + r + 16), w:num(e.labelW, 180), text:e.label, fontSize:num(e.fontSize, 28), fontWeight:500, align:e.align ?? 'center', maxLines:2 }) : ''}</g>`;
    }
    case 'card': return cardSvg(e);
    case 'steps': return stepsSvg(e);
    case 'comparison': return comparisonSvg(e);
    case 'spectrum': return spectrumSvg(e);
    case 'image': return imageSvg(e, noteDir);
    default: throw new Error(`Unsupported element type: ${e.type}`);
  }
}

function textBoxSvg(e) {
  const x = num(e.x), y = num(e.y), w = num(e.w, 800);
  const fontSize = num(e.fontSize, 34), lineHeight = num(e.lineHeight, 1.42);
  const paddingX = num(e.paddingX, 18), paddingY = num(e.paddingY, 10);
  const textWidth = Math.max(1, w - paddingX * 2);
  const maxLines = num(e.maxLines, Infinity);
  const minHeight = num(e.minHeight, DEFAULT_TEXT_BOX_MIN_HEIGHT);
  const contentHeight = textBlockHeight(e.text ?? '', textWidth, fontSize, lineHeight, maxLines);
  const h = Math.max(num(e.h, minHeight), minHeight, contentHeight + paddingY * 2);
  const textY = verticallyCenteredTextY({ y, h, text:e.text ?? '', w:textWidth, fontSize, lineHeight, maxLines });
  const radius = num(e.radius, 26);
  return `<g opacity="${num(e.opacity, 1)}">${roundedRect({ x, y, w, h, radius, fill:e.fill ?? '#F7F3EA', fillOpacity:num(e.fillOpacity, 1), stroke:e.stroke ?? 'none', strokeOpacity:num(e.strokeOpacity, 1), strokeWidth:num(e.strokeWidth, 0), strokeDasharray:e.strokeDasharray })}${textSvg({ x:x + paddingX, y:textY, w:textWidth, text:e.text ?? '', fontSize, fontWeight:num(e.fontWeight, 650), lineHeight, color:e.color ?? PALETTE.ink, align:e.align ?? 'center', maxLines })}</g>`;
}

function labelRowSvg(e) {
  const x = num(e.x), y = num(e.y), w = num(e.w, 840);
  const gap = num(e.gap, 36), labelW = num(e.labelW, 240);
  const labelFontSize = num(e.labelFontSize, 28), fontSize = num(e.fontSize, 34);
  const lineHeight = num(e.lineHeight, 1.4), maxLines = num(e.maxLines, 2);
  const labelH = Math.max(num(e.labelH, e.h ?? 76), DEFAULT_PILL_MIN_HEIGHT, labelFontSize + 28);
  const textW = Math.max(1, w - labelW - gap);
  const textHeight = textBlockHeight(e.text ?? '', textW, fontSize, lineHeight, maxLines);
  const rowH = Math.max(num(e.h, labelH), labelH, textHeight);
  const labelY = y + (rowH - labelH) / 2;
  const labelTextY = verticallyCenteredTextY({ y:labelY, h:labelH, text:e.label ?? '', w:labelW, fontSize:labelFontSize, lineHeight:1, maxLines:1 });
  const textY = verticallyCenteredTextY({ y, h:rowH, text:e.text ?? '', w:textW, fontSize, lineHeight, maxLines });
  return `<g opacity="${num(e.opacity, 1)}">${roundedRect({ x, y:labelY, w:labelW, h:labelH, radius:num(e.radius, labelH / 2), fill:e.labelFill ?? PALETTE.sage, fillOpacity:num(e.labelFillOpacity, 1), stroke:e.labelStroke, strokeWidth:e.labelStrokeWidth })}${textSvg({ x, y:labelTextY, w:labelW, text:e.label ?? '', fontSize:labelFontSize, fontWeight:num(e.labelFontWeight, 650), lineHeight:1, color:e.labelColor ?? PALETTE.paper, align:'center', maxLines:1 })}${textSvg({ x:x + labelW + gap, y:textY, w:textW, text:e.text ?? '', fontSize, fontWeight:num(e.fontWeight, 700), lineHeight, color:e.color ?? PALETTE.ink, align:e.align ?? 'left', maxLines })}</g>`;
}

function relationRowSvg(e) {
  const items = Array.isArray(e.items) ? e.items : [];
  if (items.length < 2) return '';
  const x = num(e.x), y = num(e.y), w = num(e.w, 920);
  const arrowCount = items.length - 1;
  const rawArrows = Array.isArray(e.arrows) ? e.arrows : [];
  const arrows = Array.from({ length:arrowCount }, (_, index) => ({ ...(e.arrow ?? {}), ...(rawArrows[index] ?? {}) }));
  const gapWidths = arrows.map(arrow => num(arrow.w, num(e.gap, 96)));
  const explicitWidths = items.map(item => Number.isFinite(Number(item.w)) ? Number(item.w) : null);
  const explicitTotal = explicitWidths.reduce((sum, width) => sum + (width ?? 0), 0);
  const gapTotal = gapWidths.reduce((sum, width) => sum + width, 0);
  const flexibleCount = explicitWidths.filter(width => width === null).length;
  const flexibleWidth = flexibleCount ? Math.max(1, (w - explicitTotal - gapTotal) / flexibleCount) : 0;
  const itemWidths = explicitWidths.map(width => width ?? flexibleWidth);
  const groupWidth = itemWidths.reduce((sum, width) => sum + width, 0) + gapTotal;
  const startX = x + Math.max(0, (w - groupWidth) / 2);
  const textData = items.map((item, index) => {
    const fontSize = num(item.fontSize, num(e.fontSize, 34));
    const lineHeight = num(item.lineHeight, num(e.lineHeight, 1.4));
    const maxLines = num(item.maxLines, num(e.maxLines, 3));
    const itemW = itemWidths[index];
    return { item, itemW, fontSize, lineHeight, maxLines, height:textBlockHeight(item.text ?? '', itemW, fontSize, lineHeight, maxLines) };
  });
  const rowH = Math.max(num(e.h, 0), ...textData.map(data => data.height));
  const centerY = y + rowH / 2;
  const parts = [];
  let cursorX = startX;
  textData.forEach((data, index) => {
    const { item, itemW, fontSize, lineHeight, maxLines } = data;
    const textY = verticallyCenteredTextY({ y, h:rowH, text:item.text ?? '', w:itemW, fontSize, lineHeight, maxLines });
    parts.push(textSvg({ x:cursorX, y:textY, w:itemW, text:item.text ?? '', fontSize, fontWeight:num(item.fontWeight, num(e.fontWeight, 700)), lineHeight, color:item.color ?? e.color ?? PALETTE.ink, align:item.align ?? e.align ?? 'center', maxLines, letterSpacing:num(item.letterSpacing, num(e.letterSpacing, 0)) }));
    cursorX += itemW;
    if (index < arrowCount) {
      const arrow = arrows[index], gapW = gapWidths[index];
      const requestedPadding = num(arrow.paddingX, num(e.arrowPaddingX, 14));
      const paddingX = Math.max(0, Math.min(requestedPadding, Math.max(0, (gapW - 4) / 2)));
      parts.push(arrowSvg({ x1:cursorX + paddingX, y1:centerY, x2:cursorX + gapW - paddingX, y2:centerY, stroke:arrow.stroke ?? e.arrowStroke ?? PALETTE.sage, strokeWidth:num(arrow.strokeWidth, num(e.arrowStrokeWidth, 4)), strokeDasharray:arrow.strokeDasharray ?? e.arrowStrokeDasharray, opacity:num(arrow.opacity, 1) }));
      cursorX += gapW;
    }
  });
  return `<g opacity="${num(e.opacity, 1)}">${parts.join('')}</g>`;
}

function numberedRowSvg(e) {
  const x = num(e.x), y = num(e.y), w = num(e.w, 840);
  const numberFontSize = num(e.numberFontSize, 28), fontSize = num(e.fontSize, 34);
  const lineHeight = num(e.lineHeight, 1.4), maxLines = num(e.maxLines, 2);
  const diameter = Math.max(num(e.diameter, 56), numberFontSize + 28);
  const gap = num(e.gap, 24), textW = Math.max(1, w - diameter - gap);
  const textHeight = textBlockHeight(e.text ?? '', textW, fontSize, lineHeight, maxLines);
  const rowH = Math.max(num(e.h, diameter), diameter, textHeight);
  const circleCy = y + rowH / 2;
  const circleY = circleCy - diameter / 2;
  const numberTextY = verticallyCenteredTextY({ y:circleY, h:diameter, text:e.number ?? '', w:diameter, fontSize:numberFontSize, lineHeight:1, maxLines:1 });
  const textY = verticallyCenteredTextY({ y, h:rowH, text:e.text ?? '', w:textW, fontSize, lineHeight, maxLines });
  const accent = e.accent ?? e.stroke ?? PALETTE.sage;
  return `<g opacity="${num(e.opacity, 1)}"><circle cx="${x + diameter / 2}" cy="${circleCy}" r="${diameter / 2}" fill="${e.fill ?? 'none'}" stroke="${e.stroke ?? accent}" stroke-width="${num(e.strokeWidth, 3)}"/><text x="${x + diameter / 2}" y="${numberTextY}" fill="${e.numberColor ?? accent}" font-family="${FONT}" font-size="${numberFontSize}" font-weight="${num(e.numberFontWeight, 780)}" text-anchor="middle" dominant-baseline="hanging">${esc(e.number ?? '')}</text>${textSvg({ x:x + diameter + gap, y:textY, w:textW, text:e.text ?? '', fontSize, fontWeight:num(e.fontWeight, 700), lineHeight, color:e.color ?? PALETTE.ink, align:e.align ?? 'left', maxLines })}</g>`;
}

function listSvg(e) {
  const items = Array.isArray(e.items) ? e.items : [];
  const x = num(e.x), y = num(e.y), w = num(e.w, 800);
  const fontSize = num(e.fontSize, 32), lineHeight = num(e.lineHeight, 1.4);
  const bulletRadius = num(e.bulletRadius, 7), bulletGap = num(e.bulletGap, 28), rowGap = num(e.rowGap, 24);
  const textX = x + bulletRadius * 2 + bulletGap;
  const textWidth = Math.max(1, w - (textX - x));
  let cursorY = y;
  const rows = items.map(item => {
    const data = typeof item === 'string' ? { text:item } : item ?? {};
    const maxLines = num(data.maxLines ?? e.maxLines, 3);
    const height = textBlockHeight(data.text ?? '', textWidth, fontSize, lineHeight, maxLines);
    const bulletOffset = (data.bulletAlign ?? e.bulletAlign) === 'block' ? height / 2 : fontSize / 2;
    const bulletCy = cursorY + bulletOffset;
    const row = `<circle cx="${x + bulletRadius}" cy="${bulletCy}" r="${bulletRadius}" fill="${data.bulletColor ?? e.bulletColor ?? PALETTE.sage}"/>${textSvg({ x:textX, y:cursorY, w:textWidth, text:data.text ?? '', fontSize, fontWeight:num(data.fontWeight, e.fontWeight ?? 400), lineHeight, color:data.color ?? e.color ?? PALETTE.ink, maxLines })}`;
    cursorY += height + rowGap;
    return row;
  }).join('');
  return `<g opacity="${num(e.opacity, 1)}">${rows}</g>`;
}

function cardSvg(e) {
  const x = num(e.x), y = num(e.y), w = num(e.w), h = num(e.h);
  const accent = e.accent ?? PALETTE.sage;
  const bg = e.fill ?? '#F7F3EA';
  const radius = num(e.radius, 24);
  const shadow = e.shadow === false ? '' : roundedRect({ x:x + 2, y:y + 9, w, h, radius, fill:'#252724', opacity:.065 });
  return `<g opacity="${num(e.opacity, 1)}">${shadow}${roundedRect({ x, y, w, h, radius, fill:bg, stroke:accent, strokeWidth:num(e.strokeWidth, 1.5) })}<rect x="${x}" y="${y + 18}" width="9" height="${Math.max(0, h - 36)}" rx="5" fill="${accent}"/>${textSvg({ x:x + 38, y:y + 32, w:w - 72, text:e.title ?? '', fontSize:num(e.titleSize, 38), fontWeight:700, lineHeight:1.25, maxLines:2 })}${textSvg({ x:x + 38, y:y + 112, w:w - 72, text:e.body ?? '', fontSize:num(e.bodySize, 30), fontWeight:400, lineHeight:1.5, color:e.bodyColor ?? '#4C504B', maxLines:5 })}</g>`;
}

function stepsSvg(e) {
  const items = Array.isArray(e.items) ? e.items : [];
  const x = num(e.x), y = num(e.y), w = num(e.w, 800);
  const vertical = e.direction !== 'horizontal';
  const color = e.color ?? PALETTE.sage;
  if (vertical) {
    const gap = num(e.gap, 150);
    const labelSize = num(e.fontSize, 34);
    const nodeOffset = labelSize / 2;
    const line = items.length > 1 ? `<line x1="${x + 30}" y1="${y + nodeOffset}" x2="${x + 30}" y2="${y + (items.length - 1) * gap + nodeOffset}" stroke="${color}" stroke-width="4" opacity=".45"/>` : '';
    const nodes = items.map((item, i) => {
      const yy = y + i * gap;
      const label = typeof item === 'string' ? item : item.title;
      const body = typeof item === 'string' ? '' : item.body;
      const nodeCy = yy + nodeOffset;
      return `<circle cx="${x + 30}" cy="${nodeCy}" r="20" fill="${i === items.length - 1 ? PALETTE.terracotta : color}" stroke="${PALETTE.paper}" stroke-width="6"/><text x="${x + 30}" y="${nodeCy}" fill="white" font-family="${FONT}" font-size="20" font-weight="700" text-anchor="middle" dominant-baseline="central">${i + 1}</text>${textSvg({ x:x + 86, y:yy, w:w - 86, text:label, fontSize:labelSize, fontWeight:650, maxLines:2 })}${body ? textSvg({ x:x + 86, y:yy + 54, w:w - 86, text:body, fontSize:28, color:'#565A55', maxLines:2 }) : ''}`;
    }).join('');
    return `<g opacity="${num(e.opacity, 1)}">${line}${nodes}</g>`;
  }
  const gap = w / Math.max(items.length - 1, 1);
  const line = `<line x1="${x + 30}" y1="${y + 30}" x2="${x + w - 30}" y2="${y + 30}" stroke="${color}" stroke-width="4" opacity=".45"/>`;
  return `<g opacity="${num(e.opacity, 1)}">${line}${items.map((item, i) => {
    const cx = x + i * gap;
    const label = typeof item === 'string' ? item : item.title;
    return `<circle cx="${cx}" cy="${y + 30}" r="20" fill="${i === items.length - 1 ? PALETTE.terracotta : color}" stroke="${PALETTE.paper}" stroke-width="6"/>${textSvg({ x:cx - 80, y:y + 72, w:160, text:label, fontSize:28, fontWeight:600, align:'center', maxLines:3 })}`;
  }).join('')}</g>`;
}

function comparisonSvg(e) {
  const x = num(e.x), y = num(e.y), w = num(e.w, 880), h = num(e.h, 540), gap = 28;
  const colW = (w - gap) / 2;
  const side = (data, sx, accent) => {
    const items = Array.isArray(data?.items) ? data.items : [];
    const itemSize = num(e.itemSize, 30);
    return `<g>${roundedRect({ x:sx + 2, y:y + 9, w:colW, h, radius:28, fill:'#252724', opacity:.055 })}${roundedRect({ x:sx, y, w:colW, h, radius:28, fill:'#F7F3EA', stroke:accent, strokeWidth:1.5 })}<rect x="${sx + 24}" y="${y}" width="${colW - 48}" height="9" rx="5" fill="${accent}"/>${textSvg({ x:sx + 34, y:y + 40, w:colW - 68, text:data?.title ?? '', fontSize:40, fontWeight:700, color:accent, maxLines:2 })}${items.map((item, i) => { const textY = y + 132 + i * 88; return `<circle cx="${sx + 48}" cy="${textY + itemSize / 2}" r="7" fill="${accent}"/>${textSvg({ x:sx + 72, y:textY, w:colW - 108, text:item, fontSize:itemSize, lineHeight:1.35, maxLines:2 })}`; }).join('')}</g>`;
  };
  return `<g opacity="${num(e.opacity, 1)}">${side(e.left, x, e.leftColor ?? PALETTE.blue)}${side(e.right, x + colW + gap, e.rightColor ?? PALETTE.sage)}</g>`;
}

function spectrumSvg(e) {
  const x = num(e.x), y = num(e.y), w = num(e.w, 800);
  const id = `grad-${Math.random().toString(36).slice(2)}`;
  const markers = Array.isArray(e.markers) ? e.markers : [];
  return `<g opacity="${num(e.opacity, 1)}"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${e.leftColor ?? PALETTE.ochre}"/><stop offset="1" stop-color="${e.rightColor ?? PALETTE.blue}"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="url(#${id})"/>${textSvg({ x, y:y + 48, w:w / 2, text:e.leftLabel ?? '', fontSize:28, fontWeight:500, maxLines:2 })}${textSvg({ x:x + w / 2, y:y + 48, w:w / 2, text:e.rightLabel ?? '', fontSize:28, fontWeight:500, align:'right', maxLines:2 })}${markers.map(m => { const mx = x + Math.max(0, Math.min(1, num(m.at))) * w; return `<line x1="${mx}" y1="${y - 18}" x2="${mx}" y2="${y + 36}" stroke="${PALETTE.ink}" stroke-width="2"/><circle cx="${mx}" cy="${y + 9}" r="10" fill="${m.color ?? PALETTE.terracotta}"/>${textSvg({ x:mx - 80, y:y - 72, w:160, text:m.label ?? '', fontSize:26, fontWeight:600, align:'center', maxLines:2 })}`; }).join('')}</g>`;
}

async function imageSvg(e, noteDir) {
  const src = path.resolve(noteDir, e.src);
  const data = await fs.readFile(src);
  const mime = path.extname(src).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  const id = `clip-${Math.random().toString(36).slice(2)}`;
  const fit = e.fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice';
  return `<g opacity="${num(e.opacity, 1)}"><defs><clipPath id="${id}"><rect x="${num(e.x)}" y="${num(e.y)}" width="${num(e.w)}" height="${num(e.h)}" rx="${num(e.radius, 0)}"/></clipPath></defs><image href="data:${mime};base64,${data.toString('base64')}" x="${num(e.x)}" y="${num(e.y)}" width="${num(e.w)}" height="${num(e.h)}" preserveAspectRatio="${fit}" clip-path="url(#${id})"/></g>`;
}

function coverStamp(outline) {
  const ink = outline ? PALETTE.terracotta : PALETTE.paper;
  return `<g transform="rotate(-3 82 102)" opacity=".96">
    <rect x="48" y="68" width="68" height="68" rx="6" fill="${outline ? 'none' : PALETTE.terracotta}" stroke="${outline ? ink : 'none'}" stroke-width="2.4"/>
    <rect x="54" y="74" width="56" height="56" rx="4" fill="none" stroke="${ink}" stroke-width="2" opacity=".86"/>
    <text x="82" y="87" fill="${ink}" font-family="${STAMP_FONT}" font-size="19" font-weight="700" text-anchor="middle" dominant-baseline="central">
      <tspan x="82" dy="0">勤学</tspan><tspan x="82" dy="23">慢思</tspan>
    </text>
  </g>`;
}

function autoHeader(page, index, total) {
  const isCover = page.kind === 'cover';
  const titleX = num(page.titleX, 48);
  const titleY = isCover ? 156 : 124;
  const titleW = WIDTH - titleX * 2;
  const titleSize = num(page.titleSize, isCover ? 76 : 54);
  const header = [];
  if (isCover) header.push(coverStamp(page.outlineStamp));
  if (!isCover) {
    const sectionText = page.kind === 'thinking' ? '思考篇' : (page.learningNumber ? '学习篇 ' + page.learningNumber : '学习篇');
    const sectionColor = page.sectionColor ?? (page.kind === 'thinking' ? PALETTE.blue : PALETTE.sage);
    header.push(textSvg({ x:titleX, y:68, w:240, text:sectionText, fontSize:27, fontWeight:700, color:sectionColor, letterSpacing:3, maxLines:1 }));
  }
  header.push(textSvg({ x:titleX, y:titleY, w:titleW, text:page.title ?? '', fontSize:titleSize, fontWeight:750, lineHeight:1.25, align:page.titleAlign, color:page.titleColor ?? PALETTE.ink, maxLines:isCover ? 4 : 3 }));
  if (isCover && page.subtitle) {
    const titleLines = wrap(page.title ?? '', titleW, titleSize, 4).length;
    const subtitleY = num(page.subtitleY, titleY + titleLines * titleSize * 1.25 + 34);
    header.push(textSvg({ x:titleX, y:subtitleY, w:titleW, text:page.subtitle, fontSize:num(page.subtitleSize, 32), fontWeight:400, lineHeight:1.45, align:page.titleAlign, color:page.subtitleColor ?? '#555A54', maxLines:2 }));
  }
  if (!isCover) {
    const footer = page.footer ?? '勤学慢思';
    header.push(`<line x1="48" y1="1370" x2="1032" y2="1370" stroke="${PALETTE.ink}" stroke-width="1" opacity=".22"/>`);
    header.push(textSvg({ x:48, y:1392, w:500, text:footer, fontSize:22, fontWeight:500, color:'#6C706A', maxLines:1 }));
    if (page.footerSection) header.push(textSvg({ x:402, y:1392, w:630, text:page.footerSection, fontSize:22, fontWeight:500, color:'#5D6C72', align:'right', maxLines:1 }));
    if (page.footerPageNumber !== false) header.push(textSvg({ x:884, y:1392, w:148, text:`${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, fontSize:22, fontWeight:500, color:'#6C706A', align:'right', maxLines:1 }));
  }
  return header.join('');
}

function pageBackground(kind) {
  const name = kind === 'cover' ? 'title-page-background.png' : kind === 'thinking' ? 'thinking-page-background.png' : 'learning-page-background.png';
  return path.join(SKILL_DIR, 'assets', 'backgrounds', name);
}

function outputName(page, index) {
  if (page.kind === 'cover') return '00-cover.png';
  if (page.kind === 'thinking') return `${String(index).padStart(2, '0')}-thinking.png`;
  return `${String(index).padStart(2, '0')}-learning.png`;
}

function backgroundTint(page) {
  if (!page.paperTint) return '';
  return '<rect x="0" y="0" width="' + WIDTH + '" height="' + HEIGHT +
    '" fill="' + esc(page.paperTint) + '" opacity="' + num(page.paperTintOpacity, 0.8) + '"/>';
}

async function renderPage(page, index, total, noteDir, outDir) {
  const elementFragments = [];
  for (const element of page.elements ?? []) elementFragments.push(await elementSvg(element, noteDir));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${backgroundTint(page)}${autoHeader(page, index, total)}${elementFragments.join('')}</svg>`;
  const filename = outputName(page, index);
  await sharp(pageBackground(page.kind)).resize(WIDTH, HEIGHT).composite([{ input: Buffer.from(svg) }]).png().toFile(path.join(outDir, filename));
  return filename;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) return help();
  const raw = await fs.readFile(args.jsonPath, 'utf8');
  const note = JSON.parse(raw.replace(/^\uFEFF/, ''));
  if (!Array.isArray(note.pages) || !note.pages.length) throw new Error('note.json must contain a non-empty pages array.');
  await fs.mkdir(args.outDir, { recursive: true });
  const noteDir = path.dirname(args.jsonPath);
  const files = [];
  const indices = selectedPageIndices(note.pages, args.page);
  for (const i of indices) files.push(await renderPage(note.pages[i], i, note.pages.length, noteDir, args.outDir));
  console.log(JSON.stringify({ outDir: args.outDir, scope:args.page ?? 'all', files }, null, 2));
}

main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
