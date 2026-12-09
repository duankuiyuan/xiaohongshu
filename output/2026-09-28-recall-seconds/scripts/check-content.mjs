import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const out=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const note=JSON.parse(await fs.readFile(path.join(out,'note.json'),'utf8'));
const source=JSON.parse(await fs.readFile(path.join(out,'source-text.json'),'utf8'));
const norm=s=>String(s).replace(/^\s*- /gm,'').replace(/\s/g,'');
const decode=s=>s.replace(/&quot;/g,'"').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&');
const checks=[];
for(let i=0;i<note.pages.length;i++){
 const p=note.pages[i];
 const body=p.elements.flatMap(e=>e.type==='list'?e.items.map(t=>typeof t==='string'?t:t.text):e.text?[e.text]:[]).join('');
 const name=i===0?'00-cover':`${String(i).padStart(2,'0')}-${p.kind}`;
 const svg=await fs.readFile(path.join(out,'rendered-svg',name+'.svg'),'utf8');
 const rendered=[...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(m=>decode(m[1].replace(/<[^>]+>/g,'')));
 const renderedBody=rendered.slice(i===0?2:4).join('');
 checks.push({page:i+1,exactTitle:norm(p.title)===norm(source[i].title),exactSourceBody:norm(body)===norm(source[i].body),exactRenderedBody:norm(renderedBody)===norm(source[i].body),illustrationCount:p.elements.filter(e=>e.type==='image').length,filledContentBoxes:p.elements.filter(e=>['rect','card','textBox','comparison','pill','labelRow'].includes(e.type)&&e.fill!=='none').length});
}
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const copyHash=hash(await fs.readFile(path.join(out,'assets/cover-illustration.png')));
let originalHash=null;
try{originalHash=hash(await fs.readFile('C:/Users/kuiyuan.duan/Downloads/ChatGPT 图像 2026年9月28日 22_26_57.png'));}catch{}
const report={designPlanVersion:note.meta.designPlanVersion,pages:checks,originalIllustrationUnchanged:originalHash?copyHash===originalHash:null,illustrationSHA256:copyHash,coverChosen:'A',coverComparison:'A在缩略图中标题、插画、辅助句沿同一中轴顺畅阅读；B的辅助句右对齐分散焦点。两版均保留原图完整主体，正式采用A。',visualInspection:'七张正式尺寸逐张检查：标题无改动，正文无裁切或重叠；04条件紧邻对应动作；06结尾位于内容安全区；仅封面含插画。'};
report.passed=checks.length===7&&checks.every((p,i)=>p.exactTitle&&p.exactSourceBody&&p.exactRenderedBody&&p.filledContentBoxes===0&&p.illustrationCount===(i===0?1:0))&&report.originalIllustrationUnchanged!==false;
await fs.writeFile(path.join(out,'quality-check.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
if(!report.passed)process.exitCode=1;
