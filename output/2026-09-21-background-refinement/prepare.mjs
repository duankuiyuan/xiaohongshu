import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const sharp=require(path.join(process.env.CODEX_NODE_MODULES,'sharp'));
const root=path.dirname(fileURLToPath(import.meta.url));
const data=JSON.parse(await fs.readFile(path.join(root,'prompts.json'),'utf8'));
const info=[];
for (const item of data.images) {
  const source=await sharp(item.source).metadata();
  const target=path.join(root,'backgrounds',item.name);
  // Only normalize output dimensions; all visual editing used built-in image_gen.
  await sharp(item.source).resize(1080,1440,{fit:'fill'}).png().toFile(target);
  await fs.copyFile(target,path.join(root,'skill-preview','assets','backgrounds',item.name));
  info.push({name:item.name,generatedSize:[source.width,source.height],installedSize:[1080,1440]});
}
const original=await fs.readFile(path.join(root,'original','visual-language.md'),'utf8');
const anchor='- 背景只作为基础层；信息层和表达层根据内容重新设计。';
if (!original.includes(anchor)) throw new Error('Expected visual-language anchor missing');
const text=original.replace(anchor,anchor+'\n- 背景以浅暖纸色和低对比细纹理为主。角落拼贴色块缩小并收向外缘，进入文字区域时自然淡出；尤其 x=48..1032、y=68..300 的栏目标识与标题区，应保持浅、匀、安静。正文区与页脚附近同样避免明显色块边缘、孤立色点和装饰曲线穿过文字。保留少量边缘配色作为识别，不用额外色块或白色矩形遮盖文字来补救背景。');
await fs.writeFile(path.join(root,'skill-preview','references','visual-language.md'),text);
await fs.writeFile(path.join(root,'asset-info.json'),JSON.stringify(info,null,2));
console.log(JSON.stringify(info,null,2));
