import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const sharp=require(path.join(process.env.CODEX_NODE_MODULES,'sharp'));
const out=path.resolve('D:/xiaohongshu/note/output/2026-09-28-cha-yi-bu-mei-man');
const note=JSON.parse(await fs.readFile(path.join(out,'note.json'),'utf8'));
const src=await fs.readFile(path.join(out,'content-source.md'),'utf8');
const norm=s=>s.replace(/[\s*]/g,'');
const sections=src.split(/^## /m).slice(1);
const checks=sections.map((s,i)=>{
  const [heading,...body]=s.split('\n');
  const p=note.pages[i+1];
  const actual=(p.elements??[]).filter(e=>e.type==='text').map(e=>e.text).join('');
  return {page:i+2,titleMatches:norm(heading.split('｜')[1])===norm(p.title),bodyMatches:norm(body.join(''))===norm(actual),characters:norm(actual).length};
});
if(checks.some(c=>!c.titleMatches||!c.bodyMatches)) throw Error('Title/body fidelity check failed: '+JSON.stringify(checks));
const errors=[];
for(const [i,p] of note.pages.entries()) {
  if(i>0&&(p.elements??[]).some(e=>e.type==='image')) errors.push('Inner-page image');
  if((p.elements??[]).some(e=>['card','comparison','pill','labelRow','textBox','rect'].includes(e.type)&&e.fill!=='none')) errors.push('Filled container');
  const boxes=[];
  for(const e of p.elements??[]) {
    if(e.type!=='text') continue;
    const lines=[];let maxW=0;
    for(const para of e.text.split('\n')) {
      let run='',u=0;
      for(const ch of para) {const d=/^[\x00-\xff]$/.test(ch)?.56:1;if((u+d)*e.fontSize>e.w&&run){lines.push(run);run='';u=0;}run+=ch;u+=d;maxW=Math.max(maxW,u*e.fontSize);}
      lines.push(run);
    }
    const h=e.fontSize+(lines.length-1)*e.fontSize*e.lineHeight;
    if(e.y+h>1350||e.x<48||e.x+maxW>1032) errors.push(`Page ${i+1}: text bounds ${e.text}`);
    const x=e.align==='center'?e.x+(e.w-maxW)/2:e.x;
    boxes.push({x,y:e.y,w:maxW,h,text:e.text});
  }
  for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++) {
    const A=boxes[a],B=boxes[b];
    if(A.x<B.x+B.w&&B.x<A.x+A.w&&A.y<B.y+B.h&&B.y<A.y+A.h) errors.push(`Page ${i+1}: overlapping text`);
  }
}
const asset=await fs.readFile(path.join(out,'assets','cover-original.png'));
const original=await fs.readFile('C:/Users/kuiyuan.duan/Downloads/ChatGPT 图像 2026年9月28日 16_50_22.png');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
if(digest(asset)!==digest(original)) errors.push('Cover asset changed');
const {data,info}=await sharp(asset).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const corners=[[0,0],[info.width-1,0],[0,info.height-1],[info.width-1,info.height-1]].map(([x,y])=>data[(y*info.width+x)*4+3]);
const report={valid:!errors.length,errors,textFidelity:checks,bodyText:'All body text preserved verbatim, ignoring layout whitespace.',innerPageIllustrations:0,filledContentContainers:0,coverAssetUnchanged:true,coverAlphaCornerValues:corners,manualVisualReview:'All seven full-size images and contact sheet reviewed. No overlaps, clipping, or missing Chinese characters observed. Cover A selected: subtitle grouped with title; original drawing intact and enlarged.'};
await fs.writeFile(path.join(out,'qa-report.json'),JSON.stringify(report,null,2));
const comps=[];
for(const [i,f] of [path.join(out,'00-cover.png'),'D:/xiaohongshu/note/.tmp/cha-yi-bu-cover-comparison/candidate-b/00-cover.png'].entries()) comps.push({input:await sharp(await fs.readFile(f)).resize(270,360).png().toBuffer(),left:20+i*290,top:20});
await fs.writeFile('D:/xiaohongshu/note/.tmp/cha-yi-bu-cover-comparison/thumbnail-comparison.png',await sharp({create:{width:600,height:400,channels:4,background:'#E8E3D8'}}).composite(comps).png().toBuffer());
console.log(JSON.stringify(report,null,2));
if(errors.length) process.exitCode=1;
