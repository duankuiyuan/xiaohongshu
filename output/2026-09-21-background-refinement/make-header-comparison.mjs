import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const sharp=require(path.join(process.env.CODEX_NODE_MODULES,'sharp'));
const root=path.dirname(fileURLToPath(import.meta.url));
const files=['00-cover.png','01-learning.png','02-thinking.png'];
const blocks=[];
const label=(value,w=1400)=>Buffer.from(`<svg width="${w}" height="48"><text x="0" y="32" font-family="Microsoft YaHei,sans-serif" font-size="26" fill="#252724">${value}</text></svg>`);
for(let row=0;row<2;row++) {
  const y=28+row*292;
  blocks.push({input:label(row===0?'优化前 · 封面 / 学习篇 / 思考篇':'优化后 · 相同标题位置与字号'),left:28,top:y});
  for(let col=0;col<3;col++) {
    const input=await sharp(path.join(root,row===0?'before-demo':'after-demo',files[col]))
      .extract({left:0,top:0,width:1080,height:470}).resize(456,198).png().toBuffer();
    blocks.push({input,left:28+col*480,top:y+56});
  }
}
await sharp({create:{width:1472,height:612,channels:4,background:'#E8E3D8'}})
  .composite(blocks).png().toFile(path.join(root,'header-before-after.png'));
console.log('Saved header-before-after.png');
