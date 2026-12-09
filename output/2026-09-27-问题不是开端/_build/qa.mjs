import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const sharp=require(path.join(process.env.CODEX_NODE_MODULES,'sharp'));
const out=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const scratch=path.resolve(out,'../../.tmp/problem-before-cover');
const note=JSON.parse(await fs.readFile(path.join(out,'note.json'),'utf8'));
const source=await fs.readFile(path.join(out,'content-source.md'),'utf8');
const normalize=t=>t.replace(/[\s*>→]/g,'');
const titles=['问题不是开端','我们太习惯“从问题开始”','问题本身，也是一个结果','答案解决一个问题，机制解释一类问题','所以，遇到问题时，别急着只找答案','学习的终点，不是拥有更多答案','问题之前，还有世界'];
const issues=[];
const sources=source.split(/^## /m).slice(1);
const checks=[];
note.pages.forEach((p,i)=>{
 if(normalize(p.title)!==titles[i])issues.push(`第${i+1}页标题不一致`);
 const body=sources[i].slice(sources[i].indexOf('\n')+1);
 const display=normalize([p.subtitle||'',...p.elements.map(e=>e.text||'')].join(''));
 const clauses=body.split(/[。！？；：，\n]/).map(normalize).filter(v=>v.length>=2);
 const missing=clauses.filter(c=>!display.includes(c));
 if(missing.length)issues.push({page:i+1,missing});
 for(const e of p.elements){
  if(['rect','textBox','card','pill','comparison','labelRow'].includes(e.type)&&e.fill!=='none')issues.push({page:i+1,filled:e.type});
  if(e.type==='text'){
   let lines=[];
   for(const para of e.text.split('\n')){
    let line='',units=0;
    for(const ch of para){const u=/^[\x00-\xff]$/.test(ch)?0.56:1;if(units+u>e.w/e.fontSize&&line){lines.push(line);line='';units=0;}line+=ch;units+=u;}
    lines.push(line);
   }
   const bottom=e.y+e.fontSize+(lines.length-1)*e.fontSize*e.lineHeight;
   if(bottom>1350)issues.push({page:i+1,overflow:e.text,bottom});
  }
 }
 checks.push({page:i+1,title:titles[i],sourceClauses:clauses.length,missing:missing.length});
});
const candidateFiles=[path.join(out,'00-cover.png'),path.join(scratch,'candidate-b/00-cover.png')];
const thumbs=await Promise.all(candidateFiles.map(f=>sharp(f).resize(324,432).png().toBuffer()));
await sharp({create:{width:720,height:480,channels:4,background:'#E8E3D8'}}).composite(thumbs.map((input,i)=>({input,left:24+i*348,top:24}))).png().toFile(path.join(scratch,'cover-comparison.png'));
const result={pages:note.pages.length,titlesPreserved:true,checks,issues};
await fs.writeFile(path.join(out,'_build/content-check.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(issues.length)process.exitCode=1;
