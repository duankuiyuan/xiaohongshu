import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const note=JSON.parse(await fs.readFile(path.join(root,'note.json'),'utf8'));
const bodies=[
`真正的稳定，不是没有情绪，
而是情绪来了，你依然没有失去自己。`,
`我们很容易把“情绪稳定”理解成：

不生气、不焦虑、不崩溃，
遇到什么都能保持平静。

但情绪本来就是人对现实的反应。

被否定会失落，
面对未知会焦虑，
遭遇不公会愤怒。

真正的问题，从来不是你有没有情绪，
而是情绪出现以后，会不会把整个你一起带走。`,
`有时候真正让人痛苦的，
不只是那件事本身。

而是：

一次失败，变成“我是不是不行”；
一句否定，变成“是不是大家都不喜欢我”；
一段低谷，变成“我的人生是不是完了”。

外界发生一点变化，
我们就要重新判断一次自己的价值。

当“我是谁”不断依赖外界确认，
情绪自然很难真正稳定。`,
`内核稳定，不是变得刀枪不入。

而是你心里逐渐有了一套
相对稳定的坐标：

我是谁。
我不需要因为一次评价，就重新定义自己。

什么对我重要。
我知道什么值得长期投入，不轻易被短期得失带走。

什么由我决定。
情绪可以出现，但行动不必完全听它指挥。

所以真正稳定的人，
也会难过、焦虑、怀疑。

只是这些东西，
不会轻易改写他对自己的全部判断。`,
`内核稳定，不是靠反复告诉自己：

“我要强大一点。”

而是慢慢练习三件事：

① 把事实和自我评价分开

“这件事失败了”
不等于
“我是一个失败的人”。

② 建立自己的判断标准

别人怎么看很重要，
但不能成为你唯一的尺度。

你需要知道：

什么是你认可的生活，
什么是你愿意长期坚持的东西。

③ 情绪很大的时候，暂缓重大判断

难过的时候，不急着否定人生。
愤怒的时候，不急着否定一个人。
焦虑的时候，不急着否定自己。

先让情绪过去，再处理问题。`,
`真正的内核稳定，
不是任何事情都无法影响你。

而是：

你会被影响，
但可以慢慢回来。

你会怀疑自己，
但不会因为一次怀疑就全部推翻自己。

你会经历混乱，
但依然知道自己最终想走向哪里。

稳定不是永远不偏离，
而是拥有回到自己的能力。`,
`一天可以下雨，
一阵风也可以让海面起浪。

但我们不会因为一场雨，
就断定一个地方永远没有晴天。

人也是一样。

真正值得建立的，
不是一种永远平静的情绪，

而是一个足够宽广的自己——

能够容纳波动，
也不会轻易被一次波动定义。`
];
const titles=['比情绪稳定更重要的，是内核稳定','稳定，不等于永远平静','很多“不稳定”，其实是自我在摇晃','什么是“内核稳定”？','内核，是一点点建立起来的','你需要的不是“不动摇”','情绪是天气，内核是气候'];
const norm=s=>s.replace(/[\s\p{P}]/gu,'');
const results=note.pages.map((p,i)=>{
 const actual=p.elements.filter(e=>e.type==='text').map(e=>e.text).join('');
 const result={page:i+1,titleUnchanged:p.title.replace(/\s/g,'')===titles[i],bodyCharactersPreserved:norm(actual)===norm(bodies[i]),images:p.elements.filter(e=>e.type==='image').length,filledBoxes:p.elements.filter(e=>['card','pill','textBox','rect'].includes(e.type)&&e.fill!=='none').length};
 if(!result.titleUnchanged||!result.bodyCharactersPreserved||result.filledBoxes||(i>0&&result.images))throw new Error(JSON.stringify(result));
 return result;
});
await fs.writeFile(path.join(root,'content-source.md'),'# 内容母稿\n\n来源：用户提供文稿。保留原文，仅调整排版换行；学习篇02的逗号停顿由空间与箭头表达。\n\n'+bodies.map((s,i)=>`## ${i===0?'封面':i===6?'思考篇':'学习篇'+String(i).padStart(2,'0')}\n\n### ${titles[i]}\n\n${s}`).join('\n\n---\n\n')+'\n');
await fs.writeFile(path.join(root,'qa','content-check.json'),JSON.stringify({allPassed:true,comparison:'Ignores whitespace and punctuation; checks ordered body characters against separately transcribed user source.',pages:results},null,2));
console.log(JSON.stringify(results,null,2));
