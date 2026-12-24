/**
 * No996 Workbench Knowledge — optional first-run example content.
 *
 * Pure data + date helper (no IO). The library seeds these through its own
 * createProject/createDocument/setDelivery services when a brand-new, empty,
 * writable standard library is bootstrapped with `includeExamples`. Nothing
 * here runs code, calls a model, or contains personal data; every entry is
 * synthetic demo material the user can edit or delete like ordinary content.
 */
import { SKILLS_DIR, TOP_DIRS } from './config.js'

export const STARTER_EXAMPLES_VERSION = 1
export { SKILLS_DIR }

const topDir = (prefix, fallback) => TOP_DIRS.find((dir) => dir.name.startsWith(prefix))?.name || fallback

export const STARTER_BUSINESS_RULES_DIR = topDir('06-', '06-知识与方法论')
export const STARTER_WRITING_STYLE_DIR = topDir('07-', '07-内容资产')

function material(projectName, fileName, line) {
  return {
    name: fileName,
    content: `# ${fileName.replace(/\.md$/i, '')}\n\n> 演示示例资料，说明「${projectName}」项目的背景与当前进展，可直接编辑或替换为真实内容。\n\n${line}\n`,
  }
}

function deliveryDoc(fileName, line) {
  return {
    name: fileName,
    content: `# ${fileName.replace(/\.md$/i, '')}\n\n> 演示示例交付文档。\n\n${line}\n`,
  }
}

/**
 * Nine demo projects. `history` offsets are days relative to the seeding day
 * (0 = seeding day). `materials` always holds at least one document for
 * `02-项目资料`; `delivery` is null for AI 销冠系统 on purpose (empty state).
 */
export const STARTER_PROJECTS = [
  {
    key: 'project:超级智能体平台',
    name: '超级智能体平台',
    category: '工具与网站',
    goal: '让用户更容易查看 AI 记忆和业务资料。',
    owner: '林悦（产品团队）',
    next: '核对知识库四个页面的布局，收集反馈。',
    background: '早期页面把记忆、资料和运行信息挤在一起，用户很难找到手头的项目和交付。',
    currentProgress: '记忆第二版已可预览，正在优化知识库。',
    completed: '记忆第二版已可预览，支持查看、确认和管理自动记忆。',
    doing: '重新设计业务项目页，让用户点一次就能看到项目全貌和进展。',
    history: [
      { offsetDays: 0, text: '根据用户反馈，重做业务项目的阅读方式。' },
      { offsetDays: 0, text: '完成记忆第二版预览，恢复自动记忆栏目。' },
      { offsetDays: -1, text: '完成知识库接入，确认记忆与知识库的分工。' },
      { offsetDays: -7, text: '建立项目，确定首批内容创作场景。' },
    ],
    materials: [
      material('超级智能体平台', '自动记忆页面草图.md', '自动记忆页面草图：先说明 AI 从对话中整理建议，用户确认后再保存。'),
      material('超级智能体平台', '知识库页面方案.md', '知识库页面方案：总控台、业务项目、技能库与最近更新四页互相衔接。'),
      material('超级智能体平台', '记忆模块反馈记录.md', '记忆模块反馈记录：用户希望一次看清项目全貌和进展。'),
    ],
    delivery: deliveryDoc('记忆页面交互预览.md', '可切换三个栏目，查看记忆建议和使用记录。'),
  },
  {
    key: 'project:上海 AI 分享会',
    name: '上海 AI 分享会',
    category: '活动',
    goal: '让企业负责人体验 AI 助理的日常用法。',
    owner: '活动组',
    next: '确认现场演示顺序和设备。',
    background: '企业负责人希望从真实业务场景了解 AI 能做什么。',
    currentProgress: '演示流程已排好，场地和时间已确定。',
    completed: '演示流程已排好，场地和时间已确认。',
    doing: '正在安排各环节的讲解人和演示设备。',
    history: [
      { offsetDays: 0, text: '演示流程已排好，场地和时间已确定。' },
      { offsetDays: -2, text: '收集参会者的问题，选定现场案例。' },
      { offsetDays: -5, text: '启动项目，明确本阶段目标。' },
    ],
    materials: [
      material('上海 AI 分享会', '演示设备清单.md', '演示设备清单：投影、音响、演示电脑与备用网络。'),
    ],
    delivery: deliveryDoc('现场演示流程单.md', '包含开场、案例演示、互动体验三个环节。'),
  },
  {
    key: 'project:公众号内容运营',
    name: '公众号内容运营',
    category: '内容',
    goal: '每周发布一篇企业 AI 应用案例。',
    owner: '内容组',
    next: '补充客户案例中的操作步骤。',
    background: '团队积累了不少客户案例，需要稳定地整理成读者能复用的内容。',
    currentProgress: '本周选题已定，第一篇案例完成初稿。',
    completed: '本周选题已定，第一篇案例已完成初稿。',
    doing: '正在核实案例细节，准备配图。',
    history: [
      { offsetDays: -1, text: '本周选题已定，第一篇案例完成初稿。' },
      { offsetDays: -3, text: '完成第一批客户访谈。' },
      { offsetDays: -6, text: '启动项目，明确本阶段目标。' },
    ],
    materials: [
      material('公众号内容运营', '选题讨论稿.md', '选题讨论稿：本周主题为企业团队如何积累可复用的工作经验。'),
    ],
    delivery: deliveryDoc('本周选题清单.md', '本周主题为企业团队如何积累可复用的工作经验。'),
  },
  {
    key: 'project:AI 销冠系统',
    name: 'AI 销冠系统',
    category: '工具与网站',
    goal: '帮助销售团队整理客户需求和跟进事项。',
    owner: '销售组',
    next: '核对首版客户需求分类。',
    background: '客户信息散落在多次沟通中，销售接手时难以掌握需求。',
    currentProgress: '客户需求已分成四类。',
    completed: '客户需求已拆分为四类。',
    doing: '正用历史沟通样例检查分类。',
    history: [
      { offsetDays: -1, text: '客户需求已分成四类。' },
      { offsetDays: -4, text: '整理了销售团队的典型沟通记录。' },
      { offsetDays: -7, text: '启动项目，明确本阶段目标。' },
    ],
    materials: [
      material('AI 销冠系统', '客户需求分类初稿.md', '客户需求分类初稿：按预算、场景、决策人和时间四类整理。'),
    ],
    delivery: null,
  },
  {
    key: 'project:直播运营',
    name: '直播运营',
    category: '内容',
    goal: '把直播复盘结论用到下一场直播。',
    owner: '运营组',
    next: '选出三段值得复用的讲解片段。',
    background: '每次直播的经验很难传到下一场。',
    currentProgress: '已完成上一场直播复盘，整理出六段候选片段。',
    completed: '已完成上一场直播复盘，整理出六段候选片段。',
    doing: '正在比较不同讲解片段的观众反馈。',
    history: [
      { offsetDays: -3, text: '已完成上一场直播复盘。' },
      { offsetDays: -5, text: '整理直播转写稿和观众提问。' },
      { offsetDays: -8, text: '启动项目，明确本阶段目标。' },
    ],
    materials: [
      material('直播运营', '脚本草稿.md', '脚本草稿：下一场直播的开场与排品顺序。'),
    ],
    delivery: deliveryDoc('直播复盘报告.md', '整理了产品出场顺序、讲解亮点和观众问题。'),
  },
  {
    key: 'project:小红书账号运营',
    name: '小红书账号运营',
    category: '内容',
    goal: '完成首批笔记测试。',
    owner: '内容组',
    next: '对比前三篇笔记的收藏和评论。',
    background: '用户反馈分散在多篇笔记下，需要统一测试后再放大。',
    currentProgress: '首批三篇笔记已发布。',
    completed: '首批三篇笔记已发布。',
    doing: '正在整理《笔记测试计划》的反馈。',
    history: [
      { offsetDays: -4, text: '首批三篇笔记已发布。' },
      { offsetDays: -6, text: '确定本阶段目标，整理了第一批项目资料。' },
      { offsetDays: -9, text: '启动项目，明确本阶段目标。' },
    ],
    materials: [
      material('小红书账号运营', '笔记测试记录.md', '笔记测试记录：首批三篇笔记的发布与互动情况。'),
    ],
    delivery: deliveryDoc('笔记测试计划.md', '按主题测试三篇笔记的收藏和评论表现。'),
  },
  {
    key: 'project:企业 AI 实战课',
    name: '企业 AI 实战课',
    category: '课程',
    goal: '让学员独立完成工作流。',
    owner: '教研组',
    next: '为第二节课录制操作示范。',
    background: '学员想跟着真实操作完成练习，而不是只听概念。',
    currentProgress: '课程大纲已定，第一节演示已录制。',
    completed: '课程大纲已定，第一节演示已录制。',
    doing: '正在整理《课程大纲》的反馈。',
    history: [
      { offsetDays: -5, text: '课程大纲已定，第一节演示已录制。' },
      { offsetDays: -7, text: '确定本阶段目标，整理了第一批项目资料。' },
      { offsetDays: -10, text: '启动项目，明确本阶段目标。' },
    ],
    materials: [
      material('企业 AI 实战课', '课程资料.md', '课程资料：第一节演示的操作步骤与练习。'),
    ],
    delivery: deliveryDoc('课程大纲.md', '课程大纲：从认识工具到独立完成一个工作流。'),
  },
  {
    key: 'project:客户案例库',
    name: '客户案例库',
    category: '工具与网站',
    goal: '让销售快速找到适用案例。',
    owner: '销售组',
    next: '补充零售行业客户的使用反馈。',
    background: '不同销售重复寻找同一批案例，口径也不统一。',
    currentProgress: '案例已按行业分类。',
    completed: '案例已按行业分类。',
    doing: '正在整理《案例分类表》的反馈。',
    history: [
      { offsetDays: -6, text: '案例已按行业分类。' },
      { offsetDays: -8, text: '确定本阶段目标，整理了第一批项目资料。' },
      { offsetDays: -11, text: '启动项目，明确本阶段目标。' },
    ],
    materials: [
      material('客户案例库', '案例收集清单.md', '案例收集清单：按行业待补的客户使用反馈。'),
    ],
    delivery: deliveryDoc('案例分类表.md', '按行业、规模和使用场景分类的案例表。'),
  },
  {
    key: 'project:杭州线下沙龙',
    name: '杭州线下沙龙',
    category: '活动',
    goal: '确定沙龙议程。',
    owner: '活动组',
    next: '确认分享嘉宾和到场时间。',
    background: '本地企业希望面对面交流经验。',
    currentProgress: '首轮邀请函已发送。',
    completed: '首轮邀请函已发送。',
    doing: '正在整理《邀请函》的反馈。',
    history: [
      { offsetDays: -7, text: '首轮邀请函已发送。' },
      { offsetDays: -9, text: '确定本阶段目标，整理了第一批项目资料。' },
      { offsetDays: -12, text: '启动项目，明确本阶段目标。' },
    ],
    materials: [
      material('杭州线下沙龙', '沙龙议程草案.md', '沙龙议程草案：主题分享与自由交流的安排。'),
    ],
    delivery: deliveryDoc('邀请函.md', '首轮邀请函已发送，等待确认到场。'),
  },
]

/** Two free-standing demo documents outside the project tree. */
export const STARTER_DOCS = [
  {
    key: 'doc:演示业务规则',
    dir: STARTER_BUSINESS_RULES_DIR,
    name: '演示业务规则.md',
    content: '# 演示业务规则\n\n> 演示示例文档，用来说明业务资料在知识库中的基本放法，可直接编辑或替换。\n\n- 一份原件只维护一个正式位置，其他位置用链接引用。\n- 项目进展先写「当前进展 / 已完成 / 正在做 / 下一步」，再补资料和交付。\n- 演示内容与真实业务内容分开存放。\n',
  },
  {
    key: 'doc:演示写作风格',
    dir: STARTER_WRITING_STYLE_DIR,
    name: '演示写作风格.md',
    content: '# 演示写作风格\n\n> 演示示例文档，用来说明写作风格资料在知识库中的基本放法，可直接编辑或替换。\n\n- 标题先说清读者能得到什么，避免夸张和催促。\n- 正文用自然语气，少用感叹号。\n- 示例只表达风格倾向，不代表任何具体作者。\n',
  },
]

/** Six display-only skill descriptions under `SKILLS_DIR` (SKILL.md only). */
export const STARTER_SKILLS = [
  {
    key: 'skill:小红书笔记写作',
    dirName: '小红书笔记写作',
    name: 'space-xhs-writer',
    displayName: '小红书笔记写作',
    description: '把产品、经历或素材写成一篇完整的小红书笔记。',
    category: '内容创作',
    input: '主题、产品介绍或一段个人经历',
    output: '笔记正文、开头、互动结尾、标签和自检结果',
    example: '把我第一次给企业做 AI 培训的经历写成小红书笔记。',
  },
  {
    key: 'skill:直播整场策划',
    dirName: '直播整场策划',
    name: 'helin-livestream-planning-master',
    displayName: '直播整场策划',
    description: '从预热到排品，规划一场带货或获客直播。',
    category: '直播电商',
    input: '直播平台、目标和产品清单',
    output: '整场直播方案，或单独的预热、排品方案',
    example: '帮我策划一场视频号知识付费直播，重点安排开场和排品。',
  },
  {
    key: 'skill:公众号长文排版',
    dirName: '公众号长文排版',
    name: 'wechat-longform-formatter',
    displayName: '公众号长文排版',
    description: '为已有文章选择版式，生成可预览的公众号排版。',
    category: '内容创作',
    input: '已写好的公众号文章与风格偏好',
    output: '标题、排版正文和可打开的 HTML 文件',
    example: '保留文章原文，帮我排成适合手机阅读的公众号文章。',
  },
  {
    key: 'skill:访谈视频包装',
    dirName: '访谈视频包装',
    name: 'video-wrapper',
    displayName: '访谈视频包装',
    description: '根据字幕设计花字、人物介绍和章节标题。',
    category: '视频制作',
    input: '访谈视频与对应字幕',
    output: '先给出包装建议，确认后再渲染视频',
    example: '给这段访谈设计人物介绍和章节标题，先给我看建议。',
  },
  {
    key: 'skill:小红书标题生成',
    dirName: '小红书标题生成',
    name: 'space-xhs-title',
    displayName: '小红书标题生成',
    description: '为同一个选题生成多个标题，并比较搜索词和人群匹配度。',
    category: '内容创作',
    input: '主题、笔记草稿或现有标题',
    output: '候选标题、评分和比较结果',
    example: '为这段 AI 办公笔记起一组标题，说明哪些更适合企业老板。',
  },
  {
    key: 'skill:直播带货复盘',
    dirName: '直播带货复盘',
    name: 'helin-analyze-livestream-commerce',
    displayName: '直播带货复盘',
    description: '从直播转写稿里找出排品顺序和促单环节。',
    category: '直播电商',
    input: '中文直播带货回放转写稿',
    output: '带有原文依据的直播拆解报告',
    example: '按商品出场顺序拆解这场直播，标出每次促单的话术。',
  },
]

export function starterSkillContent(skill) {
  const lines = [
    '---',
    `name: ${skill.name}`,
    `description: ${skill.description}`,
    `display_name: ${skill.displayName}`,
    `category: ${skill.category}`,
    `input: ${skill.input}`,
    `output: ${skill.output}`,
    `example: ${skill.example}`,
    '---',
    '',
    `# ${skill.displayName}`,
    '',
    skill.description,
    '',
    `## 你提供\n\n${skill.input}`,
    '',
    `## 你得到\n\n${skill.output}`,
    '',
    `## 使用示例\n\n“${skill.example}”`,
    '',
  ]
  return lines.join('\n')
}

/** Resolve a project's relative history offsets into dated entries for `day`. */
export function starterHistoryFor(project, day = new Date()) {
  const base = new Date(day.getFullYear(), day.getMonth(), day.getDate())
  return (project.history || []).map((entry) => {
    const date = new Date(base)
    date.setDate(date.getDate() + (Number(entry.offsetDays) || 0))
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const dayOfMonth = String(date.getDate()).padStart(2, '0')
    return { date: `${date.getFullYear()}-${month}-${dayOfMonth}`, text: entry.text }
  })
}
