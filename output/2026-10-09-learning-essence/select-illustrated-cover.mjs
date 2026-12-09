import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const out=path.dirname(fileURLToPath(import.meta.url));
const cand=JSON.parse(await fs.readFile(path.resolve(out,'../../.tmp/learning-essence-illustrated-cover-b/note.json'),'utf8'));
const note=JSON.parse(await fs.readFile(path.join(out,'note.json'),'utf8'));
note.pages[0]=cand.pages[0];
note.pages[0].elements[0].src='./assets/user-book-illustration.png';
await fs.writeFile(path.join(out,'note.json'),JSON.stringify(note,null,2));
let build=await fs.readFile(path.join(out,'build.mjs'),'utf8');
build=build.replace(/const cover=\{[\s\S]*?\nconst p1=/,'const cover='+JSON.stringify(note.pages[0],null,2)+';\n\nconst p1=');
const renderWrite="await fs.writeFile(path.join(out, 'tools/render-note.mjs'), render);";
build=build.replace(renderWrite,`render = render.replace("color:page.titleColor ?? PALETTE.ink, maxLines:isCover", "color:page.titleColor ?? PALETTE.ink, align:page.titleAlign ?? 'left', maxLines:isCover");
render = render.replace("color:'#555A54', maxLines:2", "color:'#555A54', align:page.subtitleAlign ?? 'left', maxLines:2");
${renderWrite}`);
await fs.writeFile(path.join(out,'build.mjs'),build);
await fs.appendFile(path.join(out,'design-plan.md'),'\n最终采用 B：标题一行居中，副标题分两行，插画完整居中放大。原尺寸与 270×360 缩略图均已对比，标题易于识别，插画无矩形底图，无文字遮挡，书本与枝叶完整。\n');
const hashes=JSON.parse(await fs.readFile(path.join(out,'cover-revision-preserved-files.json'),'utf8'));
for(const [f,hash] of Object.entries(hashes)){
 const actual=crypto.createHash('sha256').update(await fs.readFile(path.join(out,f))).digest('hex');
 if(actual!==hash) throw new Error('Unexpected change: '+f);
}
const qa=JSON.parse(await fs.readFile(path.join(out,'quality-check.json'),'utf8'));
qa.coverRevision={version:'2026-10-09-user-illustration',selection:'B centered',originalAssetUnmodified:true,alphaChecked:true,originalTitlesPreserved:true,protectedFilesHashVerified:true};
qa.manualReview='Original five inner pages retained byte-for-byte. Cover replaced by user-provided transparent illustration; full-size and thumbnail comparison completed. Original title and subtitle retained. No clipping, text overlap, or filled content blocks.';
await fs.writeFile(path.join(out,'quality-check.json'),JSON.stringify(qa,null,2));
console.log('Selected cover B; all five inner images, content source and publishing text unchanged.');
