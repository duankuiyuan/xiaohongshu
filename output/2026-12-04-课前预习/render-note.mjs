import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import os from 'node:os';

const skill = process.env.QINXUE_NOTE_SKILL || path.join(os.homedir(), '.codex', 'skills', 'create-qinxue-mansi-note');
const renderer = pathToFileURL(path.join(skill, 'scripts', 'render-note.mjs')).href;

function replaceRequired(source, before, after) {
  if (!source.includes(before)) throw new Error('The installed note renderer has changed. Check its header layout before rendering.');
  return source.replace(before, after);
}

registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (url !== renderer) return result;
    let source = Buffer.from(result.source).toString('utf8');
    source = replaceRequired(source,
      "const sectionText = page.kind === 'thinking' ? '思考篇' : '学习篇';",
      "const sectionText = page.sectionLabel ?? (page.kind === 'thinking' ? '思考篇' : '学习篇');");
    source = replaceRequired(source,
      "const sectionColor = page.kind === 'thinking' ? PALETTE.blue : PALETTE.sage;",
      "const sectionColor = page.kind === 'thinking' ? '#486477' : '#4F6850';");
    source = replaceRequired(source,
      "y:68, w:240, text:sectionText, fontSize:25, fontWeight:700, color:sectionColor, letterSpacing:3",
      "y:68, w:480, text:sectionText, fontSize:29, fontWeight:750, color:sectionColor, letterSpacing:1.5");
    source = replaceRequired(source,
      "    header.push(textSvg({ x:titleX, y:subtitleY, w:titleW, text:page.subtitle, fontSize:num(page.subtitleSize, 32), fontWeight:400, lineHeight:1.45, color:'#555A54', maxLines:2 }));",
      "    if (page.subtitleEmphasis && page.subtitle.endsWith(page.subtitleEmphasis)) {\n" +
      "      const lead = page.subtitle.slice(0, -page.subtitleEmphasis.length);\n" +
      "      header.push('<text x=\"' + titleX + '\" y=\"' + subtitleY + '\" fill=\"#525C54\" font-family=\"' + FONT + '\" font-size=\"' + num(page.subtitleSize, 32) + '\" dominant-baseline=\"hanging\"><tspan font-weight=\"500\">' + esc(lead) + '</tspan><tspan fill=\"#9B4F31\" font-weight=\"750\">' + esc(page.subtitleEmphasis) + '</tspan></text>');\n" +
      "    } else {\n" +
      "      header.push(textSvg({ x:titleX, y:subtitleY, w:titleW, text:page.subtitle, fontSize:num(page.subtitleSize, 32), fontWeight:400, lineHeight:1.45, color:'#555A54', maxLines:2 }));\n" +
      "    }");
    source = replaceRequired(source,
      '<rect x="48" y="68" width="68" height="68" rx="6" fill="${PALETTE.terracotta}"/>',
      '<rect x="48" y="68" width="68" height="68" rx="6" fill="none" stroke="${PALETTE.terracotta}" stroke-width="3"/>');
    source = replaceRequired(source,
      '<rect x="54" y="74" width="56" height="56" rx="4" fill="none" stroke="${PALETTE.paper}" stroke-width="2" opacity=".86"/>',
      '<rect x="54" y="74" width="56" height="56" rx="4" fill="none" stroke="${PALETTE.terracotta}" stroke-width="1.4" opacity=".86"/>');
    source = replaceRequired(source,
      'x="82" y="87" fill="${PALETTE.paper}"',
      'x="82" y="87" fill="${PALETTE.terracotta}"');
    return { ...result, source };
  }
});

await import(renderer);
