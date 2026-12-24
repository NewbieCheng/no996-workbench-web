/**
 * No996 Workbench Knowledge — shared Host configuration.
 *
 * Pure constants only (no imports, no IO): public plugin/directory contract,
 * size limits, extension allow-lists, templates and messages. `src/host.js`
 * re-exports the public subset unchanged.
 */
export const name = 'no996-workbench-knowledge'
export const inject = ['webServer', 'connection']
export const PLUGIN_ID = 'no996-workbench-knowledge'
export const PLUGIN_VERSION = '0.4.0'
export const API_PREFIX = '/api/workbench-knowledge'
export const DATA_ROOT_ENV = 'WORKBENCH_KNOWLEDGE_DATA_ROOT'
export const WORKBENCH_DATA_ENV = 'NO996_WORKBENCH_DATA_ROOT'
export const FALLBACK_WORKBENCH_DATA_ENV = 'WORKBENCH_DATA_ROOT'
export const SETTINGS_DIR_ENV = 'NO996_KNOWLEDGE_SETTINGS_DIR'
export const LIBRARY_DIRNAME = '超级AI助理'
export const META_DIR = '.no996'
export const SKILLS_DIR = '08-AI工具与工作流/01-Skills技能库'
export const ARCHIVE_DIR = '10-历史归档'
export const LOCK_FILE = 'host.lock'
export const STATE_FILE = 'knowledge-state.json'
export const MAX_CHANGES = 200
export const MAX_DRAFTS = 10
/* M2 optional Host-internal bridge service (never exposed over HTTP). */
export const BRIDGE_SERVICE = 'no996KnowledgeV1'
export const BRIDGE_CONTRACT_VERSION = 1
export const KNOWLEDGE_BRIDGE_SERVICE = BRIDGE_SERVICE
export const KNOWLEDGE_BRIDGE_VERSION = BRIDGE_CONTRACT_VERSION
export const KNOWLEDGE_DOC_ID_PREFIX = 'kb:'
export const KNOWLEDGE_INBOX_PREFIX = '03-收集箱/'
export const KNOWLEDGE_COLLECTION_DIR = '03-收集箱/03-聊天记录'
export const KNOWLEDGE_COLLECTION_DEDUPE_PREFIX = 'memory:'
export const BRIDGE_DEFAULT_LIMIT = 5
export const BRIDGE_MAX_LIMIT = 50
export const BRIDGE_MAX_QUERY_CHARS = 200
export const BRIDGE_MAX_TURN_KEY = 200
export const BRIDGE_MAX_SESSION_ID = 200
export const BRIDGE_MAX_COLLECTION_TITLE = 60
export const BRIDGE_MAX_COLLECTION_CONTENT = 4000
export const BRIDGE_MAX_COLLECTION_SOURCES = 20
export const BRIDGE_MAX_EXCERPT_CHARS = 240
export const BRIDGE_MAX_HASH_BYTES = 8 * 1024 * 1024
export const BRIDGE_MAX_CANDIDATES = 200
export const MAX_BODY_BYTES = 2 * 1024 * 1024
export const MAX_TEXT_BYTES = 1024 * 1024
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024
export const MAX_WAIT_MS = 25000
export const DEFAULT_POLL_MS = 2500
export const DEBOUNCE_MS = 120
export const TEXT_EXT = new Set(['.md', '.markdown', '.txt', '.json', '.jsonl', '.yaml', '.yml', '.csv'])
export const EDITABLE_EXT = new Set(['.md', '.markdown', '.txt', '.json', '.jsonl', '.yaml', '.yml', '.csv'])
export const IMAGE_MIME = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.avif', 'image/avif'],
  ['.bmp', 'image/bmp'],
  ['.svg', 'image/svg+xml'],
])
export const SKIP_DIRS = new Set([META_DIR, '.git', 'node_modules'])
export const SKIP_DIRS_LOWER = new Set([...SKIP_DIRS].map((entry) => entry.toLowerCase()))
export const RESERVED_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
export const MARKDOWN_EXT = new Set(['.md', '.markdown'])
export const MAX_BOOTSTRAP_JOBS = 30
export const MAX_TURN_SOURCES = 500
export const MAX_TURN_SOURCE_ITEMS = 100

/** The boss' 11 top-level directories and optional second-level templates. */
export const TOP_DIRS = [
  { name: '00-总控台', desc: '我要去哪里？目标、负责人、下一步、最新交付入口', children: ['01-战略与方向', '02-年度目标', '03-季度与月度计划', '04-任务与待办', '05-项目管理', '06-重要决策', '07-经营数据', '08-系统管理规则'] },
  { name: '01-关于我', desc: '我是谁？长期事实、原则、写作与协作偏好', children: ['01-个人档案', '02-人生经历', '03-职业与项目经历', '04-价值观与原则', '05-思维与判断方式', '06-能力与资源', '07-表达与写作风格', '08-工作习惯与偏好', '09-人脉与社会关系'] },
  { name: '02-用户与客户', desc: '我为谁服务？客户档案、需求、承诺与反馈', children: ['01-用户画像', '02-用户需求与痛点', '03-用户原话与反馈', '04-用户行为与数据', '05-客户档案', '06-客户沟通记录', '07-成交与流失分析', '08-用户洞察'] },
  { name: '03-收集箱', desc: '最近收到了什么？待整理、来源未明的资料', children: ['01-随手记录', '02-录音与转写', '03-聊天记录', '04-文章与链接', '05-图片与截图', '06-文件与资料', '07-待确认与待分类'] },
  { name: '04-业务项目', desc: '正在推进什么？执行、会议、交付与复盘', children: ['01-品牌与市场', '02-用户运营', '03-产品与服务', '04-客户交付', '05-销售与渠道', '06-技术与研发', '07-商务合作', '08-公司经营与管理', '09-新业务探索'] },
  { name: '05-学习与情报', desc: '外部有哪些值得关注的信息，保留原文出处', children: ['01-专业社群与协会', '02-付费课程', '03-书籍与阅读', '04-行业研究', '05-商业情报', '06-对标研究', '07-AI前沿动态', '08-优秀商业案例', '09-外部专家与观点'] },
  { name: '06-知识与方法论', desc: '已经掌握了什么？方法、适用条件与验证结果', children: ['01-商业认知与战略', '02-AI应用与落地', '03-品牌与定位', '04-内容创作', '05-流量与获客', '06-用户运营', '07-销售与成交', '08-产品与服务设计', '09-咨询与交付', '10-运营与交付质量', '11-组织与管理', '12-思维模型与决策'] },
  { name: '07-内容资产', desc: '可复用的内容、故事、案例与视觉素材', children: ['01-故事库', '02-观点与认知库', '03-案例库', '04-金句与表达库', '05-选题库', '06-标题与开头库', '07-爆款素材库', '08-图文内容库', '09-视频内容库', '10-直播与演讲库', '11-图片与视觉资产', '12-已发布内容索引'] },
  { name: '08-AI工具与工作流', desc: '已验证的工具、模板、技能、提示词与工作流', children: ['01-Skills技能库', '02-提示词库', '03-AI智能体', '04-自动化工作流', '05-MCP与数据连接', '06-本地应用与工具', '07-标准模板库', '08-工具使用教程', '09-系统配置', '10-测试与迭代'] },
  { name: '09-复盘与成长', desc: '每日记录、复盘、反馈与认知变化', children: ['01-每日记录', '02-每周复盘', '03-月度复盘', '04-季度复盘', '05-年度复盘', '06-项目复盘汇总', '07-重要事件反思', '08-认知变化', '09-灵感与新机会', '10-AI协作与改进'] },
  { name: '10-历史归档', desc: '过去发生过什么？已结束、暂停或替代的资料', children: ['01-已结束项目', '02-暂停项目', '03-历史业务资料', '04-旧版本文档', '05-停用工具与工作流', '06-历史系统配置', '07-历史备份'] },
]

export const PROJECT_SUBDIRS = ['00-项目说明', '01-目标与计划', '02-项目资料', '03-执行与进度', '04-会议与决策', '05-成果与交付', '06-数据与反馈', '07-项目复盘']

export const PROJECT_INDEX_REL = '00-总控台/05-项目管理/项目索引.md'
export const GUIDE_REL = '00-总控台/08-系统管理规则/目录规则.md'
export const GUIDE_DIR_REL = '00-总控台/08-系统管理规则'

/*
 * Persona = ordinary Markdown documents in the bound knowledge library.
 * `kind: persona` marks a formal role document, `kind: persona-template`
 * marks a reusable template. Legacy documents under `01-关于我/` (outside the
 * template folder) without an explicit `kind` stay recognized as personas.
 * The template folder is always a root-relative path inside the library.
 */
export const PERSONA_DIR = '01-关于我'
export const PERSONA_TEMPLATE_SUBDIR = '人设模板'
export const PERSONA_TEMPLATE_DIR = `${PERSONA_DIR}/${PERSONA_TEMPLATE_SUBDIR}`
export const PERSONA_KIND = 'persona'
export const PERSONA_TEMPLATE_KIND = 'persona-template'
export const PERSONA_TEMPLATE_VERSION = 1
export const PERSONA_TEMPLATE_ASSETS_SUBDIR = 'templates/persona'
export const PERSONA_LEGACY_ARCHIVE_DIR = '01-关于我/01-个人档案'
