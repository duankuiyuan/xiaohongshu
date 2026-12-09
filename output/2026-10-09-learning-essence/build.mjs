import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.dirname(fileURLToPath(import.meta.url));
const skill = 'C:/Users/kuiyuan.duan/.codex/skills/create-qinxue-mansi-note';
await fs.mkdir(path.join(out, 'tools'), {recursive:true});
let render = await fs.readFile(path.join(skill, 'scripts/render-note.mjs'), 'utf8');
render = render.replace("const SKILL_DIR = path.resolve(SCRIPT_DIR, '..');", `const SKILL_DIR = ${JSON.stringify(skill)};`);
// User requires no filled rectangles, including the brand stamp.
render = render.replace('rx="6" fill="${PALETTE.terracotta}"', 'rx="6" fill="none" stroke="${PALETTE.terracotta}" stroke-width="2"');
render = render.replace('stroke="${PALETTE.paper}" stroke-width="2" opacity=".86"', 'stroke="${PALETTE.terracotta}" stroke-width="1" opacity=".65"');
render = render.replace('y="87" fill="${PALETTE.paper}"', 'y="87" fill="${PALETTE.terracotta}"');
render = render.replace("const titleX = 48;", "const titleX = page.titleX ?? 48;");
render = render.replace("const titleY = isCover ? 156 : 124;", "const titleY = page.titleY ?? (isCover ? 156 : 124);");
render = render.replace("const titleW = WIDTH - 48 * 2;", "const titleW = page.titleW ?? (WIDTH - 48 * 2);");
render = render.replace("const sectionText = page.kind === 'thinking' ? '思考篇' : '学习篇';", "const sectionText = page.kind === 'thinking' ? '思考篇' : `学习篇 ${String(index).padStart(2, '0')}`;");
render = render.replace("w:240, text:sectionText, fontSize:25", "w:350, text:sectionText, fontSize:28");
render = render.replace("text:page.title ?? '', fontSize:titleSize", "text:page.titleDisplay ?? page.title ?? '', fontSize:titleSize");
render = render.replace("const titleLines = wrap(page.title ?? '', titleW, titleSize, 4).length;", "const titleLines = wrap(page.titleDisplay ?? page.title ?? '', titleW, titleSize, 4).length;");
render = render.replace("color:page.titleColor ?? PALETTE.ink, maxLines:isCover", "color:page.titleColor ?? PALETTE.ink, align:page.titleAlign ?? 'left', maxLines:isCover");
render = render.replace("color:'#555A54', maxLines:2", "color:'#555A54', align:page.subtitleAlign ?? 'left', maxLines:2");
await fs.writeFile(path.join(out, 'tools/render-note.mjs'), render);
for (const f of ['validate-note.mjs', 'make-contact-sheet.mjs']) await fs.copyFile(path.join(skill, 'scripts', f), path.join(out, 'tools', f));

const ink='#252724', green='#52694F', blue='#546D80', soft='#535A52', line='#879B82';
const text=(x,y,w,s,size=36,weight=400,color=ink,align='left',lh=1.48)=>({type:'text',x,y,w,text:s,fontSize:size,fontWeight:weight,color,align,lineHeight:lh});
const ln=(x1,y1,x2,y2,color=line,sw=2)=>({type:'line',x1,y1,x2,y2,stroke:color,strokeWidth:sw});
const arrow=(x1,y1,x2,y2,color=line)=>({type:'arrow',x1,y1,x2,y2,stroke:color,strokeWidth:2.5});
const curve=(d,color=line,sw=2)=>({type:'path',d,stroke:color,strokeWidth:sw,fill:'none'});
const base=(kind,title,elements)=>({kind,title,titleSize:62,elements});

const cover={
  "kind": "cover",
  "title": "学习的本质是什么？",
  "titleSize": 94,
  "titleX": 48,
  "titleW": 984,
  "titleAlign": "center",
  "subtitle": "为什么学了很多，\n却没有真正学会？",
  "subtitleSize": 42,
  "subtitleY": 302,
  "subtitleAlign": "center",
  "elements": [
    {
      "type": "image",
      "src": "./assets/user-book-illustration.png",
      "x": 40,
      "y": 446,
      "w": 1000,
      "h": 964,
      "fit": "contain"
    }
  ]
};

const p1=base('learning','为什么学了，\n不等于学会了？',[
 text(48,318,984,'我们读了很多书、听了很多课、\n收藏了很多学习方法。',38),
 text(48,460,984,'可真正需要使用时，\n却发现自己还是不会。',38),
 text(48,634,984,'因为接触知识，\n不等于掌握知识。',52,700,green,'left',1.38),
 ln(48,805,1032,805),
 text(48,850,984,'看懂一个解释，可能只是因为\n有人替我们梳理好了思路。',38),
 text(48,1020,984,'离开这些提示，\n能否独立理解、回忆和使用，\n才更能检验学习是否真正发生。',38,500)
]);

const p2=base('learning','学习的本质，\n是让改变发生',[
 text(48,318,984,'学习，不只是知识数量的增加，\n更是知识、理解和能力的改变。',42,650,ink,'left',1.48),
 text(48,505,450,'原来不知道的，',38,400,soft),
 arrow(443,528,535,528),
 text(574,505,458,'现在知道了。',38,650,green),
 ln(48,602,1032,602,'#B3BBAA',1.3),
 text(48,650,450,'原来无法理解的，',38,400,soft),
 arrow(443,673,535,673),
 text(574,650,458,'现在能够解释了。',38,650,green),
 ln(48,747,1032,747,'#B3BBAA',1.3),
 text(48,795,450,'原来不会做的，',38,400,soft),
 arrow(443,818,535,818),
 text(574,795,458,'现在能够\n独立完成了。',38,650,green),
 text(48,970,984,'原来看待问题的方式，\n也可能因为新的知识与经验而改变。',38),
 text(48,1160,984,'真正的学习，会在我们身上\n留下相对持久的变化。',42,700,green,'left',1.4)
]);

const p3=base('learning','这种改变，\n是如何发生的？',[
 text(48,318,984,'知识不会因为被看见，\n就自动成为我们的能力。',38),
 text(48,448,984,'要让学习深入，通常需要主动参与：',38),
 text(108,560,850,'① 建立联系',44,700,green),
 text(108,630,850,'用已有知识和经验理解新知识，\n让它不再是孤立的信息。',36),
 text(108,775,850,'② 主动提取',44,700,green),
 text(108,845,850,'离开资料，尝试回忆、解释，\n发现自己究竟理解了多少。',36),
 text(108,990,850,'③ 实践与修正',44,700,green),
 text(108,1060,850,'把所学用于问题，通过反馈发现错误，\n调整原有理解。',36),
 curve('M 970 583 C 1014 583 1014 583 1014 630 L 1014 1136 Q 1014 1174 970 1174 L 62 1174 Q 48 1174 48 1156 L 48 623 Q 48 583 78 583',line,2.1),
 arrow(70,583,88,583),
 text(108,1220,880,'这些过程可以反复进行，\n让知识逐渐变得更容易提取和使用。',36,500,green)
]);

const p4=base('learning','如何判断自己\n真正学会了？',[
 text(48,318,984,'下次学完一个知识，不妨做三个检验：',38),
 text(48,430,984,'① 不看资料，能解释吗？',44,700,green),
 text(48,505,984,'尝试用自己的话讲清楚，而不是复述原文。',36),
 ln(48,596,1032,596,'#B3BBAA',1.3),
 text(48,636,984,'② 过几天，还记得吗？',44,700,green),
 text(48,711,984,'隔一段时间重新回忆，\n检查知识是否得到保留。',36),
 ln(48,842,1032,842,'#B3BBAA',1.3),
 text(48,882,984,'③ 换个问题，还会用吗？',44,700,green),
 text(48,957,984,'尝试判断知识适用于什么情况，\n又有什么限制。',36),
 text(48,1100,984,'对于技能类学习，还要看自己\n能否独立完成相应任务。',36),
 text(48,1240,984,'不要只用学习的时长衡量成果，\n也要看看自己真正获得了什么能力。',38,700,green,'left',1.35)
]);

const p5=base('thinking','学习，是为了\n不必永远从零开始',[
 text(48,318,984,'我们无法提前学会解决未来所有问题。',38),
 text(48,425,984,'但每一次真正的学习，\n都可能为理解下一个问题积累基础。',38),
 text(48,652,400,'过去学过的知识',42,600,blue),
 text(48,716,400,'会影响我们',34,400,soft),
 ln(420,710,535,710,blue,2.2),
 curve('M 535 598 L 535 830',blue,2.2),
 arrow(535,598,608,598,blue),
 arrow(535,710,608,710,blue),
 arrow(535,830,608,830,blue),
 text(644,574,380,'如何观察',42,500,blue),
 text(644,686,380,'如何判断',42,500,blue),
 text(644,806,388,'如何寻找答案',42,500,blue),
 text(48,1010,984,'学习的意义，\n不只是让我们知道更多答案，\n也是让我们拥有面对未知的能力。',44,650,ink,'left',1.62)
]);
const note={meta:{topic:'学习的本质是什么？',publishTitle:'学习的本质是什么？',nickname:'勤学慢思',designPlanVersion:'v1',coverPromise:'为什么学了很多，却没有真正学会？理解接触与掌握的区别、学习带来的改变及其检验方式。'},pages:[cover,p1,p2,p3,p4,p5]};
await fs.writeFile(path.join(out,'note.json'),JSON.stringify(note,null,2));

// A second title-led cover candidate, kept outside the delivery directory.
const candDir=path.resolve(out,'../../.tmp/learning-essence-cover-b');
await fs.mkdir(candDir,{recursive:true});
const candidate=structuredClone(note);
candidate.pages[0]={kind:'cover',title:'学习的本质\n是什么？',titleSize:116,titleX:80,titleW:920,
 elements:[text(80,630,920,'为什么学了很多，',50,500,soft),text(80,750,920,'却没有真正学会？',50,650,green)]};
await fs.writeFile(path.join(candDir,'note.json'),JSON.stringify(candidate,null,2));
console.log(JSON.stringify({out,candDir,pages:note.pages.length}));
