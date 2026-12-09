from pathlib import Path
import json

OUT = Path(__file__).resolve().parent
INK = '#252724'
SAGE = '#78916F'
BLUE = '#6F8DA6'
OCHRE = '#BC7C55'
MUTED = '#62685F'

def text(x, y, w, value, size=34, color=INK, weight=500, **kw):
    return dict(type='text', x=x, y=y, w=w, text=value, fontSize=size,
                fontWeight=weight, color=color, lineHeight=1.35, **kw)

def line(x1, y1, x2, y2, color=BLUE, width=2, **kw):
    return dict(type='line', x1=x1, y1=y1, x2=x2, y2=y2,
                stroke=color, strokeWidth=width, **kw)

def rect(x, y, w, h, color=BLUE, **kw):
    return dict(type='rect', x=x, y=y, w=w, h=h, fill='none',
                stroke=color, strokeWidth=2, radius=0, **kw)

def box(x, y, w, value, h=None, color=SAGE, dash=None, **kw):
    element = dict(type='textBox', x=x, y=y, w=w, text=value,
                   fontSize=34, lineHeight=1.42, fontWeight=600,
                   fill='none', stroke=color, strokeWidth=2, radius=14)
    element.update(kw)
    if h is not None:
        element['h'] = h
    if dash:
        element['strokeDasharray'] = dash
    return element

def dim_h(x1, x2, y, color=OCHRE):
    return [line(x1,y,x2,y,color), line(x1,y-7,x1,y+7,color), line(x2,y-7,x2,y+7,color)]

def dim_v(x, y1, y2, color=OCHRE):
    return [line(x,y1,x,y2,color), line(x-7,y1,x+7,y1,color), line(x-7,y2,x+7,y2,color)]

def guides():
    return [
        rect(48,68,984,1282,BLUE,strokeDasharray='4 8',opacity=.28),
        *dim_v(932,0,68), text(684,20,230,'上 68px',28,OCHRE),
        *dim_h(0,48,1214), text(66,1198,230,'左 48px',28,OCHRE),
        *dim_h(1032,1080,1214), text(802,1198,212,'右 48px',28,OCHRE,align='right'),
        *dim_v(540,1350,1440), text(562,1390,248,'下 90px',28,OCHRE),
        box(48,1282,984,'内容安全区下缘  ·  y = 1350',68,BLUE,
            fontSize=30,fontWeight=500),
    ]

# Cover: a shared title baseline makes the two allowed gaps directly comparable.
cover = [
    text(642,110,360,'版式 DEMO  /  01',28,MUTED,align='right'),
    line(48,296,1032,296,BLUE,1.5,strokeDasharray='4 8',opacity=.7),
    box(48,332,424,'36px · 下限\n标题与内容更紧凑',164,SAGE),
    box(608,348,424,'52px · 上限\n标题与内容更舒展',164,BLUE,'8 6'),
    *dim_v(488,296,332), *dim_v(568,296,348),
    text(48,554,984,'同一条标题下缘，比较两种间距边界。',34,MUTED),
    text(48,638,570,'内容安全区',40,INK,700),
    text(640,644,392,'984 × 1282px',34,BLUE,600,align='right'),
    line(48,702,1032,702,SAGE,1.5),
    text(48,742,500,'左右各 48px',46,INK,650),
    text(608,752,424,'x = 48 → 1032',34,MUTED),
    text(48,836,500,'上 68 / 下 90px',40,INK,650),
    text(608,843,424,'y = 68 → 1350',34,MUTED),
    text(48,940,984,'边框分清内容，框内保留纸面。',36,INK,600),
    box(48,1000,469,'实线 · 鼠尾草绿',96,SAGE),
    box(563,1000,469,'虚线 · 雾蓝',96,BLUE,'8 6'),
    text(48,1130,984,'尺寸按排版框计算；所有数值单位均为 px。',28,MUTED),
]

learning = [
    text(48,256,984,'同组元素：比较 16px 与 24px',36,INK,650),
    text(48,316,424,'16px · 下限',30,SAGE,650),
    text(608,316,424,'24px · 上限',30,BLUE,650),
    box(48,362,204,'阅读',80,SAGE),
    box(268,362,204,'标记',80,SAGE),
    box(600,362,204,'阅读',80,BLUE,'8 6'),
    box(828,362,204,'标记',80,BLUE,'8 6'),
    *dim_h(252,268,466), *dim_h(804,828,466),
    text(48,492,424,'更紧凑',32,MUTED,align='center'),
    text(608,492,424,'多一点呼吸空间',32,MUTED,align='center'),
    line(48,562,1032,562,BLUE,1.5),
    text(48,596,984,'不同内容组：比较 24px 与 46px',36,INK,650),
    box(48,668,424,'阅读材料\n圈出关键词',124,SAGE),
    box(48,816,424,'合上材料\n试着复述',124,BLUE,'8 6'),
    box(608,668,424,'阅读材料\n圈出关键词',124,SAGE),
    box(608,838,424,'合上材料\n试着复述',124,BLUE,'8 6'),
    *dim_v(260,792,816), *dim_v(820,792,838),
    text(48,988,424,'24px · 组间下限',32,SAGE,650,align='center'),
    text(608,988,424,'46px · 组间上限',32,BLUE,650,align='center'),
    text(48,1074,984,'同一组保持相近，不同组留下分隔。\n本页间距均从一个框体边缘量到另一个。',32,MUTED),
]

thinking = [
    text(48,280,984,'左右各 18px，上下至少各 10px。',34,MUTED),
    text(88,338,320,'左 18px',28,OCHRE),
    text(712,338,280,'右 18px',28,OCHRE,align='right'),
    *dim_h(48,66,370), *dim_h(1014,1032,370),
    box(48,396,984,'先读清楚这页在说什么\n再判断每个元素放在哪里',color=SAGE,align='left',fontWeight=500),
    rect(66,406,948,82.28,OCHRE,strokeDasharray='2 6',opacity=.55),
    *dim_v(976,396,406), *dim_v(976,488.28,498.28),
    text(784,414,176,'上 10px',28,OCHRE),
    text(784,456,176,'下 10px',28,OCHRE),
    text(48,542,984,'两行文字让文本框自动增高至 102.28px。',32,MUTED),
    line(48,610,1032,610,BLUE,1.5),
    text(48,646,984,'单行时，还要看默认最小高度',36,INK,650),
    box(48,714,984,'默认最小高度 68px',color=BLUE,dash='8 6',align='left',fontWeight=500),
    rect(66,731,948,34,OCHRE,strokeDasharray='2 6',opacity=.55),
    text(48,818,984,'34px 单行文字在 68px 的框内垂直居中：',32,MUTED),
    text(48,870,984,'上下实际留白各 17px，仍不少于 10px。',32,MUTED),
    text(48,978,984,'这页想保留的判断',36,INK,650),
    text(48,1042,984,'先看文字能否清楚阅读，\n再在允许的范围内调整距离。',34,MUTED),
]

# Move each content group with its title, preserving internal spacing.
for elements, offset in [(cover,-64),(learning,-46),(thinking,-46)]:
    for index, element in enumerate(elements):
        delta = -14 if elements is cover and index == 0 else offset
        for key in ['y','y1','y2','cy']:
            if key in element:
                element[key] += delta

# Geometry checks measure the requested boundaries, not image glyph ink bounds.
measurements = {
    'canvas': [1080,1440], 'safeArea': [48,68,1032,1350],
    'titleTop': {'cover':156,'learning':124,'thinking':124},
    'margins': {'left':48,'right':1080-1032,'top':68,'bottom':1440-1350},
    'coverTitleToContent': [cover[2]['y']-(156+76),cover[3]['y']-(156+76)],
    'learningTitleToContent': learning[0]['y']-(124+54),
    'thinkingTitleToContent': thinking[0]['y']-(124+54),
    'withinGroup': [268-(48+204),828-(600+204)],
    'betweenGroups': [816-(668+124),838-(668+124)],
    'textBoxPadding': {'horizontal':18,'vertical':10},
    'twoLineBox': {'height':34+34*1.42+20,'actualVerticalPadding':10},
    'singleLineBox': {'height':68,'actualVerticalPadding':(68-34)/2},
}
assert list(measurements['margins'].values()) == [48,48,68,90]
assert measurements['coverTitleToContent'] == [36,52]
assert measurements['withinGroup'] == [16,24]
assert measurements['betweenGroups'] == [24,46]
assert measurements['learningTitleToContent'] == 32
assert measurements['thinkingTitleToContent'] == 56

pages = [
    dict(kind='cover',title='留白的边界',elements=guides()+cover),
    dict(kind='learning',title='间距怎样分出层次',elements=guides()+learning),
    dict(kind='thinking',title='框内留白也有边界',elements=guides()+thinking),
]
note = {'meta':{'topic':'最新技能的边距与间距边界演示',
    'publishTitle':'把留白的边界画给你看','nickname':'勤学慢思',
    'designPlanVersion':'demo-v2','coverPromise':'实际展示页面边距和间距的上下限'},
    'pages':pages}
(OUT/'note.json').write_text(json.dumps(note,ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'measurements.json').write_text(json.dumps(measurements,ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'design-plan.md').write_text('''# Demo 设计方案 · demo-v2

本次用户直接授权制作封面、学习篇、思考篇三张演示图片，主题由助手自定。目标是展示最新技能的真实边距和间距边界，不是待发布的正式文章。

- 封面：用同一条标题排版框下缘，比较 36px 与 52px 两种内容起点；标注安全区与四周边距。
- 学习篇：使用相同示例内容比较组内 16px / 24px、组间 24px / 46px。框体无填充，实线和虚线区分组别。
- 思考篇：演示默认左右 18px、上下 10px 的两行文本框；同时解释默认最小高度 68px 对单行可见留白的影响。
- 学习篇与思考篇的标题到首个正文分别采用原有范围的 32px 和 56px。
- 根据用户最新指定，顶部安全边距为 68px；封面主标题顶部为 156px，学习篇与思考篇为 124px。正文组随标题整体上移，页边尺寸标注与底部边界保持独立。
- 浅蓝虚线标示安全区，暖赭色尺寸线为技术标注，允许进入页边留白。固定页脚仍位于内容安全区下方。
- 所有尺寸按排版框与原语坐标计算，不声称汉字墨迹边界与字号框边界完全相同。上下 10px 为最小内边距；固定高度或最小高度可能增加可见留白。
- 不使用外部研究，不使用插画，不把间距偏好解释为普遍阅读效果定律。
''',encoding='utf-8')
(OUT/'content-source.md').write_text('''# 内容依据

用户要求的边距：左 48px、右 48px、上 68px、下 90px。
主标题排版框顶部：封面 156px，学习篇与思考篇 124px。
封面标题下缘至内容：36–52px；同组元素：16–24px；不同内容组：24–46px。
textBox 默认内边距：左右各 18px、上下各 10px。
最新技能保留的学习篇/思考篇标题间距：32–56px。
渲染器 textBox 默认最小高度 68px；文字使用垂直居中。34px 两行文字、行高 1.42 时内容高 82.28px，容器高 102.28px；单行 34px 文字在 68px 容器内上下各留 17px。
阅读、标记、复述仅是演示分组的示例文字。
''',encoding='utf-8')
(OUT/'publish.md').write_text('''# 发布标题

把留白的边界画给你看

## 发布正文

这是一组版式演示：让边距、同组间距、组间间距与文本框内边距都变成可以看见的尺寸。

封面比较 36px 与 52px；学习篇比较组内 16/24px 和组间 24/46px；思考篇展示默认内边距，以及最小高度对实际留白的影响。

图中尺寸按 1080×1440 原图的排版框计算，预览缩放后并非屏幕上的实际像素。

#版式设计 #图文排版 #勤学慢思
''',encoding='utf-8')
print(json.dumps(measurements,ensure_ascii=False,indent=2))
