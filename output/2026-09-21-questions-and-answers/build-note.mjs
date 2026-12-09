import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const ink='#252724', teal='#378D89', orange='#C17B48', gray='#60685F';
const t=(x,y,w,text,fontSize=36,fontWeight=400,color=ink,extra={})=>({type:'text',x,y,w,text,fontSize,fontWeight,color,lineHeight:1.5,...extra});
const line=(x1,y1,x2,y2,stroke=teal,width=2.5)=>({type:'line',x1,y1,x2,y2,stroke,strokeWidth:width});
const arrow=(x1,y1,x2,y2,stroke=teal)=>({type:'arrow',x1,y1,x2,y2,stroke,strokeWidth:2.5});
const rect=(x,y,w,h,stroke)=>({type:'rect',x,y,w,h,fill:'none',stroke,strokeWidth:2.5,radius:5});
const box=(x,y,w,h,text,stroke=teal,fontSize=36)=>({type:'textBox',x,y,w,minHeight:h,text,fontSize,fontWeight:500,lineHeight:1.45,paddingX:24,paddingY:22,align:'center',fill:'none',stroke,strokeWidth:2.5,radius:5});
// Dashed connectors use short independent path segments: supported by the stock renderer.
const dash=(x1,y1,x2,y2,stroke=orange)=>{
  const length=Math.hypot(x2-x1,y2-y1),dx=(x2-x1)/length,dy=(y2-y1)/length;
  let d='';
  for(let s=0;s<length;s+=17){const end=Math.min(s+8,length);d+=`M ${x1+dx*s} ${y1+dy*s} L ${x1+dx*end} ${y1+dy*end} `;}
  return {type:'path',d,stroke,strokeWidth:2.5,fill:'none'};
};
const cover={kind:'cover',title:'问题不是开端\n答案不是终点',titleSize:90,elements:[
  t(108,480,840,'问题之前',34,600,teal),
  t(108,548,840,'发生了什么？',62,650),
  line(108,706,972,706,teal),
  t(108,774,840,'答案之后',34,600,orange),
  t(108,842,840,'试过怎么样？',62,650)
]};
const p1={kind:'learning',title:'问出问题之前，发生了什么？',titleSize:52,elements:[
  t(108,270,864,'以读书为例',30,500,gray),
  rect(132,344,816,164,teal),
  t(172,369,736,'发生的事',29,600,teal),
  t(172,422,736,'读完一本书，却说不出多少内容。',38,500),
  arrow(540,510,540,569,teal),
  rect(132,576,816,164,orange),
  t(172,601,736,'我的期待',29,600,orange),
  t(172,654,736,'希望读过的东西，能留在脑子里。',38,500),
  arrow(540,742,540,801,orange),
  rect(132,808,816,164,teal),
  t(172,833,736,'问出的问题',29,600,teal),
  t(172,886,736,'怎样才能记得更牢？',42,600),
  t(132,1060,816,'这句问题里，已经带着阅读后的感受，\n也带着对这次阅读的期待。',36,500)
]};
const p2={kind:'learning',title:'先说清楚，你想解决什么',titleSize:52,elements:[
  box(180,270,720,156,'读完一本书，\n却觉得没留下什么。',teal,40),
  line(540,426,540,474,teal),
  line(324,474,540,474,teal),line(540,474,756,474,orange),
  arrow(324,474,324,529,teal),arrow(756,474,756,529,orange),
  rect(108,536,400,300,teal),rect(572,536,400,300,orange),
  t(132,570,352,'准备考试',36,650,teal,{align:'center'}),
  t(596,570,352,'解决具体困难',36,650,orange,{align:'center'}),
  line(140,637,476,637,teal,2),line(604,637,940,637,orange,2),
  t(140,685,336,'需要记住的重点，\n我能准确回忆吗？',34,500,ink,{align:'center'}),
  t(604,685,336,'书里的方法，\n能用在这件事上吗？',34,500,ink,{align:'center'}),
  t(132,916,816,'先确定这次阅读的目的，\n再决定要解决哪个问题。',40,600),
  t(132,1086,816,'记住知识和使用方法都重要，\n具体看这次阅读需要什么。',34,400,gray)
]};
const p3={kind:'learning',title:'找到方法后，还要试一试',titleSize:52,elements:[
  t(108,270,864,'假设找到的建议是',30,500,teal),
  t(108,320,864,'“读完后，用自己的话讲出来。”',38,550),
  box(108,410,536,140,'选一小段，\n用自己的话讲出来',teal,36),
  arrow(376,552,376,632,teal),
  box(108,640,536,140,'看看哪里能讲清，\n哪里还卡住',teal,36),
  dash(646,710,706,710),
  {type:'path',d:'M 697 703 L 706 710 L 697 717',stroke:orange,strokeWidth:2.5,fill:'none'},
  box(712,640,260,140,'回看材料\n补充例子',orange,34),
  t(712,582,260,'卡住的部分',28,500,orange,{align:'center'}),
  dash(950,638,950,480),dash(950,480,647,480),
  {type:'path',d:'M 656 473 L 647 480 L 656 487',stroke:orange,strokeWidth:2.5,fill:'none'},
  t(704,426,268,'补充后再讲',28,500,orange,{align:'center'}),
  line(108,888,972,888,teal,2),
  t(108,942,864,'如果目的是解决实际困难',36,600),
  t(108,1010,864,'还要找一件适合的小事试用，\n看看方法是否有帮助。',36,400),
  t(108,1156,864,'看实际结果，再决定继续用还是调整。',34,500,teal)
]};
const p4={kind:'learning',title:'下次卡住时，先看这四句',titleSize:52,elements:[
  t(108,270,864,'带着一件正在困扰你的事来回答。',34,400,gray),
  t(108,390,864,'提问前',32,650,teal),
  t(108,464,72,'01',30,500,teal),t(192,456,780,'我具体遇到了什么？',43,550),
  t(108,584,72,'02',30,500,teal),t(192,576,780,'我希望什么发生变化？',43,550),
  line(108,724,972,724,teal),
  t(108,790,864,'得到答案后',32,650,orange),
  t(108,868,72,'03',30,500,orange),t(192,860,780,'可以拿哪件小事试一试？',42,550),
  t(108,996,72,'04',30,500,orange),t(192,988,780,'出现什么结果，\n说明有帮助或需要调整？',42,550)
]};
const p5={kind:'thinking',title:'问题解决了，可以先停下来',titleSize:52,elements:[
  t(108,272,864,'具体疑问已经弄清楚，\n事情也能继续往前做，\n就可以先用眼前的答案。',42,500,ink,{lineHeight:1.7}),
  t(108,568,864,'不必为了继续追问，\n让自己迟迟不行动。',38,400,gray,{lineHeight:1.6}),
  line(108,770,972,770,orange),
  t(108,838,864,'以后遇到新的情况，\n再回来检查、调整。',40,500,ink,{lineHeight:1.6}),
  t(108,1064,864,'此刻可以行动，\n以后也可以修正。',46,600,teal,{lineHeight:1.5})
]};
const note={meta:{topic:'问题不是开端，答案不是终点',publishTitle:'问题不是开端，答案不是终点',nickname:'勤学慢思',designPlanVersion:'v1',coverPromise:'讲清提问之前与找到答案之后各有什么值得留意',visualRules:'所有框内无填色；细线边框；实线主关系，虚线回看补充'},pages:[cover,p1,p2,p3,p4,p5]};
await fs.writeFile(path.join(dir,'note.json'),JSON.stringify(note,null,2));
const candidate=structuredClone(note);
candidate.pages[0]={kind:'cover',title:'问题不是开端\n答案不是终点',titleSize:90,elements:[
  box(180,482,720,114,'遇到困惑',teal,44),
  arrow(540,598,540,648,teal),
  box(180,654,720,114,'提出问题',teal,44),
  arrow(540,770,540,820,teal),
  box(180,826,720,114,'找到答案',orange,44),
  arrow(540,942,540,992,orange),
  box(180,998,720,114,'尝试使用',orange,44)
]};
const candidateDir=path.join(dir,'_cover-comparison');
await fs.mkdir(candidateDir,{recursive:true});
await fs.writeFile(path.join(candidateDir,'note.json'),JSON.stringify(candidate,null,2));
console.log('Wrote six-page note and cover candidate.');
