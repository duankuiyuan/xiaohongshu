import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const ink='#252724',green='#52694F',blue='#566D80',muted='#50564F';
const t=(text,y,opts={})=>({type:'text',x:72,y,w:936,text,fontSize:38,lineHeight:1.5,color:ink,...opts});
const line=(x1,y1,x2,y2,color=blue)=>({type:'line',x1,y1,x2,y2,stroke:color,strokeWidth:2});
const arrow=(x1,y1,x2,y2)=>({type:'arrow',x1,y1,x2,y2,stroke:blue,strokeWidth:2.5});
const page=(title,elements,opts={})=>({kind:'learning',title,titleSize:54,elements,...opts});
const cover={kind:'cover',title:'比情绪稳定更重要的，\n是内核稳定',titleSize:72,titleAlign:'center',titleParts:[{text:'比情绪稳定更重要的，',y:156,fontSize:64},{text:'是内核稳定',y:247,fontSize:86,color:green}],elements:[
 t('真正的稳定，不是没有情绪，\n而是情绪来了，你依然没有失去自己。',370,{align:'center',fontSize:36,lineHeight:1.5}),
 {type:'image',src:'./assets/cover-illustration.png',x:120,y:348,w:840,h:1050,fit:'contain'}
]};
const p1=page('稳定，不等于永远平静',[
 t('我们很容易把“情绪稳定”理解成：',222),
 t('不生气、不焦虑、不崩溃，\n遇到什么都能保持平静。',286,{color:muted}),
 t('但情绪本来就是人对现实的反应。',454,{fontWeight:650}),
 ...[['被否定','会失落，'],['面对未知','会焦虑，'],['遭遇不公','会愤怒。']].flatMap(([a,b],i)=>[
   t(a,560+i*98,{x:120,w:280,fontSize:40}),line(400,583+i*98,572,583+i*98),t(b,560+i*98,{x:630,w:330,fontSize:40,color:blue})
 ]),
 line(72,919,1008,919,'#A5ADA0'),
 t('真正的问题，从来不是你有没有情绪，',972,{fontSize:42,fontWeight:700}),
 t('而是情绪出现以后，\n会不会把整个你一起带走。',1044,{fontSize:42,fontWeight:700,color:green,lineHeight:1.5})
]);
const p2=page('很多“不稳定”，\n其实是自我在摇晃',[
 t('有时候真正让人痛苦的，\n不只是那件事本身。',286),
 t('而是：',418),
 ...[['一次失败','“我是不是不行”；'],['一句否定','“是不是大家都不喜欢我”；'],['一段低谷','“我的人生是不是完了”。']].flatMap(([a,b],i)=>[
   t(a,513+i*135,{x:72,w:215,fontWeight:650,fontSize:38}),
   t('变成',490+i*135,{x:298,w:100,fontSize:28,color:blue,align:'center'}),
   arrow(295,552+i*135,400,552+i*135),
   t(b,513+i*135,{x:434,w:574,fontSize:36,color:blue,lineHeight:1.42})
 ]),
 t('外界发生一点变化，\n我们就要重新判断一次自己的价值。',939),
 t('当“我是谁”不断依赖外界确认，\n情绪自然很难真正稳定。',1115,{fontSize:42,fontWeight:700,color:green,lineHeight:1.5})
]);
const p3=page('什么是“内核稳定”？',[
 t('内核稳定，不是变得刀枪不入。',222),
 t('而是你心里逐渐有了一套\n相对稳定的坐标：',286),
 line(88,455,88,918,'#8C9D89'),
 ...[
  ['我是谁。','我不需要因为一次评价，\n就重新定义自己。',445],
  ['什么对我重要。','我知道什么值得长期投入，\n不轻易被短期得失带走。',614],
  ['什么由我决定。','情绪可以出现，\n但行动不必完全听它指挥。',783]
 ].flatMap(([a,b,y])=>[line(88,y+24,118,y+24,'#8C9D89'),t(a,y,{x:142,w:842,fontSize:42,fontWeight:700,color:green}),t(b,y+65,{x:142,w:842,fontSize:36,lineHeight:1.5})]),
 t('所以真正稳定的人，\n也会难过、焦虑、怀疑。',1000,{fontSize:36}),
 t('只是这些东西，',1128,{fontSize:36}),
 t('不会轻易改写他对自己的全部判断。',1190,{fontSize:40,fontWeight:700,color:green})
]);
const p4=page('内核，是一点点建立起来的',[
 t('内核稳定，不是靠反复告诉自己：',222,{fontSize:35}),
 t('“我要强大一点。”',277,{fontSize:37}),
 t('而是慢慢练习三件事：',340,{fontSize:35}),
 t('① 把事实和自我评价分开',413,{fontSize:39,fontWeight:700,color:green}),
 t('“这件事失败了”',478,{x:92,w:350,fontSize:34,align:'center'}),
 t('不等于',478,{x:454,w:135,fontSize:34,align:'center',color:blue}),
 t('“我是一个失败的人”。',478,{x:599,w:409,fontSize:34,align:'center'}),
 line(72,552,1008,552,'#A5ADA0'),
 t('② 建立自己的判断标准',584,{fontSize:39,fontWeight:700,color:green}),
 t('别人怎么看很重要，\n但不能成为你唯一的尺度。',649,{fontSize:35,lineHeight:1.45}),
 t('你需要知道：',766,{fontSize:35}),
 t('什么是你认可的生活，\n什么是你愿意长期坚持的东西。',820,{fontSize:35,lineHeight:1.45}),
 line(72,941,1008,941,'#A5ADA0'),
 t('③ 情绪很大的时候，暂缓重大判断',973,{fontSize:39,fontWeight:700,color:green}),
 t('难过的时候，不急着否定人生。\n愤怒的时候，不急着否定一个人。\n焦虑的时候，不急着否定自己。',1040,{fontSize:35,lineHeight:1.5}),
 t('先让情绪过去，再处理问题。',1242,{fontSize:42,fontWeight:700,color:green})
]);
const p5=page('你需要的不是“不动摇”',[
 t('真正的内核稳定，\n不是任何事情都无法影响你。',222),
 t('而是：',366),
 t('你会被影响，',458,{fontSize:40}),
 t('但可以慢慢回来。',522,{fontSize:40,fontWeight:650,color:green}),
 line(72,619,1008,619,'#A5ADA0'),
 t('你会怀疑自己，',657,{fontSize:40}),
 t('但不会因为一次怀疑就全部推翻自己。',721,{fontSize:40,fontWeight:650,color:green}),
 line(72,818,1008,818,'#A5ADA0'),
 t('你会经历混乱，',856,{fontSize:40}),
 t('但依然知道自己最终想走向哪里。',920,{fontSize:40,fontWeight:650,color:green}),
 t('稳定不是永远不偏离，\n而是拥有回到自己的能力。',1114,{fontSize:46,fontWeight:700,lineHeight:1.5})
]);
const p6=page('情绪是天气，内核是气候',[
 t('一天可以下雨，\n一阵风也可以让海面起浪。',222,{fontSize:40}),
 t('但我们不会因为一场雨，\n就断定一个地方永远没有晴天。',390,{fontSize:40}),
 t('人也是一样。',571,{fontSize:43,fontWeight:650,color:blue}),
 t('真正值得建立的，\n不是一种永远平静的情绪，',702,{fontSize:40}),
 t('而是一个足够宽广的自己——',887,{fontSize:40}),
 t('能够容纳波动，\n也不会轻易被一次波动定义。',1025,{fontSize:48,fontWeight:700,color:blue,lineHeight:1.55})
],{kind:'thinking'});
const note={meta:{topic:'内核稳定',publishTitle:'比情绪稳定更重要的，是内核稳定',nickname:'勤学慢思',designPlanVersion:'v1.1',coverPromise:'理解内核稳定：允许情绪波动，不轻易因一次波动全面否定自己。'},pages:[cover,p1,p2,p3,p4,p5,p6]};
await fs.writeFile(path.join(root,'note.json'),JSON.stringify(note,null,2));
const alt=structuredClone(note);alt.pages[0].titleAlign='left';alt.pages[0].elements[0].align='left';alt.pages[0].elements[0].x=48;alt.pages[0].elements[0].w=984;alt.pages[0].elements[1].src='../assets/cover-illustration.png';
await fs.writeFile(path.join(root,'qa','cover-candidate-b.json'),JSON.stringify(alt,null,2));
const plan=`# 设计方案 v1.1｜已确认

2026-09-26 用户发送【确认】，并明确修订：首页正文放在标题下面，不放底部。该修订已冻结并执行，无需再次确认。

## 原意与结构
保留用户全部七页标题、页面顺序、原文核心观点、解释与例子。先通过换行、字号、间距解决排版；不扩充理论，不增加新观点。本篇依据用户提供文稿，无外部知识引用。
顺序：封面；学习篇01 稳定，不等于永远平静；学习篇02 很多“不稳定”，其实是自我在摇晃；学习篇03 什么是“内核稳定”？；学习篇04 内核，是一点点建立起来的；学习篇05 你需要的不是“不动摇”；思考篇 情绪是天气，内核是气候。

## 视觉约束
1080×1440，暖纸背景、墨黑正文、墨绿与灰蓝强调。全篇不用有底色的信息方块；只在封面使用用户原插画。其余六页只有文字、必要细线及关系箭头。保留学习篇编号。正文34px以上。图示表达原文真实对应、并列、转化关系。

## 封面
标题原文两行，第二行更醒目。两句正文紧跟标题；其下用户的天气、海面与水下锚插画居中放大，完整等比展示，不加框，不改变对象及连接关系，不在底部加正文。
A方案：文字居中，插画居中。B方案：文字左齐，插画居中。两者均遵守用户最新的正文位置指示。以A为主选，经缩略图检查确定。

## 逐页设计
01：上方保留常见理解，中部三组事件与情绪对应，底部突出原文判断。要看清有情绪与被情绪带走的差别。
02：三组事件—变成—自我质疑，用箭头组织，保留原文问句。随后接外界价值确认及原结论。
03：我是谁、什么对我重要、什么由我决定为并列组，以竖线短分支组织，解释紧邻标题。不是先后步骤。保留难过焦虑怀疑及原结论。
04：三段编号练习，第一段横向区分事实与评价，第二段完整保留标准解释，第三段三行情绪提醒，结句突出。优先紧凑分组，不删核心文字。
05：三组原文前后句，通过留白与字重表达，保持完整句子，不强加流程。末尾保留回到自己的能力。
思考篇：纯文字，依原文从天气到人的顺序，最后两句突出；与封面形成语义呼应，不添加天气插画。

## 边界与风险
“很多不稳定”不扩展到所有情绪波动；天气气候只作为用户比喻，不写成科学定义；箭头不添加原文没有的普遍因果。不用图示或排版理由引入新人物、步骤、口号。
采用手机可扫描、标题明确、重点易辨认的传播经验，不改标题、框架或新增互动话术。
`;
await fs.writeFile(path.join(root,'design-plan.md'),plan);
const publish=`# 发布标题

比情绪稳定更重要的，是内核稳定

## 发布正文

真正的稳定，不是没有情绪，而是情绪来了，你依然没有失去自己。

一次失败，不必变成对自己的全面否定；一句评价，也不必重新定义你的价值。

慢慢分清事实和自我评价，建立自己的判断标准，在情绪很大的时候暂缓重大判断。

稳定不是永远不偏离，而是拥有回到自己的能力。

#内核稳定 #自我成长 #情绪管理 #勤学慢思
`;
await fs.writeFile(path.join(root,'publish.md'),publish);
console.log('Built seven pages and confirmed plan.');
