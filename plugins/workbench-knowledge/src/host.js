/**
 * No996 Workbench Knowledge — official DSH Web Host half.
 *
 * Local-first Markdown knowledge library following the boss' 11 top-level
 * directory framework. Markdown files are the source of truth; `.no996/`
 * only stores rebuildable metadata (including the single-writer lock file).
 * The Host watches the library root and increments `revision` on every real
 * add/change/remove so panels refresh without manual reloads.
 *
 * This file is bundled by `scripts/build.mjs` into `lib/host.js`; only Node
 * built-ins stay external.
 */
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, unlinkSync, watch, writeFileSync } from 'node:fs'
import { access, copyFile, lstat, mkdir, readFile, readdir, realpath, rename, rm, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join, parse as parsePath, relative, resolve, sep } from 'node:path'

export const name = 'no996-workbench-knowledge'
export const inject = ['webServer', 'connection']
export const PLUGIN_ID = 'no996-workbench-knowledge'
export const PLUGIN_VERSION = '0.3.0'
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
const BRIDGE_MAX_EXCERPT_CHARS = 240
const BRIDGE_MAX_HASH_BYTES = 8 * 1024 * 1024
const BRIDGE_MAX_CANDIDATES = 200
const MAX_BODY_BYTES = 2 * 1024 * 1024
const MAX_TEXT_BYTES = 1024 * 1024
const MAX_IMAGE_BYTES = 8 * 1024 * 1024
const MAX_WAIT_MS = 25000
const DEFAULT_POLL_MS = 2500
const DEBOUNCE_MS = 120
const TEXT_EXT = new Set(['.md', '.markdown', '.txt', '.json', '.jsonl', '.yaml', '.yml', '.csv'])
const EDITABLE_EXT = new Set(['.md', '.markdown', '.txt', '.json', '.jsonl', '.yaml', '.yml', '.csv'])
const IMAGE_MIME = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.avif', 'image/avif'],
  ['.bmp', 'image/bmp'],
  ['.svg', 'image/svg+xml'],
])
const SKIP_DIRS = new Set([META_DIR, '.git', 'node_modules'])
const SKIP_DIRS_LOWER = new Set([...SKIP_DIRS].map((entry) => entry.toLowerCase()))
const RESERVED_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const MARKDOWN_EXT = new Set(['.md', '.markdown'])
const MAX_BOOTSTRAP_JOBS = 30
const MAX_TURN_SOURCES = 500
const MAX_TURN_SOURCE_ITEMS = 100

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

const PROJECT_INDEX_REL = '00-总控台/05-项目管理/项目索引.md'
const GUIDE_REL = '00-总控台/08-系统管理规则/目录规则.md'
const GUIDE_DIR_REL = '00-总控台/08-系统管理规则'

/* ------------------------------- utilities ------------------------------- */

function sha256(input) {
  return createHash('sha256').update(input).digest('hex')
}

function samePath(a, b) {
  const left = resolve(a)
  const right = resolve(b)
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
}

export function isWithin(root, candidate) {
  const rel = relative(resolve(root), resolve(candidate))
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}

function envValue(env, key) {
  const value = env?.[key]
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

export function settingsDir(env = process.env) {
  const explicit = envValue(env, SETTINGS_DIR_ENV)
  if (explicit && isAbsolute(explicit)) return resolve(explicit)
  const dshHome = envValue(env, 'DSH_HOME')
  if (dshHome && isAbsolute(dshHome)) return join(resolve(dshHome), 'plugin-data')
  return join(homedir(), '.no996-workbench', 'plugin-data')
}

function pathSegments(value) {
  return String(value ?? '').split(/[\\/]+/).filter(Boolean)
}

function memorySegmentConflict(value) {
  const lower = pathSegments(value).map((part) => part.toLowerCase())
  if (lower.includes(META_DIR)) return true
  if (lower.includes('mybrain')) return true
  for (let i = 0; i < lower.length - 1; i += 1) {
    if (lower[i] === 'workbench' && lower[i + 1] === 'memory-engine') return true
  }
  return false
}

function containsMemoryStore(root) {
  try {
    if (existsSync(join(root, 'MyBrain'))) return true
    if (existsSync(join(root, 'workbench', 'memory-engine'))) return true
    if (existsSync(join(root, 'memory-engine'))) return true
  } catch {
    // best effort filesystem probe
  }
  return false
}

export function validateRoot(raw, env = process.env) {
  if (typeof raw !== 'string' || raw.trim().length === 0) return { ok: false, code: 'DATA_ROOT_REQUIRED' }
  if (raw.includes('\0')) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  const value = raw.trim().replace(/^"(.*)"$/, '$1').trim()
  if (!value) return { ok: false, code: 'DATA_ROOT_REQUIRED' }
  if (!isAbsolute(value)) return { ok: false, code: 'DATA_ROOT_NOT_ABSOLUTE' }
  let root
  try {
    root = resolve(value)
  } catch {
    return { ok: false, code: 'DATA_ROOT_NOT_ABSOLUTE' }
  }
  if (parsePath(root).root === root) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  const forbidden = []
  try {
    forbidden.push(homedir())
  } catch {
    // homedir is best-effort
  }
  const dshHome = envValue(env, 'DSH_HOME')
  if (dshHome && isAbsolute(dshHome)) forbidden.push(resolve(dshHome))
  for (const entry of forbidden) {
    if (samePath(root, entry)) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
  }
  if (memorySegmentConflict(root)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
  let real = null
  try {
    if (existsSync(root)) real = realpathSync(root)
  } catch {
    real = null
  }
  if (real) {
    if (parsePath(real).root === real) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
    for (const entry of forbidden) {
      if (samePath(real, entry)) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
    }
    if (memorySegmentConflict(real)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
    if (containsMemoryStore(real)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
  } else {
    // Missing root: resolve its nearest existing ancestor so a parent symlink/junction
    // cannot smuggle a not-yet-created library into MyBrain or the memory engine.
    try {
      let ancestor = dirname(root)
      while (ancestor && !existsSync(ancestor)) {
        const parent = dirname(ancestor)
        if (parent === ancestor) break
        ancestor = parent
      }
      if (ancestor && existsSync(ancestor)) {
        const realAncestor = realpathSync(ancestor)
        const tail = relative(ancestor, root)
        const realCandidate = tail ? join(realAncestor, tail) : realAncestor
        if (parsePath(realCandidate).root === realCandidate) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
        for (const entry of forbidden) {
          if (samePath(realCandidate, entry)) return { ok: false, code: 'DATA_ROOT_UNSAFE' }
        }
        if (memorySegmentConflict(realCandidate)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
      }
    } catch {
      // best effort ancestor probe
    }
  }
  if (containsMemoryStore(root)) return { ok: false, code: 'DATA_ROOT_CONFLICT_MEMORY' }
  return { ok: true, root }
}

/**
 * Root precedence (lead ruling / task-1):
 *   config.dataRoot > explicit WORKBENCH_KNOWLEDGE_DATA_ROOT env >
 *   persisted desktop setting > NO996_WORKBENCH_DATA_ROOT sibling suggestion
 *   (`<workbench>/超级AI助理`, never created until confirmation).
 */
export function resolveConfiguredRoot(config = {}, env = process.env, settings = {}) {
  const direct = typeof config?.dataRoot === 'string' && config.dataRoot.trim() ? config.dataRoot.trim() : null
  if (direct) return { ...validateRoot(direct, env), source: 'config' }
  const explicit = envValue(env, DATA_ROOT_ENV)
  if (explicit) return { ...validateRoot(explicit, env), source: `env:${DATA_ROOT_ENV}` }
  const persisted = typeof settings?.dataRoot === 'string' && settings.dataRoot.trim() ? settings.dataRoot.trim() : null
  if (persisted) return { ...validateRoot(persisted, env), source: 'settings' }
  const workbench = envValue(env, WORKBENCH_DATA_ENV) || envValue(env, FALLBACK_WORKBENCH_DATA_ENV)
  if (workbench && isAbsolute(workbench)) {
    const proposed = join(resolve(workbench), LIBRARY_DIRNAME)
    return { ...validateRoot(proposed, env), source: 'workbench' }
  }
  return { ok: false, code: 'DATA_ROOT_UNCONFIGURED', root: null, source: null }
}

export function parseFrontmatter(text) {
  const src = String(text ?? '').replace(/^\uFEFF/, '')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src)
  if (!match) return { data: {}, body: src, hasFrontmatter: false }
  const data = {}
  const lines = match[1].split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i])
    if (!m) continue
    let value = m[2].trim()
    if (/^[|>][+-]?$/.test(value)) {
      const block = []
      let j = i + 1
      while (j < lines.length && (/^\s+/.test(lines[j]) || lines[j].trim() === '')) {
        block.push(lines[j].replace(/^\s+/, ''))
        j += 1
      }
      i = j - 1
      value = block.join(' ').trim()
    } else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    data[m[1]] = value
  }
  return { data, body: src.slice(match[0].length), hasFrontmatter: true }
}

export function safeRel(input) {
  if (typeof input !== 'string' || !input.trim()) return null
  const raw = input.trim().replace(/\\/g, '/')
  if (raw.includes('\0') || /[\x00-\x1f\x7f]/.test(raw)) return null
  if (raw.startsWith('/') || /^[A-Za-z]:/.test(raw)) return null
  if (/[<>:"|?*]/.test(raw)) return null
  const parts = raw.split('/').filter((p) => p !== '' && p !== '.')
  if (parts.length === 0) return null
  for (const part of parts) {
    if (part === '..') return null
    if (part.endsWith('.') || part.endsWith(' ')) return null
    const lower = part.toLowerCase()
    const stripped = lower.replace(/[. ]+$/g, '')
    if (SKIP_DIRS_LOWER.has(lower) || SKIP_DIRS_LOWER.has(stripped)) return null
  }
  return parts.join('/')
}

export function safeName(input) {
  if (typeof input !== 'string') return null
  const value = input.trim()
  if (!value || value.length > 120) return null
  if (/[<>:"/\\|?*\x00-\x1f\x7f]/.test(value)) return null
  if (value === '.' || value === '..' || value.endsWith('.') || value.endsWith(' ')) return null
  const base = value.split('.')[0].trim().toLowerCase()
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(base)) return null
  return value
}

function normalizeSubdirRequests(subdirs) {
  if (subdirs === undefined || subdirs === null) return []
  if (!Array.isArray(subdirs)) throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 必须是字符串数组')
  const out = []
  for (const item of subdirs) {
    if (typeof item !== 'string') throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 含有无效项')
    const raw = item.trim().replace(/\\/g, '/')
    if (!raw || raw.includes('\0') || raw.startsWith('/') || /^[A-Za-z]:/.test(raw)) {
      throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 含有非法路径')
    }
    const segs = raw.split('/').filter((part) => part !== '' && part !== '.')
    if (segs.length === 0 || segs.some((part) => part === '..')) throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 含有非法路径')
    if (segs.length === 1) {
      if (!TOP_DIRS.some((dir) => dir.name === segs[0])) throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 含有未定义的顶级目录')
      out.push(segs[0])
    } else if (segs.length === 2) {
      const top = TOP_DIRS.find((dir) => dir.name === segs[0])
      if (!top || !top.children.includes(segs[1])) throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 只能引用模板内的二级目录')
      out.push(`${segs[0]}/${segs[1]}`)
    } else {
      throw new KnowledgeError(400, 'INVALID_SUBDIRS', 'subdirs 只能引用模板内的目录')
    }
  }
  return [...new Set(out)]
}

function nowIso() {
  return new Date().toISOString()
}

function pathExt(rel) {
  return extname(rel).toLowerCase()
}

function isTextPath(rel) {
  return TEXT_EXT.has(pathExt(rel))
}

function isEditablePath(rel) {
  return EDITABLE_EXT.has(pathExt(rel))
}

function isImagePath(rel) {
  return IMAGE_MIME.has(pathExt(rel))
}

function matchesBytes(buf, bytes, offset = 0) {
  if (buf.length < offset + bytes.length) return false
  for (let i = 0; i < bytes.length; i += 1) {
    if (buf[offset + i] !== bytes[i]) return false
  }
  return true
}

/** Check the declared image extension against the file's leading bytes. */
function looksLikeImage(ext, buf) {
  switch (ext) {
    case '.png': return matchesBytes(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    case '.jpg':
    case '.jpeg': return matchesBytes(buf, [0xff, 0xd8, 0xff])
    case '.gif': return matchesBytes(buf, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || matchesBytes(buf, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
    case '.webp': return matchesBytes(buf, [0x52, 0x49, 0x46, 0x46]) && matchesBytes(buf, [0x57, 0x45, 0x42, 0x50], 8)
    case '.bmp': return matchesBytes(buf, [0x42, 0x4d])
    case '.avif': {
      if (!matchesBytes(buf, [0x66, 0x74, 0x79, 0x70], 4)) return false
      const brand = buf.subarray(8, 12).toString('latin1')
      return brand === 'avif' || brand === 'avis'
    }
    case '.svg': {
      const head = buf.subarray(0, 4096).toString('utf8').replace(/^\uFEFF/, '').trimStart()
      if (!/^(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(head)) return false
      return !/<script[\s>]/i.test(head) && !/<!ENTITY/i.test(head)
    }
    default: return false
  }
}

function own(object, key) {
  return Boolean(object) && Object.prototype.hasOwnProperty.call(object, key)
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function oneLine(value, max = 500) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max)
}

function normalizeField(value) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').trim()
  return text === '待补充' ? '' : text
}

function sectionValue(body, title) {
  const lines = String(body ?? '').split(/\r?\n/)
  const pattern = new RegExp(`^##\\s*${title}\\s*$`)
  let start = -1
  for (let i = 0; i < lines.length; i += 1) {
    if (pattern.test(lines[i])) {
      start = i + 1
      break
    }
  }
  if (start < 0) return ''
  const out = []
  for (let i = start; i < lines.length; i += 1) {
    if (/^#{1,6}\s/.test(lines[i])) break
    out.push(lines[i])
  }
  return normalizeField(out.join('\n'))
}

function encodeLinkPath(rel) {
  return String(rel ?? '').split('/').map((segment) => segment.replace(/[ %#?[\]()<>]/g, (ch) => encodeURIComponent(ch))).join('/')
}

function escapeTableCell(value) {
  return String(value ?? '').replace(/\r?\n/g, ' ').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').trim()
}

function sendJson(response, status, body) {
  if (response.writableEnded || response.destroyed) return
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

function sendError(response, status, code, message, action = 'none') {
  sendJson(response, status, { error: { code, message, action } })
}

function readBody(request) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let size = 0
    let settled = false
    request.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        settled = true
        rejectBody(Object.assign(new Error('request body too large'), { code: 'BODY_TOO_LARGE' }))
        try { request.resume() } catch { /* ignore */ }
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (settled) return
      settled = true
      resolveBody(Buffer.concat(chunks))
    })
    request.on('error', (error) => {
      if (settled) return
      settled = true
      rejectBody(Object.assign(new Error('request body unreadable'), { code: 'BODY_READ_ERROR', cause: error }))
    })
  })
}

async function atomicWrite(path, content) {
  await mkdir(dirname(path), { recursive: true })
  const tmp = `${path}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`
  await writeFile(tmp, content, 'utf8')
  try {
    await rename(tmp, path)
  } catch (error) {
    await unlink(tmp).catch(() => {})
    throw error
  }
}

const ROOT_MESSAGES = {
  DATA_ROOT_REQUIRED: '请填写知识库目录',
  DATA_ROOT_NOT_ABSOLUTE: '知识库目录必须是绝对路径',
  DATA_ROOT_UNSAFE: '知识库目录不能是系统盘根、用户主目录或 Host 数据目录',
  DATA_ROOT_CONFLICT_MEMORY: '知识库目录不能与 MyBrain 或记忆引擎目录重叠',
  DATA_ROOT_UNCONFIGURED: '尚未配置知识库目录',
  SETTINGS_WRITE_FAILED: '无法保存知识库设置',
}

function rootMessage(code) {
  return ROOT_MESSAGES[code] ?? '知识库目录不可用'
}

/* --------------------------------- lock ---------------------------------- */

function readLockFile(file) {
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    return isPlainObject(parsed) ? parsed : null
  } catch {
    return null
  }
}

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  if (pid === process.pid) return true
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error?.code === 'EPERM') return true
    return false
  }
}

/* ------------------------------ library core ----------------------------- */

class KnowledgeError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

function normalizeSessionIdValue(raw) {
  if (typeof raw !== 'string') throw new KnowledgeError(400, 'INVALID_SESSION_ID', 'sessionId 无效')
  const id = raw.trim()
  if (!id || id.length > 128 || /[\x00-\x1f\x7f]/.test(id) || RESERVED_OBJECT_KEYS.has(id)) {
    throw new KnowledgeError(400, 'INVALID_SESSION_ID', 'sessionId 必须为非空且不超过 128 个字符')
  }
  return id
}

function libraryIdFor(root) {
  return `kb_${sha256(resolve(root)).slice(0, 16)}`
}

function emptyState() {
  return {
    version: 1,
    libraryId: null,
    createdAt: null,
    initialized: false,
    structure: null,
    revision: 0,
    docs: {},
    skills: {},
    projects: {},
    deliveries: {},
    offers: {},
    changes: [],
    sessionBindings: {},
  }
}

export class KnowledgeLibrary {
  constructor(root, env = process.env, options = {}) {
    this.root = resolve(root)
    this.env = env
    this.options = options
    this.externalState = typeof options.stateDir === 'string' && options.stateDir.trim() ? resolve(options.stateDir) : null
    this.stateDir = this.externalState || join(this.root, META_DIR)
    this.stateFile = join(this.stateDir, STATE_FILE)
    this.lockFile = join(this.stateDir, LOCK_FILE)
    this.name = typeof options.name === 'string' && options.name.trim() ? options.name.trim() : (basename(this.root) || '知识库')
    this.forcedReadOnly = options.readonly === true || options.readOnly === true || options.mode === 'readonly'
    this.instanceId = typeof options.instanceId === 'string' && options.instanceId ? options.instanceId : randomUUID()
    this.state = emptyState()
    this.loaded = false
    this.loadPromise = null
    this.queue = Promise.resolve()
    this.watchHandle = null
    this.pollTimer = null
    this.debounceTimer = null
    this.watching = false
    this.disposed = false
    this.lastScanAt = null
    this.lastScanError = null
    this.lastReason = null
    this.watcherMode = 'off'
    this.missingRoot = !existsSync(this.root)
    this.readOnly = this.forcedReadOnly
    this.lockConflict = null
    this.lockHeld = false
    this.waiters = new Set()
    this.onDocsChanged = typeof options.onDocsChanged === 'function' ? options.onDocsChanged : null
  }

  async load() {
    if (this.loaded) return
    if (this.loadPromise) return this.loadPromise
    this.loadPromise = this._load().finally(() => { this.loadPromise = null })
    return this.loadPromise
  }

  async _load() {
    this.missingRoot = !existsSync(this.root)
    if (!this.missingRoot) {
      try {
        const parsed = JSON.parse(await readFile(this.stateFile, 'utf8'))
        if (parsed && parsed.version === 1) {
          const base = emptyState()
          this.state = { ...base, ...parsed }
          for (const key of ['docs', 'skills', 'projects', 'deliveries', 'offers', 'sessionBindings']) {
            if (!isPlainObject(this.state[key])) this.state[key] = {}
          }
          if (!Array.isArray(this.state.changes)) this.state.changes = []
          this.state.revision = Number.isInteger(this.state.revision) && this.state.revision >= 0 ? this.state.revision : 0
        }
      } catch {
        // No state yet (or corrupt): rebuilt from Markdown below.
      }
    }
    const expectedLibraryId = libraryIdFor(this.root)
    if (!this.state.libraryId || this.state.libraryId !== expectedLibraryId) {
      this.state.libraryId = expectedLibraryId
      if (!this.state.createdAt) this.state.createdAt = nowIso()
    }
    if (!this.missingRoot && !this.disposed) {
      const rootStat = await stat(this.root).catch(() => null)
      if (rootStat && rootStat.isDirectory()) {
        if (!this.state.initialized) this.state.initialized = await this._detectInitializedFs()
        if (this.state.initialized && !this.disposed) this.tryAcquireLock()
      }
    }
    this.loaded = true
  }

  async persist() {
    if (!this.state.initialized || this.disposed) return false
    if (this.forcedReadOnly) {
      if (!this.externalState || !this.lockHeld || this.lockConflict) return false
    } else if (this.readOnly || !this.lockHeld) return false
    if (!existsSync(this.root)) return false
    try {
      await mkdir(this.stateDir, { recursive: true })
      const copy = { ...this.state, changes: (Array.isArray(this.state.changes) ? this.state.changes : []).slice(-MAX_CHANGES) }
      await atomicWrite(this.stateFile, `${JSON.stringify(copy, null, 2)}\n`)
      return true
    } catch {
      this.lastScanError = 'STATE_WRITE_FAILED'
      return false
    }
  }

  serialize(work) {
    const run = this.queue.then(work, work)
    this.queue = run.then(() => undefined, () => undefined)
    return run
  }

  /* ------------------------------- locking ------------------------------- */

  markLockConflict(existing, reason = 'LOCK_CONFLICT') {
    this.lockHeld = false
    this.readOnly = true
    this.lockConflict = existing
      ? {
          pid: Number.isInteger(existing.pid) ? existing.pid : null,
          instanceId: typeof existing.instanceId === 'string' ? existing.instanceId : null,
          at: existing.at || existing.acquiredAt || null,
        }
      : { pid: null, instanceId: null, at: null, reason }
  }

  tryAcquireLock() {
    if (this.lockHeld) return true
    if (this.disposed) return false
    if (!existsSync(this.root)) return false
    try {
      mkdirSync(this.stateDir, { recursive: true })
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const at = nowIso()
        const payload = JSON.stringify({ pid: process.pid, instanceId: this.instanceId, at, acquiredAt: at })
        try {
          writeFileSync(this.lockFile, payload, { encoding: 'utf8', flag: 'wx' })
          this.lockHeld = true
          this.readOnly = this.forcedReadOnly
          this.lockConflict = null
          return true
        } catch (error) {
          if (error?.code !== 'EEXIST') {
            this.markLockConflict(null, 'LOCK_IO_ERROR')
            return false
          }
          const existing = readLockFile(this.lockFile)
          if (existing && existing.instanceId === this.instanceId && isProcessAlive(existing.pid)) {
            this.lockHeld = true
            this.readOnly = this.forcedReadOnly
            this.lockConflict = null
            return true
          }
          if (!existing || !isProcessAlive(existing.pid)) {
            try { unlinkSync(this.lockFile) } catch { /* another racer may have removed it */ }
            continue
          }
          this.markLockConflict(existing)
          return false
        }
      }
      this.markLockConflict(null, 'LOCK_BUSY')
      return false
    } catch {
      this.markLockConflict(null, 'LOCK_IO_ERROR')
      return false
    }
  }

  releaseLockSync() {
    if (!this.lockHeld) return
    try {
      const current = readLockFile(this.lockFile)
      if (current && current.instanceId === this.instanceId) unlinkSync(this.lockFile)
    } catch {
      // best effort release
    }
    this.lockHeld = false
  }

  async assertWritable() {
    if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
    if (!existsSync(this.root)) {
      this.missingRoot = true
      throw new KnowledgeError(409, 'ROOT_MISSING', '知识库根目录当前不可用')
    }
    if (!this.lockHeld) this.tryAcquireLock()
    if (!this.lockHeld || this.lockConflict || (this.readOnly && !this.forcedReadOnly)) {
      throw new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入，当前实例为只读；请关闭另一个实例后重试')
    }
    if (this.forcedReadOnly) throw new KnowledgeError(403, 'READ_ONLY', '知识库为只读模式，不能修改文档')
  }

  async assertStateWritable() {
    if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
    if (!existsSync(this.root)) {
      this.missingRoot = true
      throw new KnowledgeError(409, 'ROOT_MISSING', '知识库根目录当前不可用')
    }
    if (!this.lockHeld) this.tryAcquireLock()
    if (!this.lockHeld || this.lockConflict || (this.readOnly && !this.forcedReadOnly)) {
      throw new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入，当前实例为只读；请关闭另一个实例后重试')
    }
    if (this.forcedReadOnly && !this.externalState) throw new KnowledgeError(403, 'READ_ONLY', '知识库为只读模式')
  }

  /* ------------------------------- paths --------------------------------- */

  async _detectInitializedFs() {
    if (!existsSync(this.root)) return false
    for (const dir of TOP_DIRS) {
      try {
        const s = await stat(join(this.root, dir.name))
        if (s.isDirectory()) return true
      } catch {
        // keep checking
      }
    }
    return false
  }

  async detectInitialized() {
    await this.load()
    return this._detectInitializedFs()
  }

  async resolveSafe(rel) {
    const clean = safeRel(rel)
    if (!clean) throw new KnowledgeError(400, 'INVALID_PATH', '无效的资源路径')
    const target = resolve(this.root, clean)
    if (!isWithin(this.root, target)) throw new KnowledgeError(400, 'INVALID_PATH', '资源路径超出知识库根')
    try {
      const realRoot = await realpath(this.root)
      let existing = target
      while (!existsSync(existing)) {
        const parent = dirname(existing)
        if (parent === existing) break
        existing = parent
      }
      if (existsSync(existing)) {
        const realExisting = await realpath(existing)
        if (!isWithin(realRoot, realExisting)) throw new KnowledgeError(403, 'PATH_ESCAPE', '资源路径指向知识库之外')
      }
    } catch (error) {
      if (error instanceof KnowledgeError) throw error
    }
    return { rel: clean, abs: target }
  }

  /* ------------------------------- scanning ------------------------------ */

  async scanFile(abs) {
    const s = await stat(abs)
    if (!s.isFile()) return null
    return { size: s.size, mtimeMs: Math.round(s.mtimeMs) }
  }

  async walk(absDir, relDir, out) {
    let entries
    try {
      entries = await readdir(absDir, { withFileTypes: true })
    } catch {
      return
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    for (const entry of entries) {
      const lowerName = entry.name.toLowerCase()
      if (SKIP_DIRS_LOWER.has(lowerName) || entry.name.endsWith('.tmp')) continue
      const abs = join(absDir, entry.name)
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) continue
      let info = null
      try { info = await lstat(abs) } catch { continue }
      if (info.isSymbolicLink()) continue
      if (info.isDirectory()) {
        if (!isWithin(this.root, abs)) continue
        out.dirs.push(rel)
        await this.walk(abs, rel, out)
      } else if (info.isFile()) {
        out.files.push({ rel, abs })
      }
    }
  }

  async hashFile(abs) {
    try {
      const s = await stat(abs)
      if (s.size > 8 * 1024 * 1024) return `size:${s.size}:${Math.round(s.mtimeMs)}`
      return sha256(await readFile(abs))
    } catch {
      return null
    }
  }

  async reconcile(reason = 'scan', progress = null) {
    return this.serialize(() => this._reconcile(reason, progress))
  }

  async _reconcile(reason = 'scan', progress = null) {
    if (this.disposed) return
    if (!existsSync(this.root)) {
      this.missingRoot = true
      this.lastScanAt = nowIso()
      this.stopFsWatch()
      this.lastReason = reason
      return
    }
    const rootStat = await stat(this.root).catch(() => null)
    if (!rootStat || !rootStat.isDirectory()) {
      this.missingRoot = true
      this.lastScanAt = nowIso()
      this.stopFsWatch()
      this.lastReason = reason
      return
    }
    this.missingRoot = false
    if (!this.state.initialized) {
      if (await this._detectInitializedFs()) this.state.initialized = true
      else {
        this.lastScanAt = nowIso()
        this.lastScanError = null
        this.lastReason = reason
        this.ensureFsWatch()
        return
      }
    }
    if (!this.lockHeld && !this.disposed) this.tryAcquireLock()
    const collected = { dirs: [], files: [] }
    await this.walk(this.root, '', collected)
    const nextDocs = {}
    const prevDocs = isPlainObject(this.state.docs) ? this.state.docs : {}
    const changes = []
    const at = nowIso()
    const progressTotal = collected.files.filter((file) => isTextPath(file.rel)).length
    let progressDone = 0
    const reportProgress = () => {
      if (typeof progress !== 'function') return
      try { progress(progressDone, progressTotal) } catch { /* progress listeners never break reconcile */ }
    }
    for (const file of collected.files) {
      const rel = file.rel
      let s
      try {
        s = await this.scanFile(file.abs)
      } catch {
        continue
      }
      if (!s) continue
      const prev = prevDocs[rel]
      let hash = prev && prev.size === s.size && prev.mtimeMs === s.mtimeMs ? prev.hash : null
      if (!hash) hash = await this.hashFile(file.abs)
      if (!hash) continue
      if (prev && prev.hash === hash) {
        nextDocs[rel] = { ...prev, size: s.size, mtimeMs: s.mtimeMs }
        if (isTextPath(rel)) { progressDone += 1; reportProgress() }
        continue
      }
      nextDocs[rel] = { hash, size: s.size, mtimeMs: s.mtimeMs, kind: isTextPath(rel) ? 'document' : 'file', updatedAt: at }
      changes.push({ type: prev ? 'updated' : 'added', rel, at })
      if (isTextPath(rel)) { progressDone += 1; reportProgress() }
    }
    for (const rel of Object.keys(prevDocs)) {
      if (!nextDocs[rel]) changes.push({ type: 'removed', rel, at })
    }
    this.state.docs = nextDocs
    await this.scanSkills(collected.files, nextDocs, changes, at)
    if (changes.length > 0) {
      const nextRevision = (this.state.revision || 0) + 1
      const stamped = changes.map((c) => ({ revision: nextRevision, type: c.type, rel: c.rel, at: c.at || at }))
      this.state.revision = nextRevision
      const previousChanges = Array.isArray(this.state.changes) ? this.state.changes : []
      this.state.changes = [...previousChanges, ...stamped].slice(-MAX_CHANGES)
      this.state.lastChangeAt = at
      this.lastScanAt = at
      this.lastScanError = null
      await this.persist()
      this.notifyWaiters()
      this.emitDocsChanged({ revision: this.state.revision, changes: stamped, reason, at })
    } else {
      this.lastScanAt = at
      this.lastScanError = null
    }
    this.lastReason = reason
    this.ensureFsWatch()
  }

  emitDocsChanged(event) {
    if (this.disposed || typeof this.onDocsChanged !== 'function') return
    try { this.onDocsChanged(event) } catch { /* bridge listeners never break reconcile */ }
  }

  async scanSkills(files, nextDocs, changes, at) {
    const skillMap = {}
    const skillsState = isPlainObject(this.state.skills) ? this.state.skills : {}
    const prefix = `${SKILLS_DIR}/`
    const byDir = new Map()
    for (const file of files) {
      if (!file.rel.startsWith(prefix)) continue
      const rest = file.rel.slice(prefix.length)
      const parts = rest.split('/')
      if (parts.length < 2) continue
      const skillDir = parts[0]
      if (!byDir.has(skillDir)) byDir.set(skillDir, [])
      byDir.get(skillDir).push(file)
    }
    for (const [skillName, rawFiles] of byDir) {
      const relDir = `${SKILLS_DIR}/${skillName}`
      const skillFiles = rawFiles.slice().sort((a, b) => a.rel.localeCompare(b.rel))
      const main = skillFiles.find((f) => f.rel === `${relDir}/SKILL.md`)
      if (!main) continue
      const fileList = skillFiles.map((f) => f.rel.slice(relDir.length + 1))
      const manifest = skillFiles.map((f) => `${f.rel.slice(relDir.length + 1)}:${nextDocs[f.rel]?.hash || ''}`).sort().join('\n')
      const packageHash = sha256(manifest)
      const prev = own(skillsState, relDir) ? skillsState[relDir] : null
      const source = { kind: 'local', rel: relDir }
      const hostEffective = { status: 'unknown', version: null }
      if (prev && prev.valid && prev.hash === packageHash) {
        skillMap[relDir] = { ...prev, files: fileList, lastSeenAt: at, source, hostEffective }
        continue
      }
      if (prev && !prev.valid && prev.currentHash === packageHash) {
        skillMap[relDir] = { ...prev, files: fileList, lastSeenAt: at, source, hostEffective }
        continue
      }
      let parsed = { data: {}, body: '', hasFrontmatter: false }
      let readError = null
      try {
        parsed = parseFrontmatter(await readFile(main.abs, 'utf8'))
      } catch {
        readError = 'SKILL.md 无法读取'
      }
      const skillNm = typeof parsed.data.name === 'string' ? parsed.data.name.trim() : ''
      const description = typeof parsed.data.description === 'string' ? parsed.data.description.trim() : ''
      const version = typeof parsed.data.version === 'string' && parsed.data.version.trim() ? parsed.data.version.trim() : null
      const valid = Boolean(parsed.hasFrontmatter && skillNm && description)
      if (!valid) {
        const error = readError || (!parsed.hasFrontmatter
          ? 'SKILL.md 缺少有效的 frontmatter（需包含 name 与 description）'
          : 'SKILL.md 的 frontmatter 缺少 name 或 description')
        let record
        if (prev && (prev.valid || (prev.revision || 0) > 0 || prev.status === 'invalid')) {
          const base = prev.valid
            ? prev
            : prev
          record = {
            ...base,
            rel: relDir,
            name: base.name || skillNm || skillName,
            description: base.description || description || '',
            version: base.version ?? version ?? null,
            revision: base.revision || 0,
            hash: base.hash ?? (prev.valid ? prev.hash : null),
            valid: false,
            status: 'invalid',
            error,
            currentHash: packageHash,
            files: fileList,
            updatedAt: base.updatedAt ?? null,
            detectedAt: prev.status === 'invalid' ? (prev.detectedAt || at) : at,
            lastSeenAt: at,
            source,
            hostEffective,
          }
        } else {
          record = {
            rel: relDir,
            name: skillNm || skillName,
            description: description || '',
            version,
            revision: 0,
            hash: packageHash,
            currentHash: packageHash,
            valid: false,
            status: 'invalid',
            error,
            files: fileList,
            updatedAt: null,
            detectedAt: at,
            lastSeenAt: at,
            source,
            hostEffective,
          }
        }
        skillMap[relDir] = record
        const prevSig = prev ? `${prev.status}:${prev.currentHash || prev.hash || ''}:${prev.error || ''}` : 'none'
        const nextSig = `invalid:${packageHash}:${error}`
        if (prevSig !== nextSig) changes.push({ type: 'skill-updated', rel: relDir, at })
        continue
      }
      const priorRevision = prev ? (Number.isInteger(prev.revision) ? prev.revision : 0) : 0
      const nextRevision = priorRevision + 1
      skillMap[relDir] = {
        rel: relDir,
        name: skillNm,
        description,
        version,
        revision: nextRevision,
        hash: packageHash,
        currentHash: packageHash,
        valid: true,
        status: 'valid',
        error: null,
        files: fileList,
        updatedAt: at,
        detectedAt: null,
        lastSeenAt: at,
        source,
        hostEffective,
      }
      changes.push({ type: 'skill-updated', rel: relDir, at })
    }
    for (const rel of Object.keys(skillsState)) {
      if (!own(skillMap, rel)) changes.push({ type: 'skill-removed', rel, at })
    }
    this.state.skills = skillMap
  }

  /* ------------------------------ bootstrap ------------------------------ */

  async initLibrary({ includeTemplates = false, subdirs = undefined, fullSubdirs = false } = {}) {
    const extra = normalizeSubdirRequests(subdirs)
    const includeAll = includeTemplates === true || fullSubdirs === true
    return this.serialize(async () => {
      await this.load()
      if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
      if (existsSync(this.root)) {
        const st = await stat(this.root).catch(() => null)
        if (!st || !st.isDirectory()) throw new KnowledgeError(409, 'BOOTSTRAP_CONFLICT', '知识库根路径已存在但不是目录')
      } else {
        try {
          await mkdir(this.root, { recursive: true })
        } catch {
          throw new KnowledgeError(403, 'ACCESS_DENIED', '无法创建知识库目录')
        }
        this.missingRoot = false
      }
      if (!this.tryAcquireLock()) {
        throw new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入，当前实例为只读；请关闭另一个实例后重试')
      }
      this.missingRoot = false
      const created = []
      const existing = []
      const conflicts = []
      const topStatus = new Map()
      const ensureDir = async (rel) => {
        const abs = join(this.root, rel)
        let info = null
        try { info = await lstat(abs) } catch (error) { if (error?.code !== 'ENOENT') { if (!conflicts.includes(rel)) conflicts.push(rel); return false } }
        if (info) {
          if (info.isSymbolicLink() || !info.isDirectory()) {
            if (!conflicts.includes(rel)) conflicts.push(rel)
            return false
          }
          if (!existing.includes(rel)) existing.push(rel)
          return true
        }
        try {
          await mkdir(abs)
          if (!created.includes(rel)) created.push(rel)
          return true
        } catch (error) {
          if (error?.code === 'EEXIST') {
            const again = await lstat(abs).catch(() => null)
            if (again && again.isDirectory() && !again.isSymbolicLink()) {
              if (!existing.includes(rel)) existing.push(rel)
              return true
            }
          }
          if (!conflicts.includes(rel)) conflicts.push(rel)
          return false
        }
      }
      for (const dir of TOP_DIRS) {
        const ok = await ensureDir(dir.name)
        topStatus.set(dir.name, ok)
      }
      const ensureChild = async (rel) => {
        const topName = rel.split('/')[0]
        if (topStatus.get(topName) === false) {
          if (!conflicts.includes(rel)) conflicts.push(rel)
          return false
        }
        return ensureDir(rel)
      }
      if (topStatus.get('00-总控台') !== false) await ensureChild('00-总控台/05-项目管理')
      const selectedChildren = new Set()
      if (includeAll) {
        for (const dir of TOP_DIRS) {
          for (const child of dir.children) selectedChildren.add(`${dir.name}/${child}`)
        }
      }
      for (const entry of extra) {
        if (entry.includes('/')) selectedChildren.add(entry)
      }
      for (const dir of TOP_DIRS) {
        for (const child of dir.children) {
          const rel = `${dir.name}/${child}`
          if (selectedChildren.has(rel)) await ensureChild(rel)
        }
      }
      // Guide is always generated once (never overwritten) under 00-总控台/08-系统管理规则.
      if (topStatus.get('00-总控台') !== false) {
        const guideDirOk = await ensureChild(GUIDE_DIR_REL)
        if (guideDirOk) {
          const guideAbs = join(this.root, GUIDE_REL)
          let ginfo = null
          try { ginfo = await lstat(guideAbs) } catch { /* missing */ }
          if (ginfo) {
            if (ginfo.isSymbolicLink() || !ginfo.isFile()) {
              if (!conflicts.includes(GUIDE_REL)) conflicts.push(GUIDE_REL)
            } else if (!existing.includes(GUIDE_REL)) {
              existing.push(GUIDE_REL)
            }
          } else {
            const lines = ['# 知识库目录规则', '', '本库遵循《超级AI助理 · 知识库目录框架与使用指南》通用版 V1.0：一份原件只维护一个正式位置，其他位置用链接引用。', '', '| 目录 | 用途 |', '|---|---|', ...TOP_DIRS.map((d) => `| ${d.name} | ${d.desc} |`), '']
            try {
              await writeFile(guideAbs, lines.join('\n'), { encoding: 'utf8', flag: 'wx' })
              created.push(GUIDE_REL)
            } catch (error) {
              if (error?.code === 'EEXIST') existing.push(GUIDE_REL)
              else throw error
            }
          }
        }
      }
      if (!this.state.initialized) this.state.createdAt = this.state.createdAt || nowIso()
      this.state.initialized = true
      if (this.state.structure !== 'custom') this.state.structure = 'standard'
      const persisted = await this.persist()
      if (!persisted) throw new KnowledgeError(500, 'STATE_WRITE_FAILED', '无法写入知识库元数据')
      return { initialized: true, created, existing, conflicts }
    })
  }

  /**
   * Index an existing folder without creating the 11 standard directories or
   * any guide document. Used for `mode: "index"` and for readonly libraries
   * whose metadata lives in an external state directory.
   */
  async initIndexOnly() {
    return this.serialize(async () => {
      await this.load()
      if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
      if (existsSync(this.root)) {
        const st = await stat(this.root).catch(() => null)
        if (!st || !st.isDirectory()) throw new KnowledgeError(409, 'BOOTSTRAP_CONFLICT', '知识库根路径已存在但不是目录')
      } else {
        if (this.forcedReadOnly) throw new KnowledgeError(409, 'ROOT_MISSING', '只读模式需要已存在的知识库目录')
        try {
          await mkdir(this.root, { recursive: true })
        } catch {
          throw new KnowledgeError(403, 'ACCESS_DENIED', '无法创建知识库目录')
        }
        this.missingRoot = false
      }
      if (!this.tryAcquireLock()) {
        throw new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入，当前实例为只读；请关闭另一个实例后重试')
      }
      this.missingRoot = false
      this.state.structure = 'custom'
      if (!this.state.initialized) this.state.createdAt = this.state.createdAt || nowIso()
      this.state.initialized = true
      const persisted = await this.persist()
      if (!persisted) throw new KnowledgeError(500, 'STATE_WRITE_FAILED', '无法写入知识库元数据')
      return { initialized: true, created: [], existing: [], conflicts: [], mode: 'index', structure: 'custom' }
    })
  }

  /* -------------------------------- tree --------------------------------- */

  async tree() {
    await this.load()
    if (!existsSync(this.root)) return { children: [], initialized: !!this.state.initialized }
    const root = { name: '超级AI助理', rel: '', type: 'dir', children: [] }
    await this.buildTree(this.root, '', root, 0)
    return { children: root.children, initialized: !!this.state.initialized }
  }

  async buildTree(absDir, relDir, node, depth) {
    if (depth > 12) return
    let entries
    try {
      entries = await readdir(absDir, { withFileTypes: true })
    } catch {
      return
    }
    entries.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1
      return a.name.localeCompare(b.name, 'zh-CN')
    })
    for (const entry of entries) {
      const lowerName = entry.name.toLowerCase()
      if (SKIP_DIRS_LOWER.has(lowerName) || entry.name.endsWith('.tmp')) continue
      const childAbs = join(absDir, entry.name)
      const childRel = relDir ? `${relDir}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) continue
      let info = null
      try { info = await lstat(childAbs) } catch { continue }
      if (info.isSymbolicLink()) continue
      if (info.isDirectory()) {
        const child = { name: entry.name, rel: childRel, type: 'dir', children: [] }
        await this.buildTree(childAbs, childRel, child, depth + 1)
        node.children.push(child)
      } else if (info.isFile()) {
        const doc = this.state.docs?.[childRel]
        node.children.push({
          name: entry.name,
          rel: childRel,
          type: 'file',
          kind: isTextPath(childRel) ? 'document' : 'file',
          editable: isEditablePath(childRel),
          size: doc?.size ?? info.size ?? null,
          updatedAt: doc?.updatedAt ?? null,
          skill: childRel.endsWith('/SKILL.md') && childRel.startsWith(`${SKILLS_DIR}/`) ? childRel.slice(SKILLS_DIR.length + 1).split('/')[0] : null,
        })
      }
    }
  }

  /* ------------------------------ documents ------------------------------ */

  async readDocument(rel) {
    await this.load()
    const target = await this.resolveSafe(rel)
    if (!existsSync(target.abs)) throw new KnowledgeError(404, 'DOCUMENT_NOT_FOUND', '文档不存在')
    const s = await stat(target.abs)
    if (!s.isFile()) throw new KnowledgeError(400, 'NOT_A_FILE', '目标不是文件')
    if (!isTextPath(target.rel)) {
      return { rel: target.rel, binary: true, editable: false, size: s.size, mtimeMs: s.mtimeMs }
    }
    if (s.size > MAX_TEXT_BYTES) {
      return { rel: target.rel, binary: false, editable: false, tooLarge: true, size: s.size, content: '', hash: `size:${s.size}:${Math.round(s.mtimeMs)}`, mtimeMs: s.mtimeMs }
    }
    const buf = await readFile(target.abs)
    const content = buf.toString('utf8')
    return { rel: target.rel, content, editable: isEditablePath(target.rel), hash: sha256(buf), size: s.size, mtimeMs: s.mtimeMs, revision: this.state.revision, kind: 'document' }
  }

  async saveDocument(rel, content, expectedHash) {
    if (typeof content !== 'string') throw new KnowledgeError(400, 'INVALID_INPUT', 'content 必须是文本')
    if (Buffer.byteLength(content, 'utf8') > MAX_TEXT_BYTES) throw new KnowledgeError(413, 'DOCUMENT_TOO_LARGE', '文档超过 1 MiB 上限')
    if (expectedHash !== undefined && expectedHash !== null && typeof expectedHash !== 'string') throw new KnowledgeError(400, 'INVALID_INPUT', 'expectedHash 必须是字符串')
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const target = await this.resolveSafe(rel)
      if (!isEditablePath(target.rel)) throw new KnowledgeError(400, 'NOT_EDITABLE', '仅支持编辑 Markdown、文本与配置类文档')
      const exists = existsSync(target.abs)
      if (exists) {
        const s = await stat(target.abs)
        if (!s.isFile()) throw new KnowledgeError(409, 'NOT_A_FILE', '目标不是文件')
        const current = sha256(await readFile(target.abs))
        if (!expectedHash || current !== expectedHash) throw new KnowledgeError(409, 'HASH_CONFLICT', '文件已被外部修改，请重新读取后再保存')
      } else if (expectedHash && expectedHash !== 'NEW') {
        throw new KnowledgeError(409, 'DOCUMENT_MISSING', '文档已不存在，无法按旧版本保存')
      }
      await mkdir(dirname(target.abs), { recursive: true })
      if (!exists) {
        try {
          await writeFile(target.abs, content, { encoding: 'utf8', flag: 'wx' })
        } catch (error) {
          if (error?.code === 'EEXIST') throw new KnowledgeError(409, 'ALREADY_EXISTS', '同名文档已存在')
          throw error
        }
      } else {
        await atomicWrite(target.abs, content)
      }
      await this._reconcile('save')
      const s = await stat(target.abs)
      const raw = await readFile(target.abs)
      return { rel: target.rel, hash: sha256(raw), revision: this.state.revision, size: s.size, mtimeMs: s.mtimeMs }
    })
  }

  async createDocument(input = {}) {
    const { dir, name: fileName, content } = input ?? {}
    const cleanDir = dir ? safeRel(dir) : ''
    if (dir && !cleanDir) throw new KnowledgeError(400, 'INVALID_PATH', '无效目录')
    let clean = safeName(fileName)
    if (!clean) throw new KnowledgeError(400, 'INVALID_NAME', '文件名无效')
    if (!pathExt(clean)) clean += '.md'
    if (!isEditablePath(clean)) throw new KnowledgeError(400, 'NOT_EDITABLE', '仅支持创建文本类文档')
    if (typeof content === 'string' && Buffer.byteLength(content, 'utf8') > MAX_TEXT_BYTES) throw new KnowledgeError(413, 'DOCUMENT_TOO_LARGE', '文档过大')
    if (content !== undefined && content !== null && typeof content !== 'string') throw new KnowledgeError(400, 'INVALID_INPUT', 'content 必须是文本')
    const rel = cleanDir ? `${cleanDir}/${clean}` : clean
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const target = await this.resolveSafe(rel)
      if (existsSync(target.abs)) throw new KnowledgeError(409, 'ALREADY_EXISTS', '同名文档已存在')
      await mkdir(dirname(target.abs), { recursive: true })
      const body = typeof content === 'string' ? content : `# ${clean.replace(/\.[^.]+$/, '')}\n\n`
      try {
        await writeFile(target.abs, body, { encoding: 'utf8', flag: 'wx' })
      } catch (error) {
        if (error?.code === 'EEXIST') throw new KnowledgeError(409, 'ALREADY_EXISTS', '同名文档已存在')
        throw error
      }
      await this._reconcile('create')
      const s = await stat(target.abs)
      return { rel: target.rel, hash: sha256(await readFile(target.abs)), revision: this.state.revision, size: s.size, mtimeMs: s.mtimeMs }
    })
  }

  async moveDocument(input = {}) {
    const { rel, toDir, newName } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const source = await this.resolveSafe(rel)
      let sourceInfo = null
      try { sourceInfo = await stat(source.abs) } catch { sourceInfo = null }
      if (!sourceInfo) throw new KnowledgeError(404, 'DOCUMENT_NOT_FOUND', '文档不存在')
      if (!sourceInfo.isFile()) throw new KnowledgeError(400, 'NOT_A_FILE', '目标不是文件')
      const defaultDirRaw = dirname(source.rel)
      const defaultDir = defaultDirRaw === '.' ? '' : defaultDirRaw.replace(/\\/g, '/')
      const dirInput = toDir === undefined || toDir === null ? defaultDir : toDir
      let cleanDir
      if (dirInput === '') cleanDir = ''
      else {
        cleanDir = safeRel(dirInput)
        if (!cleanDir) throw new KnowledgeError(400, 'INVALID_PATH', '无效目标目录')
      }
      let finalName
      if (newName === undefined || newName === null || newName === '') finalName = source.rel.split('/').pop()
      else finalName = safeName(newName)
      if (!finalName) throw new KnowledgeError(400, 'INVALID_NAME', '名称无效')
      const destRel = cleanDir ? `${cleanDir}/${finalName}` : finalName
      const dest = await this.resolveSafe(destRel)
      if (existsSync(dest.abs)) throw new KnowledgeError(409, 'ALREADY_EXISTS', '目标位置已有同名文件')
      await mkdir(dirname(dest.abs), { recursive: true })
      await rename(source.abs, dest.abs)
      await this._reconcile('move')
      return { rel: dest.rel, previousRel: source.rel, revision: this.state.revision }
    })
  }

  async deleteDocument(input = {}) {
    const { rel } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const source = await this.resolveSafe(rel)
      let info = null
      try { info = await stat(source.abs) } catch { info = null }
      if (!info) throw new KnowledgeError(404, 'DOCUMENT_NOT_FOUND', '文档不存在')
      if (!info.isFile()) throw new KnowledgeError(400, 'NOT_A_FILE', '目标不是文件')
      const stamp = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
      const trash = join(this.root, META_DIR, 'trash', stamp, source.rel)
      await mkdir(dirname(trash), { recursive: true })
      await rename(source.abs, trash)
      await this._reconcile('delete')
      return { rel: source.rel, trashed: true, revision: this.state.revision }
    })
  }

  /* ------------------------------- projects ------------------------------ */

  async createProject(input = {}) {
    const { name: projectName, category, goal, owner, next, description } = input ?? {}
    const clean = safeName(projectName)
    if (!clean) throw new KnowledgeError(400, 'INVALID_NAME', '项目名称无效')
    let cleanCategory = category !== undefined && category !== null && String(category).trim() ? safeName(String(category)) : '未分类'
    if (!cleanCategory) throw new KnowledgeError(400, 'INVALID_NAME', '分类名称无效')
    const goalText = normalizeField(goal)
    const nextText = normalizeField(next)
    const ownerText = oneLine(owner)
    const descText = normalizeField(description)
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '请先初始化知识库')
      const relDir = `04-业务项目/${cleanCategory}/${clean}`
      const absDir = join(this.root, relDir)
      if (existsSync(absDir)) throw new KnowledgeError(409, 'PROJECT_EXISTS', '同名项目目录已存在')
      const projectId = `prj_${sha256(`${resolve(this.root)}:${relDir}`).slice(0, 12)}`
      if (own(this.state.projects, projectId) && existsSync(join(this.root, this.state.projects[projectId].rel))) {
        throw new KnowledgeError(409, 'PROJECT_EXISTS', '同名项目已登记')
      }
      for (const sub of PROJECT_SUBDIRS) await mkdir(join(absDir, sub), { recursive: true })
      const now = nowIso()
      const readme = [
        '---',
        `project_id: ${projectId}`,
        `title: ${oneLine(clean)}`,
        `category: ${oneLine(cleanCategory)}`,
        `owner: ${ownerText}`,
        'status: ongoing',
        `updated_at: ${now.slice(0, 10)}`,
        '---',
        '',
        `# ${oneLine(clean)}`,
        '',
        `## 目标\n\n${goalText}`,
        '',
        `## 负责人\n\n${ownerText}`,
        '',
        `## 下一步\n\n${nextText}`,
        '',
        `## 说明\n\n${descText}`,
        '',
        '## 目录\n',
        ...PROJECT_SUBDIRS.map((s) => `- ${s}`),
        '',
      ].join('\n')
      await writeFile(join(absDir, '00-项目说明', 'README.md'), readme, { encoding: 'utf8', flag: 'wx' })
      this.state.projects[projectId] = { id: projectId, name: clean, category: cleanCategory, rel: relDir, owner: ownerText, createdAt: now }
      await this.persist()
      await this.writeProjectIndex()
      await this._reconcile('project-create')
      return { project: await this.getProject(projectId), revision: this.state.revision }
    })
  }

  deliveryView(project) {
    const delivery = this.state.deliveries?.[project.id]
    if (!delivery?.rel) return null
    const rel = delivery.rel
    const name = rel.split('/').pop()
    const exists = existsSync(join(this.root, rel))
    if (!exists) return { rel, name, setAt: delivery.setAt ?? null, exists: false, updatedAt: null, hash: null, size: null }
    const doc = this.state.docs?.[rel]
    let updatedAt = doc?.updatedAt ?? null
    let size = doc?.size ?? null
    if (!doc) {
      try {
        const info = statSync(join(this.root, rel))
        if (info) { updatedAt = new Date(info.mtimeMs).toISOString(); size = info.size }
      } catch { /* ignore */ }
    }
    return { rel, name, setAt: delivery.setAt ?? null, exists: true, updatedAt, hash: doc?.hash ?? null, size }
  }

  draftCandidates(project, delivery) {
    const prefix = `${project.rel}/`
    const docs = isPlainObject(this.state.docs) ? this.state.docs : {}
    const deliveryRel = delivery && delivery.exists ? delivery.rel : null
    const deliveryDoc = deliveryRel ? docs[deliveryRel] : null
    const deliveryMtime = deliveryDoc ? Number(deliveryDoc.mtimeMs) : null
    const list = []
    for (const [rel, doc] of Object.entries(docs)) {
      if (!rel.startsWith(prefix)) continue
      if (rel === deliveryRel) continue
      if (rel === `${project.rel}/00-项目说明/README.md`) continue
      if (deliveryDoc && deliveryMtime !== null && !(Number(doc.mtimeMs) > deliveryMtime)) continue
      list.push({ rel, name: rel.split('/').pop(), updatedAt: doc.updatedAt ?? null, hash: doc.hash ?? null, size: doc.size ?? null, mtimeMs: doc.mtimeMs ?? null })
    }
    list.sort((a, b) => (Number(b.mtimeMs) || 0) - (Number(a.mtimeMs) || 0) || a.rel.localeCompare(b.rel, 'zh-CN'))
    return list.slice(0, MAX_DRAFTS)
  }

  async describeProject(project) {
    let goal = ''
    let next = ''
    let owner = normalizeField(project.owner)
    try {
      const fm = parseFrontmatter(await readFile(join(this.root, project.rel, '00-项目说明', 'README.md'), 'utf8'))
      if (fm.data.owner !== undefined) owner = normalizeField(fm.data.owner)
      goal = sectionValue(fm.body, '目标')
      next = sectionValue(fm.body, '下一步')
    } catch {
      // Missing/unreadable description is allowed; fields stay empty rather than guessed.
    }
    const delivery = this.deliveryView(project)
    const drafts = this.draftCandidates(project, delivery)
    return { ...project, owner, goal, next, delivery, drafts }
  }

  publicProject(project) {
    const delivery = this.deliveryView(project)
    return { ...project, delivery, drafts: this.draftCandidates(project, delivery) }
  }

  async listProjects() {
    await this.load()
    const result = []
    for (const p of Object.values(this.state.projects || {})) {
      if (!p || typeof p.rel !== 'string' || !existsSync(join(this.root, p.rel))) continue
      result.push(await this.describeProject(p))
    }
    return result
  }

  async getProject(projectId) {
    if (typeof projectId !== 'string' || !projectId) return null
    const projects = await this.listProjects()
    return projects.find((p) => p.id === projectId) || null
  }

  async setDelivery(input = {}) {
    const { projectId, rel } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const project = typeof projectId === 'string' && own(this.state.projects, projectId) ? this.state.projects[projectId] : null
      if (!project || !existsSync(join(this.root, project.rel))) throw new KnowledgeError(404, 'PROJECT_NOT_FOUND', '项目不存在')
      const target = await this.resolveSafe(rel)
      let info = null
      try { info = await stat(target.abs) } catch { info = null }
      if (!info) throw new KnowledgeError(404, 'DOCUMENT_NOT_FOUND', '交付文件不存在')
      if (!info.isFile()) throw new KnowledgeError(400, 'NOT_A_FILE', '交付目标必须是文件')
      if (!target.rel.startsWith(`${project.rel}/`) || !isWithin(join(this.root, project.rel), target.abs)) {
        throw new KnowledgeError(400, 'OUTSIDE_PROJECT', '交付文件必须位于该项目目录内')
      }
      try {
        const realProject = await realpath(join(this.root, project.rel))
        const realTarget = await realpath(target.abs)
        if (!isWithin(realProject, realTarget)) throw new KnowledgeError(400, 'OUTSIDE_PROJECT', '交付文件必须位于该项目目录内')
      } catch (error) {
        if (error instanceof KnowledgeError) throw error
      }
      const before = this.state.revision
      this.state.deliveries[projectId] = { rel: target.rel, setAt: nowIso() }
      await this.writeProjectIndex()
      await this._reconcile('delivery-set')
      if (this.state.revision === before) {
        this.bumpRevision()
        await this.persist()
        this.notifyWaiters()
      }
      return { project: await this.getProject(projectId), revision: this.state.revision }
    })
  }

  bumpRevision(at = nowIso()) {
    this.state.revision = (this.state.revision || 0) + 1
    this.state.lastChangeAt = at
  }

  async writeProjectIndex() {
    const projects = await this.listProjects()
    const lines = ['# 项目索引', '', '> 由知识库插件根据「设为最新交付」维护；可直接查看，不需要手改此表。', '', '| 项目 | 分类 | 负责人 | 下一步 | 最新交付 |', '|---|---|---|---|---|']
    for (const p of projects) {
      const delivery = p.delivery && p.delivery.exists ? `[${escapeTableCell(p.delivery.name)}](../../${encodeLinkPath(p.delivery.rel)})` : '未指定'
      const row = `| [${escapeTableCell(p.name)}](../../${encodeLinkPath(p.rel)}/00-项目说明/README.md) | ${escapeTableCell(p.category)} | ${escapeTableCell(p.owner || '待补充')} | ${escapeTableCell(p.next || '待补充')} | ${delivery} |`
      lines.push(row)
    }
    lines.push('')
    const target = join(this.root, PROJECT_INDEX_REL.replace(/\//g, sep))
    await mkdir(dirname(target), { recursive: true })
    await atomicWrite(target, lines.join('\n'))
  }

  /* -------------------------------- search ------------------------------- */

  async search(input = {}) {
    const { query, limit = 30, includeArchive = false } = input ?? {}
    await this.load()
    const q = String(query ?? '').trim().toLowerCase()
    if (!q) return []
    // Space-separated keywords are AND-matched across name and content; a
    // single phrase (including Chinese sentences with no spaces) keeps the
    // original contiguous substring behavior.
    const terms = Array.from(new Set(q.split(/\s+/).filter(Boolean)))
    const results = []
    for (const [rel, doc] of Object.entries(this.state.docs || {})) {
      if (doc.kind !== 'document') continue
      if (!includeArchive && rel.startsWith(`${ARCHIVE_DIR}/`)) continue
      let text
      try { text = await readFile(join(this.root, rel), 'utf8') } catch { continue }
      const title = rel.split('/').pop().replace(/\.[^.]+$/, '')
      const titleLower = `${title}\n${rel}`.toLowerCase()
      const bodyLower = text.toLowerCase()
      let titleHits = 0
      let contentHits = 0
      let firstIndex = -1
      for (const term of terms) {
        if (titleLower.includes(term)) titleHits += 1
        const at = bodyLower.indexOf(term)
        if (at >= 0) {
          contentHits += 1
          if (firstIndex < 0) firstIndex = at
        }
      }
      // Every term must appear somewhere in the title/path or content.
      if (titleHits + contentHits < terms.length) continue
      const nameHit = titleHits > 0
      const index = firstIndex
      const contentSnippet = index >= 0
        ? text.slice(Math.max(0, index - 50), index + 110).replace(/\s+/g, ' ').trim()
        : text.slice(0, 120).replace(/\s+/g, ' ').trim()
      const excerpt = index >= 0 ? contentSnippet : `${rel} · ${contentSnippet}`.trim()
      results.push({
        rel,
        title,
        excerpt,
        matchedIn: contentHits > 0 ? 'content' : 'name',
        updatedAt: doc.updatedAt || this.lastScanAt || nowIso(),
        score: titleHits * 10 + contentHits,
      })
      if (results.length >= 200) break
    }
    results.sort((a, b) => b.score - a.score || a.rel.localeCompare(b.rel))
    const numericLimit = Number(limit)
    const take = Math.min(Math.max(Number.isFinite(numericLimit) ? Math.floor(numericLimit) : 30, 1), 100)
    return results.slice(0, take)
  }

  /* --------------------------------- inbox ------------------------------- */

  async offerInbox(input = {}) {
    const { dedupeKey, title, content, source } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '知识库尚未初始化')
      if (typeof dedupeKey !== 'string' && typeof dedupeKey !== 'number') throw new KnowledgeError(400, 'DEDUPE_KEY_REQUIRED', '缺少去重键')
      const key = String(dedupeKey).trim().slice(0, 200)
      if (!key) throw new KnowledgeError(400, 'DEDUPE_KEY_REQUIRED', '缺少去重键')
      if (RESERVED_OBJECT_KEYS.has(key)) throw new KnowledgeError(400, 'INVALID_DEDUPE_KEY', '去重键无效')
      if (own(this.state.offers, key) && this.state.offers[key] && this.state.offers[key].rel) {
        return { duplicate: true, rel: this.state.offers[key].rel, at: this.state.offers[key].at, revision: this.state.revision }
      }
      const stamp = nowIso().replace(/[:.]/g, '-')
      const rawTitle = oneLine(title || '会话摘录', 80).replace(/[\\/:*?"<>|]/g, ' ').trim()
      const cleanTitle = safeName(rawTitle.slice(0, 60)) || '会话摘录'
      let rel = `03-收集箱/03-聊天记录/${stamp}-${cleanTitle}.md`
      if (!rel.startsWith('03-收集箱/')) throw new KnowledgeError(400, 'INVALID_PATH', '收件目录无效')
      const sourceLine = oneLine(JSON.stringify(source ?? {}), 2000)
      const body = typeof content === 'string' ? content : (content === undefined || content === null ? '（未附正文，仅登记来源）' : String(content))
      const lines = ['---', `title: ${cleanTitle}`, `captured_at: ${nowIso()}`, `source: ${sourceLine}`, 'status: pending', '---', '', `# ${cleanTitle}`, '', body, '']
      const abs = resolve(this.root, rel)
      await mkdir(dirname(abs), { recursive: true })
      try {
        await writeFile(abs, lines.join('\n'), { encoding: 'utf8', flag: 'wx' })
      } catch (error) {
        if (error?.code === 'EEXIST') {
          rel = `03-收集箱/03-聊天记录/${stamp}-${cleanTitle}-${sha256(key).slice(0, 6)}.md`
          await writeFile(resolve(this.root, rel), lines.join('\n'), { encoding: 'utf8', flag: 'wx' })
        } else throw error
      }
      this.state.offers[key] = { rel, at: nowIso() }
      await this._reconcile('inbox')
      return { duplicate: false, rel, revision: this.state.revision }
    })
  }

  /* ---------------------- M2 authorized collection ---------------------- */

  /**
   * Write one pending chat excerpt into `03-收集箱/03-聊天记录/`.
   * The caller (bridge) has already validated and normalized the input; this
   * method owns serialization, lock checks, idempotent dedupe through
   * `state.offers`, no-overwrite writes, persistence and index refresh.
   */
  async offerCollectionPending(input = {}) {
    const { dedupeKey, turnKey, sessionId, title, content, sources, reason, at } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
      if (!existsSync(this.root)) {
        this.missingRoot = true
        throw new KnowledgeError(409, 'ROOT_MISSING', '知识库根目录当前不可用')
      }
      this.missingRoot = false
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '知识库尚未初始化')
      await this.assertWritable()
      if (!isPlainObject(this.state.offers)) this.state.offers = {}
      if (own(this.state.offers, dedupeKey) && isPlainObject(this.state.offers[dedupeKey]) && typeof this.state.offers[dedupeKey].rel === 'string') {
        const existing = this.state.offers[dedupeKey]
        return {
          duplicate: true,
          rel: existing.rel,
          at: existing.at ?? null,
          revision: this.state.revision || 0,
          status: 'pending',
        }
      }
      const cleanTitle = safeName(String(title ?? '').slice(0, BRIDGE_MAX_COLLECTION_TITLE)) || '会话摘记'
      const capturedAt = typeof at === 'string' && at ? at : nowIso()
      const stamp = capturedAt.replace(/[:.]/g, '-')
      const keyHash = sha256(String(dedupeKey))
      const sourceList = Array.isArray(sources) ? sources : []
      const lines = [
        '---',
        `title: ${cleanTitle}`,
        'status: pending',
        `captured_at: ${capturedAt}`,
        'source: memory-collection',
        `turn_key: ${JSON.stringify(String(turnKey))}`,
        `session_id: ${JSON.stringify(String(sessionId))}`,
        ...(reason ? [`reason: ${JSON.stringify(String(reason))}`] : []),
        `sources: ${JSON.stringify(sourceList)}`,
        '---',
        '',
        `# ${cleanTitle}`,
        '',
        '> 待确认的会话摘记：确认前不作为正式知识提供。',
        '',
        String(content ?? ''),
        '',
      ]
      const body = lines.join('\n')
      let rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}.md`
      let written = false
      let lastError = null
      for (let attempt = 0; attempt < 5 && !written; attempt += 1) {
        if (attempt === 1) rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}-${keyHash.slice(0, 6)}.md`
        else if (attempt > 1) rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}-${keyHash.slice(0, 6)}-${attempt}.md`
        const abs = resolve(this.root, rel)
        if (!isWithin(this.root, abs) || !rel.startsWith(KNOWLEDGE_INBOX_PREFIX)) {
          throw new KnowledgeError(400, 'INVALID_PATH', '收件目录无效')
        }
        await mkdir(dirname(abs), { recursive: true })
        try {
          await writeFile(abs, body, { encoding: 'utf8', flag: 'wx' })
          written = true
        } catch (error) {
          lastError = error
          if (error?.code !== 'EEXIST') break
        }
      }
      if (!written) {
        if (lastError?.code === 'EEXIST') throw new KnowledgeError(409, 'OFFER_COLLISION', '归集文件已存在，未覆盖已有文件')
        throw new KnowledgeError(500, 'OFFER_FAILED', '归集写入失败，请稍后重试')
      }
      this.state.offers[dedupeKey] = {
        rel,
        at: capturedAt,
        status: 'pending',
        title: cleanTitle,
        sessionId: String(sessionId),
        turnKey: String(turnKey),
        sources: sourceList,
        ...(reason ? { reason: String(reason) } : {}),
      }
      await this.persist()
      await this._reconcile('inbox-offer')
      return { duplicate: false, rel, at: capturedAt, revision: this.state.revision, status: 'pending' }
    })
  }

  /* -------------------------------- skills ------------------------------- */

  async skills() {
    await this.load()
    return Object.values(this.state.skills || {}).map((record) => ({
      rel: record.rel,
      name: record.name,
      description: record.description,
      version: record.version ?? null,
      revision: Number.isInteger(record.revision) ? record.revision : 0,
      hash: record.hash ?? null,
      valid: record.valid !== false,
      status: record.status || (record.valid === false ? 'invalid' : 'valid'),
      error: record.error ?? null,
      files: Array.isArray(record.files) ? [...record.files] : [],
      updatedAt: record.updatedAt ?? null,
      detectedAt: record.detectedAt ?? null,
      source: { kind: 'local', rel: record.rel },
      hostEffective: { status: 'unknown', version: null },
    })).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  }

  /* ---------------------------- session binding -------------------------- */

  normalizeSessionId(raw) {
    return normalizeSessionIdValue(raw)
  }

  async getBinding(rawSessionId) {
    const sessionId = this.normalizeSessionId(rawSessionId)
    await this.load()
    const stored = own(this.state.sessionBindings, sessionId) ? this.state.sessionBindings[sessionId] : null
    const binding = stored
      ? {
          sessionId,
          projectId: stored.projectId ?? null,
          pinned: Array.isArray(stored.pinned) ? [...stored.pinned] : [],
          updatedAt: stored.updatedAt ?? null,
        }
      : { sessionId, projectId: null, pinned: [], updatedAt: null }
    const project = binding.projectId ? await this.getProject(binding.projectId) : null
    return { binding: { ...binding, pinned: [...binding.pinned] }, project: project || null, revision: this.state.revision }
  }

  async setBinding(input = {}) {
    const sessionId = this.normalizeSessionId(input?.sessionId)
    return this.serialize(async () => {
      await this.load()
      await this.assertStateWritable()
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '知识库尚未初始化')
      if (input.expectedRevision !== undefined && input.expectedRevision !== null) {
        if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) {
          throw new KnowledgeError(400, 'INVALID_REVISION', 'expectedRevision 必须是非负整数')
        }
        if (input.expectedRevision !== this.state.revision) {
          throw new KnowledgeError(409, 'REVISION_CONFLICT', '知识库修订已变化，请刷新后重试')
        }
      }
      const existing = own(this.state.sessionBindings, sessionId) ? this.state.sessionBindings[sessionId] : null
      let nextProjectId = existing?.projectId ?? null
      if (own(input, 'projectId') && input.projectId !== undefined) {
        if (input.projectId === null) nextProjectId = null
        else if (typeof input.projectId !== 'string' || !input.projectId.trim()) {
          throw new KnowledgeError(400, 'INVALID_PROJECT', 'projectId 无效')
        } else {
          const pid = input.projectId.trim()
          const project = own(this.state.projects, pid) ? this.state.projects[pid] : null
          if (!project || !existsSync(join(this.root, project.rel))) throw new KnowledgeError(404, 'PROJECT_NOT_FOUND', '项目不存在')
          nextProjectId = pid
        }
      }
      let nextPinned = existing && Array.isArray(existing.pinned) ? [...existing.pinned] : []
      if (own(input, 'pinned') && input.pinned !== undefined) {
        if (!Array.isArray(input.pinned)) throw new KnowledgeError(400, 'INVALID_PINNED', 'pinned 必须是字符串数组')
        const out = []
        const seen = new Set()
        for (const item of input.pinned) {
          if (typeof item !== 'string') throw new KnowledgeError(400, 'INVALID_PINNED', 'pinned 含有无效路径')
          let resolved
          try {
            resolved = await this.resolveSafe(item)
          } catch {
            throw new KnowledgeError(400, 'INVALID_PINNED', 'pinned 含有无效或越界的资源路径')
          }
          let st = null
          try { st = await stat(resolved.abs) } catch { st = null }
          if (!st || !st.isFile()) throw new KnowledgeError(400, 'INVALID_PINNED', 'pinned 只能包含库内存在的文件')
          if (!seen.has(resolved.rel)) {
            seen.add(resolved.rel)
            out.push(resolved.rel)
          }
        }
        nextPinned = out
      }
      const at = nowIso()
      const binding = { sessionId, projectId: nextProjectId, pinned: [...nextPinned], updatedAt: at }
      this.state.sessionBindings[sessionId] = binding
      this.bumpRevision(at)
      await this.persist()
      this.notifyWaiters()
      const project = nextProjectId ? await this.getProject(nextProjectId) : null
      return { binding: { ...binding, pinned: [...binding.pinned] }, project: project || null, revision: this.state.revision }
    })
  }

  /* --------------------------------- meta -------------------------------- */

  meta() {
    const forcedReadOnly = !!this.forcedReadOnly
    const mode = forcedReadOnly ? 'readonly' : 'readwrite'
    const readOnly = !!this.readOnly || forcedReadOnly
    const structure = this.state.structure === 'custom' ? 'custom' : 'standard'
    let permissionSummary = '可读写'
    if (this.missingRoot) permissionSummary = '目录不存在'
    else if (this.lockConflict) permissionSummary = '可读取，正被另一个实例使用'
    else if (forcedReadOnly) permissionSummary = '只读模式，文档不可修改'
    return {
      plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name: PLUGIN_ID },
      configured: true,
      root: this.root,
      name: this.name,
      structure,
      mode,
      initialized: !!this.state.initialized,
      libraryId: this.state.libraryId,
      revision: this.state.revision,
      docsCount: Object.keys(this.state.docs || {}).length,
      skillsCount: Object.keys(this.state.skills || {}).length,
      projectsCount: Object.keys(this.state.projects || {}).length,
      lastScanAt: this.lastScanAt,
      lastScanError: this.lastScanError || null,
      lastChangeAt: this.state.lastChangeAt || null,
      watcher: this.watcherMode,
      missingRoot: !!this.missingRoot,
      readOnly,
      lockConflict: this.lockConflict || null,
      permissionSummary,
      hasLibraryState: existsSync(this.stateFile),
      template: TOP_DIRS,
      projectSubdirs: PROJECT_SUBDIRS,
    }
  }

  /* -------------------------- changes & long-poll ------------------------ */

  changesSnapshot(since, { all = false } = {}) {
    const revision = this.state.revision || 0
    const list = Array.isArray(this.state.changes) ? this.state.changes : []
    const normalize = (c) => ({ revision: c.revision, type: c.type, rel: c.rel, at: c.at })
    let reset = false
    let changes = []
    if (all) {
      changes = list.map(normalize)
    } else if (typeof since !== 'number' || !Number.isFinite(since) || since < 0 || since > revision) {
      reset = true
    } else {
      const earliest = list.length > 0 ? Math.min(...list.map((c) => Number(c.revision) || 0)) : null
      if (earliest !== null && since < earliest && revision > since) reset = true
      if (!reset) changes = list.filter((c) => Number(c.revision) > since).map(normalize)
    }
    return {
      revision,
      libraryId: this.state.libraryId || null,
      reset,
      changes,
      lastScanAt: this.lastScanAt || null,
      initialized: !!this.state.initialized,
      missingRoot: !!this.missingRoot,
      watcher: this.watcherMode || 'off',
      lastChangeAt: this.state.lastChangeAt || null,
    }
  }

  waitForRevisionChange(since, waitMs, registerCancel) {
    return new Promise((resolveWait) => {
      if (this.disposed) { resolveWait({ disposed: true }); return }
      if (this.state.revision !== since) { resolveWait({ changed: true }); return }
      let settled = false
      let timer = null
      let offCancel = null
      const waiter = {
        since,
        finish: (result) => {
          if (settled) return
          settled = true
          if (timer) clearTimeout(timer)
          this.waiters.delete(waiter)
          try { if (typeof offCancel === 'function') offCancel() } catch { /* ignore */ }
          resolveWait(result)
        },
      }
      this.waiters.add(waiter)
      timer = setTimeout(() => waiter.finish({ timedOut: true }), Math.max(1, waitMs))
      timer.unref?.()
      if (typeof registerCancel === 'function') {
        offCancel = registerCancel(() => waiter.finish({ cancelled: true }))
      }
      if (this.state.revision !== since) waiter.finish({ changed: true })
    })
  }

  notifyWaiters() {
    for (const waiter of [...this.waiters]) {
      if (this.state.revision !== waiter.since) waiter.finish({ changed: true })
    }
  }

  /* ------------------------------- watcher ------------------------------- */

  startWatching() {
    if (this.disposed) return
    this.watching = true
    const configured = Number(this.env?.NO996_KNOWLEDGE_POLL_MS)
    const pollMs = Number.isFinite(configured) && configured > 0 ? Math.max(20, Math.floor(configured)) : DEFAULT_POLL_MS
    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => { void this.reconcile('poll').catch(() => {}) }, pollMs)
      this.pollTimer.unref?.()
    }
    this.ensureFsWatch()
    if (!this.watchHandle) this.watcherMode = 'poll'
  }

  ensureFsWatch() {
    if (this.disposed) return
    if (!this.watching) return
    if (this.watchHandle) return
    if (!this.state.initialized || this.missingRoot || !existsSync(this.root)) {
      this.watcherMode = 'poll'
      return
    }
    try {
      const handle = watch(this.root, { recursive: true, persistent: false }, (_event, filename) => {
        if (filename) {
          const parts = String(filename).split(/[\\/]/)
          if (parts.some((p) => SKIP_DIRS_LOWER.has(p.toLowerCase()) || p.toLowerCase().endsWith('.tmp'))) return
        }
        this.scheduleReconcile('watch')
      })
      handle.on('error', () => {
        if (this.watchHandle === handle) {
          this.watchHandle = null
          try { handle.close() } catch { /* ignore */ }
        }
        if (this.watching && !this.disposed) this.watcherMode = 'poll'
      })
      handle.on('close', () => {
        if (this.watchHandle === handle) this.watchHandle = null
        if (this.watching && !this.disposed && this.watcherMode === 'fs.watch') this.watcherMode = 'poll'
      })
      this.watchHandle = handle
      this.watcherMode = 'fs.watch'
    } catch {
      this.watchHandle = null
      this.watcherMode = 'poll'
    }
  }

  stopFsWatch() {
    if (this.watchHandle) {
      const handle = this.watchHandle
      this.watchHandle = null
      try { handle.close() } catch { /* ignore */ }
    }
    if (this.watcherMode === 'fs.watch') this.watcherMode = this.watching && !this.disposed ? 'poll' : 'off'
  }

  scheduleReconcile(reason) {
    if (this.disposed) return
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null
      void this.reconcile(reason).catch(() => {})
    }, DEBOUNCE_MS)
    this.debounceTimer.unref?.()
  }

  stopWatching() {
    this.watching = false
    if (this.watchHandle) {
      const handle = this.watchHandle
      this.watchHandle = null
      try { handle.close() } catch { /* ignore */ }
    }
    if (this.pollTimer) clearInterval(this.pollTimer)
    this.pollTimer = null
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    this.debounceTimer = null
    this.watcherMode = 'off'
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.stopWatching()
    this.releaseLockSync()
    for (const waiter of [...this.waiters]) waiter.finish({ disposed: true })
    this.waiters.clear()
  }
}

export const Library = KnowledgeLibrary

/* -------------------------- M2 knowledge bridge ------------------------- */

const BRIDGE_REASON_MESSAGES = {
  DATA_ROOT_UNCONFIGURED: '知识库尚未配置数据目录',
  DATA_ROOT_REQUIRED: '知识库目录未配置',
  DATA_ROOT_NOT_ABSOLUTE: '知识库目录必须是绝对路径',
  DATA_ROOT_UNSAFE: '知识库目录不可用',
  DATA_ROOT_CONFLICT_MEMORY: '知识库目录与记忆存储冲突',
  ROOT_MISSING: '知识库根目录当前不可用',
  NOT_INITIALIZED: '知识库尚未初始化',
  LIBRARY_LOCKED: '知识库正被另一个实例写入，当前实例为只读',
  LIBRARY_DISPOSED: '知识库服务已停用',
  LIBRARY_UNAVAILABLE: '知识库当前不可用',
  LOAD_FAILED: '知识库加载失败',
  OFFER_FAILED: '归集写入失败，请稍后重试',
}

function bridgeReasonMessage(code) {
  return BRIDGE_REASON_MESSAGES[code] || '知识库当前不可用'
}

function bridgeReasonStatus(code) {
  if (code === 'LIBRARY_LOCKED') return 423
  if (code === 'ROOT_MISSING' || code === 'NOT_INITIALIZED') return 409
  return 503
}

function bridgeOfferRejected(code, message, status) {
  const error = { code: String(code || 'OFFER_FAILED'), message: String(message || bridgeReasonMessage('OFFER_FAILED')) }
  if (Number.isInteger(status)) error.status = status
  return { ok: false, duplicate: false, status: 'rejected', error }
}

function bridgeTitleFromRel(rel) {
  const name = String(rel ?? '').split('/').pop() || String(rel ?? '')
  return name.replace(/\.[^.]+$/, '') || name
}

function isArchivedRel(rel) {
  return rel === ARCHIVE_DIR || String(rel).startsWith(`${ARCHIVE_DIR}/`)
}

function isInboxRel(rel) {
  return rel === '03-收集箱' || String(rel).startsWith(KNOWLEDGE_INBOX_PREFIX)
}

function relMatchesPrefix(rel, prefix) {
  return rel === prefix || rel.startsWith(`${prefix}/`)
}

function extractBridgeRef(refOrRel) {
  let raw = refOrRel
  let expectedLibraryId = null
  if (isPlainObject(raw)) {
    if (typeof raw.libraryId === 'string' && raw.libraryId) expectedLibraryId = raw.libraryId
    if (typeof raw.rel === 'string' && raw.rel.trim()) raw = raw.rel
    else if (typeof raw.id === 'string' && raw.id.trim()) raw = raw.id
    else if (typeof raw.ref === 'string' && raw.ref.trim()) raw = raw.ref
    else return { ok: false, reason: 'INVALID_REF' }
  }
  if (typeof raw !== 'string') return { ok: false, reason: 'INVALID_REF' }
  let value = raw.trim()
  if (!value) return { ok: false, reason: 'INVALID_REF' }
  if (value.toLowerCase().startsWith(KNOWLEDGE_DOC_ID_PREFIX)) value = value.slice(KNOWLEDGE_DOC_ID_PREFIX.length)
  if (!value) return { ok: false, reason: 'INVALID_REF' }
  return { ok: true, raw: value, expectedLibraryId }
}

function parseBridgeScope(raw) {
  const out = {
    prefixes: [],
    projectIds: [],
    rels: [],
    personaIds: [],
    productIds: [],
    includeInbox: false,
    filtered: false,
    invalid: false,
    prefixConstraint: false,
    projectConstraint: false,
    relConstraint: false,
    personaConstraint: false,
    productConstraint: false,
  }
  if (raw === undefined || raw === null || raw === '') return out
  const addPrefix = (value) => {
    if (typeof value !== 'string') { out.invalid = true; return }
    const trimmed = value.trim()
    if (!trimmed) { out.invalid = true; return }
    const clean = safeRel(trimmed)
    if (!clean) { out.invalid = true; return }
    if (isInboxRel(clean)) out.includeInbox = true
    if (!isArchivedRel(clean)) out.prefixes.push(clean)
  }
  const addExactRel = (value) => {
    if (typeof value !== 'string') { out.invalid = true; return }
    const trimmed = value.trim()
    if (!trimmed) { out.invalid = true; return }
    const clean = safeRel(trimmed)
    if (!clean) { out.invalid = true; return }
    if (isInboxRel(clean)) out.includeInbox = true
    if (!isArchivedRel(clean)) out.rels.push(clean)
  }
  const addScopeId = (list, value) => {
    if (typeof value !== 'string' || !value.trim()) { out.invalid = true; return }
    list.push(value.trim())
  }
  if (typeof raw === 'string') {
    out.filtered = true
    out.prefixConstraint = true
    addPrefix(raw)
    out.prefixes = [...new Set(out.prefixes)]
    return out
  }
  if (Array.isArray(raw)) {
    out.filtered = true
    out.prefixConstraint = true
    for (const entry of raw) addPrefix(entry)
    out.prefixes = [...new Set(out.prefixes)]
    return out
  }
  if (!isPlainObject(raw)) { out.invalid = true; return out }
  if (own(raw, 'includeInbox') && raw.includeInbox !== undefined) {
    if (raw.includeInbox === true) out.includeInbox = true
    else if (raw.includeInbox !== false) out.invalid = true
  }
  for (const key of ['relPrefix', 'prefix', 'relPrefixes', 'prefixes']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.prefixConstraint = true
    const value = raw[key]
    if (Array.isArray(value)) {
      for (const entry of value) addPrefix(entry)
    } else {
      addPrefix(value)
    }
  }
  for (const key of ['rel', 'rels']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.relConstraint = true
    const value = raw[key]
    if (Array.isArray(value)) {
      for (const entry of value) addExactRel(entry)
    } else {
      addExactRel(value)
    }
  }
  const addProject = (value) => {
    if (typeof value !== 'string' || !value.trim()) { out.invalid = true; return }
    out.projectIds.push(value.trim())
  }
  for (const key of ['projectId', 'projectIds']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.projectConstraint = true
    if (key === 'projectIds') {
      if (!Array.isArray(raw[key])) out.invalid = true
      else for (const entry of raw[key]) addProject(entry)
    } else {
      addProject(raw[key])
    }
  }
  for (const key of ['personaId', 'personaIds']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.personaConstraint = true
    if (key === 'personaIds') {
      if (!Array.isArray(raw[key])) out.invalid = true
      else for (const entry of raw[key]) addScopeId(out.personaIds, entry)
    } else {
      addScopeId(out.personaIds, raw[key])
    }
  }
  for (const key of ['productId', 'productIds']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.productConstraint = true
    if (key === 'productIds') {
      if (!Array.isArray(raw[key])) out.invalid = true
      else for (const entry of raw[key]) addScopeId(out.productIds, entry)
    } else {
      addScopeId(out.productIds, raw[key])
    }
  }
  // Optional session/library routing fields carried through the recall bridge.
  // They never filter documents by themselves and must not invalidate a scope.
  if (own(raw, 'libraryId') && raw.libraryId !== undefined && raw.libraryId !== null) {
    if (typeof raw.libraryId !== 'string' || !raw.libraryId.trim()) out.invalid = true
    else out.libraryId = raw.libraryId.trim()
  }
  if (own(raw, 'sessionId') && raw.sessionId !== undefined && raw.sessionId !== null) {
    if (typeof raw.sessionId !== 'string' || !raw.sessionId.trim()) out.invalid = true
    else out.sessionId = raw.sessionId.trim()
  }
  if (own(raw, 'turn') && raw.turn !== undefined && raw.turn !== null) {
    const value = raw.turn
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) out.turn = value
    else if (typeof value === 'string' && value.trim()) out.turn = value.trim()
    else out.invalid = true
  }
  out.prefixes = [...new Set(out.prefixes)]
  out.projectIds = [...new Set(out.projectIds)]
  out.rels = [...new Set(out.rels)]
  out.personaIds = [...new Set(out.personaIds)]
  out.productIds = [...new Set(out.productIds)]
  return out
}

function scopeProjectPrefixes(scope, projects) {
  const out = []
  if (!scope.projectConstraint) return out
  for (const projectId of scope.projectIds) {
    if (!own(projects, projectId)) continue
    const project = projects[projectId]
    if (!isPlainObject(project) || typeof project.rel !== 'string') continue
    const cleanRel = safeRel(project.rel)
    if (!cleanRel || isArchivedRel(cleanRel)) continue
    out.push(cleanRel)
  }
  return [...new Set(out)]
}

function scopeIdValues(value) {
  if (typeof value !== 'string') return []
  const out = []
  const cleaned = value.trim().replace(/^\[|\]$/g, '')
  for (const part of cleaned.split(/[,\s]+/)) {
    const id = part.trim().replace(/^["']|["']$/g, '')
    if (id) out.push(id)
  }
  return out
}

function documentScopeMetadata(text) {
  let data = {}
  try {
    data = parseFrontmatter(text).data
  } catch {
    data = {}
  }
  const personaIds = new Set()
  const productIds = new Set()
  for (const key of ['personaId', 'persona', 'personaIds']) {
    for (const id of scopeIdValues(data[key])) personaIds.add(id)
  }
  for (const key of ['productId', 'product', 'productIds']) {
    for (const id of scopeIdValues(data[key])) productIds.add(id)
  }
  return { personaIds, productIds }
}

function scopeAllowsMetadata(scope, meta) {
  if (scope.personaConstraint) {
    if (meta.personaIds.size === 0) return false
    if (![...meta.personaIds].some((id) => scope.personaIds.includes(id))) return false
  } else if (meta.personaIds.size > 0) {
    return false
  }
  if (scope.productConstraint) {
    if (meta.productIds.size === 0) return false
    if (![...meta.productIds].some((id) => scope.productIds.includes(id))) return false
  } else if (meta.productIds.size > 0) {
    return false
  }
  return true
}

function scopeAllowsRelStructure(scope, projects, rel) {
  if (scope.prefixConstraint) {
    if (scope.prefixes.length === 0) return false
    if (!scope.prefixes.some((prefix) => relMatchesPrefix(rel, prefix))) return false
  }
  if (scope.projectConstraint) {
    const projectPrefixes = scopeProjectPrefixes(scope, projects)
    if (projectPrefixes.length === 0) return false
    if (!projectPrefixes.some((prefix) => relMatchesPrefix(rel, prefix))) return false
  }
  if (scope.relConstraint) {
    if (scope.rels.length === 0) return false
    if (!scope.rels.includes(rel)) return false
  }
  if (!scope.includeInbox && isInboxRel(rel)) return false
  return true
}

function validateBridgeCollectionInput(input) {
  const fail = (code, message) => ({ ok: false, code, message })
  if (!isPlainObject(input)) return fail('INVALID_INPUT', '归集参数必须是对象')
  if (typeof input.turnKey !== 'string') return fail('INVALID_TURN_KEY', 'turnKey 必须是非空字符串')
  const turnKey = input.turnKey.trim()
  if (!turnKey || turnKey.length > BRIDGE_MAX_TURN_KEY || /[\u0000-\u001f\u007f]/.test(turnKey)) {
    return fail('INVALID_TURN_KEY', 'turnKey 必须非空且不超过 200 个字符')
  }
  if (typeof input.sessionId !== 'string') return fail('INVALID_SESSION_ID', 'sessionId 必须是非空字符串')
  const sessionId = input.sessionId.trim()
  if (!sessionId || sessionId.length > BRIDGE_MAX_SESSION_ID || /[\u0000-\u001f\u007f]/.test(sessionId)) {
    return fail('INVALID_SESSION_ID', 'sessionId 必须非空且不超过 200 个字符')
  }
  let title = '会话摘记'
  if (input.title !== undefined && input.title !== null) {
    if (typeof input.title !== 'string') return fail('INVALID_TITLE', 'title 必须是字符串')
    if (input.title.length > 400) return fail('INVALID_TITLE', 'title 过长')
    const cleaned = oneLine(input.title, 160)
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/[\\/:*?"<>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[.\s]+/, '')
      .trim()
    if (cleaned) {
      const candidate = safeName(cleaned.slice(0, BRIDGE_MAX_COLLECTION_TITLE))
      if (candidate) title = candidate
    }
  }
  if (typeof input.content !== 'string') return fail('INVALID_CONTENT', 'content 必须是引擎生成的短摘记文本')
  const content = input.content.replace(/\r\n?/g, '\n').trim()
  if (!content) return fail('INVALID_CONTENT', 'content 不能为空')
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(content)) return fail('INVALID_CONTENT', 'content 含有无效控制字符')
  if (Array.from(content).length > BRIDGE_MAX_COLLECTION_CONTENT) {
    return fail('CONTENT_TOO_LONG', 'content 仅接受不超过 4000 字的引擎摘记')
  }
  if (!Array.isArray(input.sources)) return fail('INVALID_SOURCES', 'sources 必须是数组')
  if (input.sources.length > BRIDGE_MAX_COLLECTION_SOURCES) return fail('TOO_MANY_SOURCES', 'sources 最多 20 项')
  const sources = []
  for (const source of input.sources) {
    if (!isPlainObject(source)) return fail('INVALID_SOURCES', 'sources 含有无效项')
    const out = {}
    let hasRef = false
    if (source.id !== undefined && source.id !== null) {
      if (typeof source.id !== 'string') return fail('INVALID_SOURCES', 'sources.id 必须是字符串')
      const id = source.id.trim()
      if (!id || id.length > 200 || /[\u0000-\u001f\u007f]/.test(id)) return fail('INVALID_SOURCES', 'sources.id 无效')
      out.id = id
      hasRef = true
    }
    if (source.rel !== undefined && source.rel !== null) {
      if (typeof source.rel !== 'string') return fail('INVALID_SOURCES', 'sources.rel 必须是字符串')
      const rel = safeRel(source.rel)
      if (!rel || isArchivedRel(rel)) return fail('INVALID_SOURCES', 'sources.rel 无效')
      out.rel = rel
      hasRef = true
    }
    if (!hasRef) return fail('INVALID_SOURCES', 'sources 每项至少需要 id 或 rel')
    if (source.hash !== undefined && source.hash !== null) {
      if (typeof source.hash !== 'string' || !/^[A-Za-z0-9:_-]{1,128}$/.test(source.hash)) {
        return fail('INVALID_SOURCES', 'sources.hash 无效')
      }
      out.hash = source.hash
    }
    if (source.title !== undefined && source.title !== null) {
      if (typeof source.title !== 'string') return fail('INVALID_SOURCES', 'sources.title 必须是字符串')
      out.title = oneLine(source.title, 200)
    }
    sources.push(out)
  }
  let reason = null
  if (input.reason !== undefined && input.reason !== null) {
    if (typeof input.reason !== 'string') return fail('INVALID_REASON', 'reason 必须是字符串')
    if (input.reason.length > 400) return fail('INVALID_REASON', 'reason 过长')
    reason = oneLine(input.reason, 200).trim() || null
  }
  return { ok: true, value: { turnKey, sessionId, title, content, sources, reason } }
}

/**
 * Create the optional Host-internal `no996KnowledgeV1` service.
 * `getLibrary` is read on every call so a controller rebind (root change)
 * immediately redirects the same service to the current library; the old
 * library is disposed and its references stop resolving.
 */
export function createKnowledgeBridge(getLibrary, options = {}) {
  const readLibrary = typeof getLibrary === 'function' ? getLibrary : () => getLibrary
  const opts = isPlainObject(options) ? options : {}
  const isServiceDisposed = typeof opts.isDisposed === 'function' ? opts.isDisposed : () => false
  const rootReason = typeof opts.rootReason === 'function' ? opts.rootReason : () => 'DATA_ROOT_UNCONFIGURED'
  const listeners = new Set()
  const turnSources = new Map()

  function normalizeTurnValue(turn) {
    if (isPlainObject(turn) && own(turn, 'turn')) turn = turn.turn
    if (typeof turn === 'number' && Number.isFinite(turn)) return turn
    if (typeof turn === 'string' && turn.trim()) return turn.trim()
    return null
  }

  function normalizeSessionValue(value) {
    return typeof value === 'string' && value.trim() ? value.trim() : null
  }

  async function prepareLibrary(lib) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (isServiceDisposed()) return { lib: null, reason: 'LIBRARY_DISPOSED' }
      if (!lib) {
        const reason = rootReason()
        return { lib: null, reason: typeof reason === 'string' && reason ? reason : 'DATA_ROOT_UNCONFIGURED' }
      }
      if (lib.disposed) return { lib: null, reason: 'LIBRARY_DISPOSED' }
      if (!lib.loaded) {
        try { await lib.load() } catch { /* re-evaluated on the next loop turn */ }
        continue
      }
      if (lib.disposed) return { lib: null, reason: 'LIBRARY_DISPOSED' }
      if (lib.missingRoot || !existsSync(lib.root)) return { lib: null, reason: 'ROOT_MISSING' }
      if (!lib.state || !lib.state.initialized) return { lib: null, reason: 'NOT_INITIALIZED' }
      const readonlyAllowed = lib.forcedReadOnly && lib.externalState && lib.lockHeld && !lib.lockConflict
      if (!readonlyAllowed && (lib.readOnly || !lib.lockHeld || lib.lockConflict)) return { lib: null, reason: 'LIBRARY_LOCKED' }
      if (lib.lockConflict || !lib.lockHeld) return { lib: null, reason: 'LIBRARY_LOCKED' }
      return { lib, reason: null }
    }
    return { lib: null, reason: 'LIBRARY_UNAVAILABLE' }
  }

  async function loadState() {
    return prepareLibrary(readLibrary())
  }

  async function resolveTarget(optionsInput, scope) {
    if (isServiceDisposed()) return { reason: 'LIBRARY_DISPOSED' }
    const sessionId = normalizeSessionValue(optionsInput.sessionId) || (scope ? normalizeSessionValue(scope.sessionId) : null)
    let libraryId = typeof optionsInput.libraryId === 'string' && optionsInput.libraryId.trim() ? optionsInput.libraryId.trim() : null
    if (!libraryId && scope && typeof scope.libraryId === 'string' && scope.libraryId.trim()) libraryId = scope.libraryId.trim()
    const rawTurn = optionsInput.turn !== undefined ? optionsInput.turn : (scope ? scope.turn : undefined)
    const turn = normalizeTurnValue(rawTurn)
    if (sessionId && typeof opts.resolveSession === 'function') {
      const resolved = await opts.resolveSession(sessionId, libraryId)
      if (resolved && resolved.disabled) return { sessionId, turn, libraryId, disabled: true, reason: 'SESSION_DISABLED' }
      if (resolved && resolved.lib) return { sessionId, turn, libraryId, lib: resolved.lib, libraryName: resolved.libraryName || resolved.lib.name || null }
      return { sessionId, turn, libraryId, reason: resolved?.reason || 'LIBRARY_UNAVAILABLE' }
    }
    if (libraryId && typeof opts.resolveLibraryById === 'function') {
      const lib = await opts.resolveLibraryById(libraryId)
      if (!lib) return { sessionId, turn, libraryId, reason: 'LIBRARY_UNAVAILABLE' }
      return { sessionId, turn, libraryId, lib, libraryName: lib.name || null }
    }
    return { sessionId, turn, libraryId, lib: readLibrary() }
  }

  function recordTurnSources(sessionId, turn, libraryId, libraryName, items) {
    if (!sessionId || turn === null || turn === undefined) return
    const key = `${sessionId}:${String(turn)}`
    let entry = turnSources.get(key)
    if (!entry) {
      if (turnSources.size >= MAX_TURN_SOURCES) {
        const oldest = turnSources.keys().next().value
        if (oldest !== undefined) turnSources.delete(oldest)
      }
      entry = { sessionId, turn, at: nowIso(), libraryId: libraryId || null, libraryName: libraryName || null, items: [] }
    }
    entry.at = nowIso()
    entry.libraryId = libraryId || entry.libraryId || null
    entry.libraryName = libraryName || entry.libraryName || null
    const merged = new Map()
    for (const item of entry.items) {
      if (!item) continue
      merged.set(`${item.libraryId || ''}:${item.id || item.rel}`, item)
    }
    for (const item of items) {
      if (!item || !item.rel) continue
      const record = {
        id: item.id,
        rel: item.rel,
        title: item.title,
        libraryId: item.libraryId || libraryId || null,
        libraryName: item.libraryName || libraryName || null,
        hash: item.hash,
        excerpt: item.excerpt,
      }
      merged.set(`${record.libraryId || ''}:${record.id || record.rel}`, record)
    }
    entry.items = [...merged.values()].slice(0, MAX_TURN_SOURCE_ITEMS)
    turnSources.set(key, entry)
  }

  function getTurnSources(sessionId, turn) {
    const sid = typeof sessionId === 'string' ? sessionId.trim() : String(sessionId ?? '')
    const normalizedTurn = normalizeTurnValue(turn)
    const entry = normalizedTurn === null ? null : turnSources.get(`${sid}:${String(normalizedTurn)}`)
    if (!entry) return { sessionId: sid, turn: normalizedTurn, at: null, libraryId: null, libraryName: null, items: [] }
    return {
      sessionId: entry.sessionId,
      turn: entry.turn,
      at: entry.at,
      libraryId: entry.libraryId || null,
      libraryName: entry.libraryName || null,
      items: entry.items.map((item) => ({ ...item })),
    }
  }

  async function searchAuthorized(query, searchOptions = {}) {
    try {
      const optionsInput = isPlainObject(searchOptions) ? searchOptions : {}
      const scope = parseBridgeScope(optionsInput.scope)
      const route = await resolveTarget(optionsInput, scope)
      if (route.disabled) return { available: false, items: [], libraryId: null, libraryName: null, reason: 'SESSION_DISABLED' }
      if (!route.lib) return { available: false, items: [], libraryId: null, libraryName: null, reason: route.reason || 'DATA_ROOT_UNCONFIGURED' }
      const state = await prepareLibrary(route.lib)
      if (!state.lib) return { available: false, items: [], libraryId: null, libraryName: null, reason: state.reason }
      const lib = state.lib
      const libraryId = lib.state.libraryId || null
      const libraryName = lib.name || route.libraryName || null
      const revision = Number.isInteger(lib.state.revision) ? lib.state.revision : 0
      const empty = (extra = {}) => ({ available: true, items: [], libraryId, libraryName, revision, ...extra })
      let limit = Number(optionsInput.limit)
      limit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), BRIDGE_MAX_LIMIT) : BRIDGE_DEFAULT_LIMIT
      if (typeof query !== 'string') return empty()
      const q = query.trim().toLowerCase().slice(0, BRIDGE_MAX_QUERY_CHARS)
      if (!q) return empty()
      if (scope.invalid) return empty({ reason: 'INVALID_SCOPE' })
      const projects = isPlainObject(lib.state.projects) ? lib.state.projects : {}
      const projectPrefixes = scopeProjectPrefixes(scope, projects)
      if (scope.projectConstraint && projectPrefixes.length === 0) return empty()
      if (scope.prefixConstraint && scope.prefixes.length === 0) return empty()
      if (scope.relConstraint && scope.rels.length === 0) return empty()
      if (scope.personaConstraint && scope.personaIds.length === 0) return empty()
      if (scope.productConstraint && scope.productIds.length === 0) return empty()
      const exactRels = scope.relConstraint ? new Set(scope.rels) : null
      const docs = isPlainObject(lib.state.docs) ? lib.state.docs : {}
      const candidates = []
      for (const [rel, doc] of Object.entries(docs)) {
        if (!doc || doc.kind !== 'document') continue
        if (typeof rel !== 'string' || !safeRel(rel)) continue
        if (isArchivedRel(rel)) continue
        if (!scope.includeInbox && isInboxRel(rel)) continue
        if (scope.prefixConstraint && !scope.prefixes.some((prefix) => relMatchesPrefix(rel, prefix))) continue
        if (scope.projectConstraint && !projectPrefixes.some((prefix) => relMatchesPrefix(rel, prefix))) continue
        if (exactRels && !exactRels.has(rel)) continue
        if (Number(doc.size) > MAX_TEXT_BYTES) continue
        let bytes
        try {
          const safe = await lib.resolveSafe(rel)
          const info = await lstat(safe.abs)
          if (info.isSymbolicLink() || !info.isFile() || info.size > MAX_TEXT_BYTES) continue
          bytes = await readFile(safe.abs)
        } catch {
          continue
        }
        if (!bytes || bytes.length > MAX_TEXT_BYTES) continue
        const text = bytes.toString('utf8')
        if (!scopeAllowsMetadata(scope, documentScopeMetadata(text))) continue
        const title = bridgeTitleFromRel(rel)
        const nameHit = title.toLowerCase().includes(q) || rel.toLowerCase().includes(q)
        const index = text.toLowerCase().indexOf(q)
        if (!nameHit && index < 0) continue
        const contentSnippet = index >= 0
          ? text.slice(Math.max(0, index - 50), index + 120).replace(/\s+/g, ' ').trim()
          : text.slice(0, 120).replace(/\s+/g, ' ').trim()
        const excerpt = (index >= 0 ? contentSnippet : `${rel} · ${contentSnippet}`).trim().slice(0, BRIDGE_MAX_EXCERPT_CHARS)
        candidates.push({
          score: (nameHit ? 10 : 0) + (index >= 0 ? 1 : 0),
          item: { id: `${KNOWLEDGE_DOC_ID_PREFIX}${rel}`, rel, title, excerpt, hash: sha256(bytes), revision },
        })
        if (candidates.length >= BRIDGE_MAX_CANDIDATES) break
      }
      candidates.sort((a, b) => b.score - a.score || a.item.rel.localeCompare(b.item.rel))
      const routed = Boolean(route.sessionId || route.libraryId)
      const items = candidates.slice(0, limit).map((entry) => {
        const item = { ...entry.item }
        if (routed) {
          item.libraryId = libraryId
          item.libraryName = libraryName
        }
        return item
      })
      if (route.sessionId && route.turn !== null) recordTurnSources(route.sessionId, route.turn, libraryId, libraryName, items)
      return { available: true, items, libraryId, libraryName, revision }
    } catch {
      return { available: false, items: [], libraryId: null, reason: 'SEARCH_FAILED' }
    }
  }

  async function resolveAuthorized(refOrRel, options = {}) {
    try {
      const optionsInput = isPlainObject(options) ? options : {}
      const scope = optionsInput.scope !== undefined && optionsInput.scope !== null ? parseBridgeScope(optionsInput.scope) : null
      const route = await resolveTarget(optionsInput, scope)
      if (route.disabled) return { available: false, reason: 'SESSION_DISABLED' }
      if (!route.lib) return { available: false, reason: route.reason || 'DATA_ROOT_UNCONFIGURED' }
      const state = await prepareLibrary(route.lib)
      if (!state.lib) return { available: false, reason: state.reason }
      const lib = state.lib
      if (scope && scope.invalid) return { available: false, reason: 'INVALID_SCOPE' }
      const extracted = extractBridgeRef(refOrRel)
      if (!extracted.ok) return { available: false, reason: extracted.reason }
      const libraryId = lib.state.libraryId || null
      const libraryName = lib.name || route.libraryName || null
      if (extracted.expectedLibraryId && extracted.expectedLibraryId !== libraryId) {
        return { available: false, reason: 'LIBRARY_CHANGED' }
      }
      const clean = safeRel(extracted.raw)
      if (!clean) return { available: false, reason: 'INVALID_PATH' }
      if (isArchivedRel(clean)) return { available: false, reason: 'ARCHIVED' }
      const projects = isPlainObject(lib.state.projects) ? lib.state.projects : {}
      if (scope && !scopeAllowsRelStructure(scope, projects, clean)) return { available: false, reason: 'OUT_OF_SCOPE' }
      const docs = isPlainObject(lib.state.docs) ? lib.state.docs : {}
      const doc = own(docs, clean) ? docs[clean] : null
      if (!doc) return { available: false, reason: 'NOT_INDEXED' }
      if (doc.kind !== 'document') return { available: false, reason: 'NOT_DOCUMENT' }
      let safe
      try {
        safe = await lib.resolveSafe(clean)
      } catch (error) {
        return { available: false, reason: error instanceof KnowledgeError ? error.code : 'INVALID_PATH' }
      }
      let info
      try {
        info = await lstat(safe.abs)
      } catch (error) {
        return { available: false, reason: error?.code === 'ENOENT' || error?.code === 'ENOTDIR' ? 'NOT_FOUND' : 'UNREADABLE' }
      }
      if (info.isSymbolicLink()) return { available: false, reason: 'PATH_ESCAPE' }
      if (!info.isFile()) return { available: false, reason: 'NOT_FOUND' }
      if (info.size > BRIDGE_MAX_HASH_BYTES) return { available: false, reason: 'FILE_TOO_LARGE' }
      let bytes
      try {
        bytes = await readFile(safe.abs)
      } catch (error) {
        return { available: false, reason: error?.code === 'ENOENT' ? 'NOT_FOUND' : 'UNREADABLE' }
      }
      if (bytes.length > BRIDGE_MAX_HASH_BYTES) return { available: false, reason: 'FILE_TOO_LARGE' }
      if (scope && !scopeAllowsMetadata(scope, documentScopeMetadata(bytes.toString('utf8')))) {
        return { available: false, reason: 'OUT_OF_SCOPE' }
      }
      return {
        available: true,
        id: `${KNOWLEDGE_DOC_ID_PREFIX}${clean}`,
        rel: clean,
        title: bridgeTitleFromRel(clean),
        hash: sha256(bytes),
        revision: Number.isInteger(lib.state.revision) ? lib.state.revision : 0,
        libraryId,
        libraryName,
      }
    } catch {
      return { available: false, reason: 'RESOLVE_FAILED' }
    }
  }

  async function offerCollection(input) {
    try {
      const validation = validateBridgeCollectionInput(input)
      if (!validation.ok) return bridgeOfferRejected(validation.code, validation.message, 400)
      const state = await loadState()
      if (!state.lib) {
        const code = state.reason || 'LIBRARY_UNAVAILABLE'
        return bridgeOfferRejected(code, bridgeReasonMessage(code), bridgeReasonStatus(code))
      }
      const value = validation.value
      try {
        const result = await state.lib.offerCollectionPending({
          dedupeKey: `${KNOWLEDGE_COLLECTION_DEDUPE_PREFIX}${value.turnKey}`,
          turnKey: value.turnKey,
          sessionId: value.sessionId,
          title: value.title,
          content: value.content,
          sources: value.sources,
          reason: value.reason,
        })
        return {
          ok: true,
          duplicate: result.duplicate === true,
          rel: result.rel,
          revision: result.revision,
          status: 'pending',
          libraryId: state.lib.state.libraryId || null,
        }
      } catch (error) {
        if (error instanceof KnowledgeError) return bridgeOfferRejected(error.code, error.message, error.status)
        return bridgeOfferRejected('OFFER_FAILED', bridgeReasonMessage('OFFER_FAILED'), 500)
      }
    } catch {
      return bridgeOfferRejected('OFFER_FAILED', bridgeReasonMessage('OFFER_FAILED'), 500)
    }
  }

  function onChange(listener) {
    if (typeof listener !== 'function') return () => {}
    if (isServiceDisposed()) return () => {}
    listeners.add(listener)
    let active = true
    return () => {
      if (!active) return
      active = false
      listeners.delete(listener)
    }
  }

  function emit(event) {
    for (const listener of [...listeners]) {
      try {
        const result = listener(event)
        if (result && typeof result.catch === 'function') result.catch(() => {})
      } catch {
        // A listener failure must never break reconcile or another listener.
      }
    }
  }

  function emitFromLibrary(lib, event) {
    if (isServiceDisposed()) return
    if (readLibrary() !== lib) return
    const changes = Array.isArray(event?.changes)
      ? event.changes.map((entry) => ({ revision: entry.revision, type: entry.type, rel: entry.rel, at: entry.at }))
      : []
    emit({
      type: 'docs-changed',
      libraryId: lib.state?.libraryId || null,
      revision: Number.isInteger(lib.state?.revision) ? lib.state.revision : 0,
      at: typeof event?.at === 'string' && event.at ? event.at : nowIso(),
      reason: typeof event?.reason === 'string' ? event.reason : 'scan',
      changes,
    })
  }

  function notifyControllerEvent(event) {
    emit({
      type: event?.type === 'library-disposed' ? 'library-disposed' : 'library-rebound',
      libraryId: event?.libraryId ?? null,
      revision: Number.isInteger(event?.revision) ? event.revision : 0,
      at: typeof event?.at === 'string' && event.at ? event.at : nowIso(),
      reason: typeof event?.reason === 'string' ? event.reason : undefined,
    })
  }

  function clearListeners() {
    listeners.clear()
    turnSources.clear()
  }

  async function getSessionBinding(sessionId) {
    try {
      if (typeof sessionId !== 'string' || !sessionId.trim()) {
        return { projectId: null, pinned: [], available: false, reason: 'INVALID_SESSION' }
      }
      const sid = sessionId.trim()
      if (isServiceDisposed()) return { projectId: null, pinned: [], available: false, reason: 'LIBRARY_DISPOSED' }
      let selection = null
      if (typeof opts.getSessionSelection === 'function') {
        try { selection = await opts.getSessionSelection(sid) } catch { selection = null }
      }
      if (selection && selection.enabled === false) {
        return {
          projectId: null,
          pinned: [],
          available: true,
          enabled: false,
          libraryId: selection.libraryId ?? null,
          libraryName: selection.libraryName ?? null,
          reason: selection.reason || 'SESSION_DISABLED',
        }
      }
      let targetLib = selection && selection.lib ? selection.lib : null
      if (!targetLib && typeof opts.resolveSession === 'function') {
        const resolved = await opts.resolveSession(sid)
        if (resolved && resolved.disabled) {
          return {
            projectId: null,
            pinned: [],
            available: true,
            enabled: false,
            libraryId: selection?.libraryId ?? null,
            libraryName: selection?.libraryName ?? resolved.libraryName ?? null,
            reason: 'SESSION_DISABLED',
          }
        }
        if (resolved && resolved.lib) targetLib = resolved.lib
      }
      if (!targetLib) targetLib = readLibrary()
      const state = await prepareLibrary(targetLib)
      if (!state.lib) {
        return {
          projectId: null,
          pinned: [],
          available: false,
          enabled: selection?.enabled !== false,
          libraryId: selection?.libraryId ?? targetLib?.state?.libraryId ?? null,
          libraryName: targetLib?.name ?? selection?.libraryName ?? null,
          reason: state.reason || 'LIBRARY_UNAVAILABLE',
        }
      }
      const result = await state.lib.getBinding(sid)
      return {
        projectId: result?.binding?.projectId ?? null,
        pinned: Array.isArray(result?.binding?.pinned) ? [...result.binding.pinned] : [],
        available: true,
        enabled: true,
        libraryId: state.lib.state.libraryId || null,
        libraryName: state.lib.name || null,
      }
    } catch {
      return { projectId: null, pinned: [], available: false, reason: 'BINDING_UNAVAILABLE' }
    }
  }

  const service = {
    version: BRIDGE_CONTRACT_VERSION,
    searchAuthorized,
    resolveAuthorized,
    offerCollection,
    onChange,
    search: searchAuthorized,
    resolve: resolveAuthorized,
    getSessionBinding,
    getTurnSources,
  }
  Object.defineProperties(service, {
    _emitFromLibrary: { value: emitFromLibrary, enumerable: false },
    _notifyControllerEvent: { value: notifyControllerEvent, enumerable: false },
    _clearListeners: { value: clearListeners, enumerable: false },
    _listenerCount: { get: () => listeners.size, enumerable: false },
  })
  return service
}

/* -------------------------------- settings ------------------------------- */

async function readSettings(file) {
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'))
    return isPlainObject(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

/* --------------------- v2 inspection / copy / job helpers ---------------- */

function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms))
}

function nearestExistingDirectory(target) {
  let current = resolve(target)
  for (let i = 0; i < 200; i += 1) {
    try {
      const info = statSync(current)
      return info.isDirectory() ? current : null
    } catch {
      // keep walking up
    }
    const parent = dirname(current)
    if (parent === current) return null
    current = parent
  }
  return null
}

/**
 * Real write probe: create + write + unlink a temp file in `target` (or its
 * nearest existing ancestor when `target` does not exist yet). Never creates
 * directories and always removes the probe file when possible.
 */
function probeWritableDir(target) {
  try {
    const resolved = resolve(target)
    let dir = null
    if (existsSync(resolved)) {
      const info = statSync(resolved)
      if (!info.isDirectory()) return false
      dir = resolved
    } else {
      dir = nearestExistingDirectory(resolved)
    }
    if (!dir) return false
    const probe = join(dir, `.no996-write-probe-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.tmp`)
    try {
      writeFileSync(probe, 'probe', { encoding: 'utf8', flag: 'wx' })
    } catch {
      return false
    }
    try { unlinkSync(probe) } catch { /* best effort cleanup */ }
    return true
  } catch {
    return false
  }
}

async function countFilesRecursive(dir) {
  let count = 0
  let entries
  try { entries = await readdir(dir, { withFileTypes: true }) } catch { return 0 }
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue
    const abs = join(dir, entry.name)
    if (entry.isDirectory()) count += await countFilesRecursive(abs)
    else if (entry.isFile()) count += 1
  }
  return count
}

const KIND_LABELS = {
  'native-complete': '标准知识库',
  'native-partial': '部分初始化的知识库',
  markdown: '普通 Markdown 文件夹',
  mixed: '混合文档文件夹',
  'other-kb': '其他知识库文件夹',
  empty: '空文件夹',
  unsupported: '不支持的文件夹',
}

function suggestCopyTarget(root, env) {
  try {
    const workbench = envValue(env, WORKBENCH_DATA_ENV) || envValue(env, FALLBACK_WORKBENCH_DATA_ENV)
    const base = workbench && isAbsolute(workbench) ? resolve(workbench) : settingsDir(env)
    const kbDir = join(base, '知识库')
    const name = basename(root) || '知识库'
    const conflicts = (candidate) => existsSync(candidate) || samePath(candidate, root) || isWithin(root, candidate) || isWithin(candidate, root)
    let target = join(kbDir, name)
    let suffix = 0
    while (conflicts(target)) {
      suffix += 1
      target = join(kbDir, suffix === 1 ? `${name}-副本` : `${name}-副本${suffix}`)
      if (suffix > 999) return null
    }
    if (!probeWritableDir(kbDir)) return null
    return target
  } catch {
    return null
  }
}

async function inspectDirectory(root, env = process.env, options = {}) {
  const knownLockIds = options.knownLockInstanceIds instanceof Set ? options.knownLockInstanceIds : new Set()
  const resolved = resolve(root)
  const exists = existsSync(resolved)
  let isDirectory = false
  let info = null
  if (exists) {
    try { info = statSync(resolved); isDirectory = info.isDirectory() } catch { isDirectory = false }
  }
  let readable = false
  if (exists) {
    if (isDirectory) {
      try { await readdir(resolved); readable = true } catch { readable = false }
    } else {
      readable = true
    }
  }
  const writable = isDirectory ? probeWritableDir(resolved) : (exists ? false : probeWritableDir(resolved))
  let stateWritable = false
  if (isDirectory) {
    const metaPath = join(resolved, META_DIR)
    if (existsSync(metaPath)) {
      try { stateWritable = statSync(metaPath).isDirectory() ? probeWritableDir(metaPath) : false } catch { stateWritable = false }
    } else {
      stateWritable = writable
    }
  } else if (!exists) {
    stateWritable = writable
  }
  let lockConflict = false
  let lockInfo = null
  if (isDirectory) {
    const lock = readLockFile(join(resolved, META_DIR, LOCK_FILE))
    if (lock && isProcessAlive(lock.pid)) {
      const ownInstance = typeof lock.instanceId === 'string' && knownLockIds.has(lock.instanceId)
      if (!ownInstance) {
        lockConflict = true
        lockInfo = lock
      }
    }
  }
  const stats = { totalFiles: 0, indexable: 0, markdown: 0, text: 0, otherText: 0, images: 0, binary: 0, excluded: 0, tooLarge: 0, unreadable: 0 }
  const extCounts = new Map()
  let excludedDirFiles = 0
  let tmpFiles = 0
  const presentDirs = []
  if (isDirectory) {
    for (const dir of TOP_DIRS) {
      try {
        const st = await lstat(join(resolved, dir.name))
        if (!st.isSymbolicLink() && st.isDirectory()) presentDirs.push(dir.name)
      } catch { /* missing */ }
    }
  }
  const walkInspect = async (absDir, relDir) => {
    let entries
    try {
      entries = await readdir(absDir, { withFileTypes: true })
    } catch {
      stats.unreadable += 1
      return
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue
      const abs = join(absDir, entry.name)
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name
      let st
      try { st = await lstat(abs) } catch { stats.unreadable += 1; continue }
      if (st.isSymbolicLink()) continue
      if (st.isDirectory()) {
        const lower = entry.name.toLowerCase()
        if (lower === '.git' || lower === 'node_modules' || lower === META_DIR) {
          const count = await countFilesRecursive(abs)
          excludedDirFiles += count
          stats.excluded += count
          stats.totalFiles += count
          continue
        }
        await walkInspect(abs, rel)
      } else if (st.isFile()) {
        stats.totalFiles += 1
        if (entry.name.endsWith('.tmp')) {
          tmpFiles += 1
          stats.excluded += 1
          continue
        }
        const ext = pathExt(entry.name)
        const typeKey = ext || '(none)'
        extCounts.set(typeKey, (extCounts.get(typeKey) || 0) + 1)
        if (IMAGE_MIME.has(ext)) { stats.images += 1; continue }
        if (!TEXT_EXT.has(ext)) { stats.binary += 1; continue }
        if (st.size > MAX_TEXT_BYTES) { stats.tooLarge += 1; continue }
        try {
          await access(abs)
        } catch {
          stats.unreadable += 1
          continue
        }
        stats.indexable += 1
        stats.text += 1
        if (MARKDOWN_EXT.has(ext)) stats.markdown += 1
        else stats.otherText += 1
      }
    }
  }
  if (isDirectory && readable) await walkInspect(resolved, '')
  let hasState = false
  let hasIndex = false
  if (isDirectory) {
    const statePath = join(resolved, META_DIR, STATE_FILE)
    if (existsSync(statePath)) {
      hasState = true
      try {
        const parsed = JSON.parse(await readFile(statePath, 'utf8'))
        hasIndex = Boolean(parsed && (parsed.initialized === true || (isPlainObject(parsed.docs) && Object.keys(parsed.docs).length > 0)))
      } catch {
        hasIndex = false
      }
    }
  }
  const otherKb = isDirectory && ['.obsidian', '.logseq', '.siyuan', '.roam'].some((name) => existsSync(join(resolved, name)))
  let kind
  if (!exists) kind = 'empty'
  else if (!isDirectory) kind = 'unsupported'
  else if (otherKb) kind = 'other-kb'
  else if (hasState && presentDirs.length >= TOP_DIRS.length) kind = 'native-complete'
  else if (hasState || presentDirs.length > 0) kind = 'native-partial'
  else if (stats.indexable > 0) {
    kind = stats.markdown > 0 && stats.otherText === 0 ? 'markdown' : 'mixed'
  } else if (stats.totalFiles === 0) kind = 'empty'
  else kind = 'unsupported'

  let permission
  if (!exists) permission = 'missing'
  else if (!readable) permission = 'denied'
  else if (lockConflict) permission = 'locked'
  else if (isDirectory && writable) permission = 'readwrite'
  else permission = 'readonly'
  const permissionSummaries = {
    missing: '目录不存在，可创建',
    denied: '无法读取该目录',
    locked: '可读取，但正被另一个实例使用',
    readwrite: '可读写',
    readonly: '可读取，暂时无法写入',
  }
  const permissions = {
    readable,
    writable,
    stateWritable,
    lockConflict,
    summary: permissionSummaries[permission] || '目录不可用',
  }

  let recommendedMode
  if (!exists) recommendedMode = 'standard'
  else if (!isDirectory) recommendedMode = 'choose'
  else if (lockConflict) recommendedMode = 'readonly'
  else if (kind === 'native-complete') recommendedMode = writable ? 'attach' : 'readonly'
  else if (kind === 'native-partial') recommendedMode = writable ? 'standard' : 'readonly'
  else if (kind === 'other-kb') recommendedMode = writable ? 'copy' : 'readonly'
  else if (kind === 'empty') recommendedMode = writable ? 'standard' : 'choose'
  else if (kind === 'markdown' || kind === 'mixed') recommendedMode = writable ? 'index' : 'readonly'
  else recommendedMode = 'choose'

  const planMode = recommendedMode === 'standard' || recommendedMode === 'attach' ? 'standard' : 'index'
  const createDirs = planMode === 'standard' && isDirectory || planMode === 'standard' && !exists
    ? TOP_DIRS.map((dir) => dir.name).filter((name) => !presentDirs.includes(name))
    : []
  const createConfig = hasState ? [] : ['.no996/knowledge-state.json']
  const plan = {
    mode: planMode,
    createDirs,
    createConfig,
    modifiesExisting: false,
    willIndex: stats.indexable,
  }
  const fileTypes = [...extCounts.entries()]
    .map(([ext, count]) => ({ ext, count, indexable: TEXT_EXT.has(ext) }))
    .sort((a, b) => b.count - a.count || a.ext.localeCompare(b.ext))
  const excludedRules = [
    { rule: 'node_modules、.git、.no996', count: excludedDirFiles, reason: '系统与依赖目录' },
  ]
  if (tmpFiles > 0) excludedRules.push({ rule: '*.tmp', count: tmpFiles, reason: '临时文件' })

  return {
    root: resolved,
    exists,
    isDirectory,
    permission,
    permissions,
    kind,
    kindLabel: KIND_LABELS[kind] || '文件夹',
    recommendedMode,
    stats,
    fileTypes,
    excludedRules,
    existing: { dirs: presentDirs, config: hasState, index: hasIndex },
    plan,
    copyTarget: suggestCopyTarget(resolved, env),
    lock: lockInfo ? { pid: lockInfo.pid ?? null, instanceId: lockInfo.instanceId ?? null, at: lockInfo.at ?? null } : null,
  }
}

async function copyImportDirectory(sourceRaw, targetRaw) {
  if (typeof sourceRaw !== 'string' || !sourceRaw.trim() || typeof targetRaw !== 'string' || !targetRaw.trim()) {
    throw new KnowledgeError(400, 'INVALID_INPUT', '需要提供源目录与目标目录')
  }
  const source = resolve(sourceRaw.trim())
  const target = resolve(targetRaw.trim())
  if (samePath(source, target)) throw new KnowledgeError(400, 'TARGET_IS_SOURCE', '目标目录不能与源目录相同')
  if (isWithin(source, target) || isWithin(target, source)) {
    throw new KnowledgeError(400, 'TARGET_NESTED', '目标目录不能与源目录互相嵌套')
  }
  let srcInfo
  try {
    srcInfo = await stat(source)
  } catch {
    throw new KnowledgeError(404, 'SOURCE_MISSING', '源目录不存在')
  }
  if (!srcInfo.isDirectory()) throw new KnowledgeError(400, 'SOURCE_MISSING', '源路径不是文件夹')
  if (existsSync(target)) {
    const error = new KnowledgeError(409, 'TARGET_EXISTS', '目标目录已存在')
    error.suggestedTarget = suggestCopyTarget(source, process.env)
    throw error
  }
  let copiedFiles = 0
  let bytes = 0
  try {
    await mkdir(target, { recursive: true })
    const copyDir = async (srcDir, dstDir, relDir) => {
      const entries = await readdir(srcDir, { withFileTypes: true })
      for (const entry of entries) {
        const rel = relDir ? `${relDir}/${entry.name}` : entry.name
        const lower = entry.name.toLowerCase()
        if (lower === '.git' || lower === 'node_modules') continue
        if (rel === `${META_DIR}/${LOCK_FILE}` || rel === `${META_DIR}/trash` || rel.startsWith(`${META_DIR}/trash/`)) continue
        const src = join(srcDir, entry.name)
        const dst = join(dstDir, entry.name)
        let info
        try { info = await lstat(src) } catch { continue }
        if (info.isSymbolicLink()) continue
        if (info.isDirectory()) {
          await mkdir(dst, { recursive: true })
          await copyDir(src, dst, rel)
        } else if (info.isFile()) {
          await copyFile(src, dst)
          copiedFiles += 1
          bytes += info.size
        }
      }
    }
    await copyDir(source, target, '')
  } catch (error) {
    await rm(target, { recursive: true, force: true }).catch(() => {})
    if (error instanceof KnowledgeError) throw error
    if (error?.code === 'EEXIST') throw new KnowledgeError(409, 'TARGET_EXISTS', '目标目录已存在')
    throw new KnowledgeError(500, 'COPY_FAILED', '复制文件夹失败')
  }
  return { ok: true, target, copiedFiles, bytes }
}

/* ------------------------------ host controller -------------------------- */

function createKnowledgeControllerLegacy({ config = {}, env = process.env, admit, settingsFile: explicitSettingsFile = null, watchEnabled = true }) {
  const settingsFile = explicitSettingsFile || join(settingsDir(env), 'no996-workbench-knowledge.json')
  let library = null
  let activeRoot = null
  let activeSource = null
  let activeError = null
  let bindingToken = 0
  let disposed = false
  const bridge = createKnowledgeBridge(() => library, {
    isDisposed: () => disposed,
    rootReason: () => activeError || 'DATA_ROOT_UNCONFIGURED',
  })

  function rootLocked() {
    return Boolean((typeof config?.dataRoot === 'string' && config.dataRoot.trim()) || envValue(env, DATA_ROOT_ENV))
  }

  async function rebind() {
    const my = ++bindingToken
    let persisted = {}
    if (!rootLocked()) {
      persisted = await readSettings(settingsFile)
      if (my !== bindingToken) return
    }
    const resolution = resolveConfiguredRoot(config, env, persisted)
    if (my !== bindingToken) return
    const previous = library
    library = null
    try { previous?.dispose() } catch { /* ignore */ }
    activeRoot = resolution.root || null
    activeSource = resolution.source || null
    activeError = resolution.ok ? null : resolution.code
    if (disposed) return
    if (!resolution.ok) {
      bridge._notifyControllerEvent({ type: 'library-rebound', libraryId: null, revision: 0, reason: activeError, at: nowIso() })
      return
    }
    const lib = new KnowledgeLibrary(resolution.root, env, {
      onDocsChanged: (event) => bridge._emitFromLibrary(lib, event),
    })
    library = lib
    await lib.load()
    if (my !== bindingToken || disposed) {
      try { lib.dispose() } catch { /* ignore */ }
      if (library === lib) library = null
      return
    }
    if (lib.state.initialized) {
      await lib.reconcile('startup').catch(() => {})
      if (my !== bindingToken || disposed) return
    }
    if (watchEnabled) lib.startWatching()
    activeError = null
    bridge._notifyControllerEvent({
      type: 'library-rebound',
      libraryId: lib.state.libraryId || null,
      revision: Number.isInteger(lib.state.revision) ? lib.state.revision : 0,
      reason: 'bound',
      at: nowIso(),
    })
  }

  function publicMeta() {
    const settingsEditable = !rootLocked()
    const base = {
      plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name: PLUGIN_ID },
      configured: false,
      root: null,
      rootSource: activeSource || null,
      rootError: activeError || 'DATA_ROOT_UNCONFIGURED',
      settingsEditable,
      initialized: false,
      libraryId: null,
      revision: 0,
      docsCount: 0,
      skillsCount: 0,
      projectsCount: 0,
      lastScanAt: null,
      lastScanError: null,
      lastChangeAt: null,
      watcher: 'off',
      missingRoot: false,
      readOnly: false,
      lockConflict: null,
      template: TOP_DIRS,
      projectSubdirs: PROJECT_SUBDIRS,
    }
    if (!activeRoot) return base
    if (!library) return { ...base, root: activeRoot }
    return { ...library.meta(), rootSource: activeSource, rootError: null, settingsEditable }
  }

  function unconfiguredChanges(since, all) {
    const reset = all ? false : (typeof since !== 'number' || !Number.isFinite(since) || since < 0 || since > 0)
    return { revision: 0, libraryId: null, reset, changes: [], lastScanAt: null, initialized: false, missingRoot: false, watcher: 'off', lastChangeAt: null }
  }

  async function handler(request, response, peer) {
    try {
      let admission
      if (peer) admission = { peer }
      else {
        try { admission = await admit(request) } catch { admission = { rejection: 401 } }
      }
      if (!admission || 'rejection' in admission) {
        const status = typeof admission?.rejection === 'number' ? admission.rejection : 401
        sendError(response, status, status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN', '未授权的请求')
        return
      }
      const admitted = admission.peer
      if (!admitted || admitted.principal?.kind !== 'owner' || admitted.signal?.aborted) {
        sendError(response, 403, 'FORBIDDEN', '仅已认证的 owner 可以访问知识库')
        return
      }
      const url = new URL(request.url ?? '/', 'http://dsh.invalid')
      const pathname = url.pathname
      let sub = pathname.startsWith(`${API_PREFIX}/`) ? pathname.slice(API_PREFIX.length + 1) : pathname === API_PREFIX ? '' : null
      if (sub === null) { sendError(response, 404, 'NOT_FOUND', '接口不存在'); return }
      const method = String(request.method ?? 'GET').toUpperCase()
      let body = {}
      if (method !== 'GET' && method !== 'HEAD') {
        let raw
        try {
          raw = await readBody(request)
        } catch (error) {
          if (error?.code === 'BODY_TOO_LARGE') { sendError(response, 413, 'BODY_TOO_LARGE', '请求体超过上限'); return }
          sendError(response, 400, 'INVALID_INPUT', '无法读取请求体'); return
        }
        if (raw.length > 0) {
          try {
            const parsed = JSON.parse(raw.toString('utf8'))
            if (!isPlainObject(parsed)) throw new Error('not object')
            body = parsed
          } catch {
            sendError(response, 400, 'INVALID_INPUT', '请求体必须是合法 JSON 对象'); return
          }
        }
      }
      if (sub === '' || sub === '/') sub = 'meta'

      if (sub === 'meta' && method === 'GET') { sendJson(response, 200, publicMeta()); return }

      if (sub === 'config' && method === 'POST') {
        if (rootLocked()) { sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能在面板中更改'); return }
        const validation = validateRoot(body.dataRoot, env)
        if (!validation.ok) { sendError(response, 400, validation.code, rootMessage(validation.code)); return }
        try {
          await mkdir(settingsDir(env), { recursive: true })
          await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: validation.root }, null, 2)}\n`)
        } catch {
          sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
        }
        await rebind()
        sendJson(response, 200, publicMeta()); return
      }

      if (sub === 'bootstrap/preview' && method === 'POST') {
        let candidate
        if (body.dataRoot !== undefined && body.dataRoot !== null && body.dataRoot !== '') {
          candidate = validateRoot(body.dataRoot, env)
        } else if (activeRoot) {
          candidate = validateRoot(activeRoot, env)
        } else {
          candidate = { ok: false, code: activeError || 'DATA_ROOT_UNCONFIGURED' }
        }
        if (!candidate.ok) { sendError(response, 400, candidate.code || 'DATA_ROOT_UNCONFIGURED', rootMessage(candidate.code)); return }
        const root = candidate.root
        let rootExists = false
        let rootIsDir = false
        let rootConflict = false
        try {
          const st = await stat(root)
          rootExists = true
          if (st.isDirectory()) rootIsDir = true
          else rootConflict = true
        } catch { /* root missing */ }
        const dirs = []
        for (const dir of TOP_DIRS) {
          let status = 'missing'
          if (rootExists) {
            if (!rootIsDir) status = 'conflict'
            else {
              try {
                const st = await lstat(join(root, dir.name))
                if (st.isSymbolicLink() || !st.isDirectory()) status = 'conflict'
                else status = 'existing'
              } catch { status = 'missing' }
            }
          }
          dirs.push({ name: dir.name, desc: dir.desc, status, children: [...dir.children] })
        }
        sendJson(response, 200, { root, rootExists, rootIsDir, rootConflict, dirs, template: TOP_DIRS }); return
      }

      if (sub === 'bootstrap/confirm' && method === 'POST') {
        // Validate subdirs first: an illegal request must not create anything at all.
        normalizeSubdirRequests(body.subdirs)
        const locked = rootLocked()
        if (body.dataRoot !== undefined && body.dataRoot !== null && body.dataRoot !== '') {
          const validation = validateRoot(body.dataRoot, env)
          if (!validation.ok) { sendError(response, 400, validation.code, rootMessage(validation.code)); return }
          if (locked) {
            if (!activeRoot || !samePath(validation.root, activeRoot)) {
              sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能更改'); return
            }
          } else if (!activeRoot || !samePath(validation.root, activeRoot)) {
            try {
              await mkdir(settingsDir(env), { recursive: true })
              await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: validation.root }, null, 2)}\n`)
            } catch {
              sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
            }
            await rebind()
          }
        }
        if (!library) { sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED')); return }
        const includeTemplates = body.includeTemplates === true || body.fullSubdirs === true
        const result = await library.initLibrary({ includeTemplates, fullSubdirs: body.fullSubdirs === true, subdirs: body.subdirs })
        await library.reconcile('bootstrap')
        if (watchEnabled) library.startWatching()
        sendJson(response, 200, { ...result, ...publicMeta(), revision: library.state.revision }); return
      }

      if (sub === 'changes' && method === 'GET') {
        const rawSince = url.searchParams.get('since')
        const since = rawSince === null || rawSince === '' ? 0 : Number(rawSince)
        const rawWait = Number(url.searchParams.get('wait') || 0)
        const wait = Number.isFinite(rawWait) ? Math.min(Math.max(Math.floor(rawWait), 0), MAX_WAIT_MS) : 0
        const all = url.searchParams.get('all') === '1' || url.searchParams.get('history') === '1'
        if (!library) { sendJson(response, 200, unconfiguredChanges(since, all)); return }
        let snapshot = library.changesSnapshot(since, { all })
        if (!all && wait > 0 && snapshot.revision === since && !snapshot.reset) {
          const controller = new AbortController()
          const onClose = () => { if (!response.writableEnded) controller.abort() }
          response.on('close', onClose)
          request.on('aborted', onClose)
          await library.waitForRevisionChange(since, wait, (cb) => {
            if (controller.signal.aborted) { cb(); return () => {} }
            controller.signal.addEventListener('abort', cb, { once: true })
            return () => controller.signal.removeEventListener('abort', cb)
          })
          response.removeListener('close', onClose)
          request.removeListener('aborted', onClose)
          if (controller.signal.aborted || response.destroyed) return
          snapshot = library.changesSnapshot(since, { all })
        }
        sendJson(response, 200, snapshot); return
      }

      const activeLibrary = library
      if (!activeLibrary) {
        sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED'))
        return
      }

      switch (`${method} ${sub}`) {
        case 'GET tree': sendJson(response, 200, await activeLibrary.tree()); return
        case 'GET skills': sendJson(response, 200, { skills: await activeLibrary.skills(), revision: activeLibrary.state.revision, lastScanAt: activeLibrary.lastScanAt }); return
        case 'GET projects': sendJson(response, 200, { projects: await activeLibrary.listProjects(), revision: activeLibrary.state.revision }); return
        case 'GET raw': {
          const target = await activeLibrary.resolveSafe(url.searchParams.get('rel'))
          const ext = pathExt(target.rel)
          const mime = IMAGE_MIME.get(ext)
          if (!mime) throw new KnowledgeError(415, 'UNSUPPORTED_MEDIA_TYPE', '仅支持读取图片文件')
          let info
          try { info = await stat(target.abs) } catch { throw new KnowledgeError(404, 'ASSET_NOT_FOUND', '图片不存在') }
          if (!info.isFile()) throw new KnowledgeError(404, 'ASSET_NOT_FOUND', '图片不存在')
          if (info.size > MAX_IMAGE_BYTES) throw new KnowledgeError(413, 'OVERSIZED_ASSET', '图片超过大小上限')
          const buf = await readFile(target.abs)
          if (buf.length > MAX_IMAGE_BYTES) throw new KnowledgeError(413, 'OVERSIZED_ASSET', '图片超过大小上限')
          if (!looksLikeImage(ext, buf)) throw new KnowledgeError(415, 'UNSUPPORTED_MEDIA_TYPE', '文件内容不是受支持的图片')
          const etag = `"${sha256(buf)}"`
          const headers = {
            'content-type': mime,
            'cache-control': 'private, max-age=0, must-revalidate',
            'x-content-type-options': 'nosniff',
            etag,
          }
          if (mime === 'image/svg+xml') {
            headers['content-security-policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
          }
          if (request.headers['if-none-match'] === etag) {
            response.writeHead(304, headers)
            response.end()
            return
          }
          response.writeHead(200, { ...headers, 'content-length': String(buf.length) })
          response.end(buf)
          return
        }
        case 'POST document/read': sendJson(response, 200, await activeLibrary.readDocument(body.rel)); return
        case 'POST document/save': sendJson(response, 200, await activeLibrary.saveDocument(body.rel, body.content, body.expectedHash)); return
        case 'POST document/create': sendJson(response, 200, await activeLibrary.createDocument(body)); return
        case 'POST document/move': sendJson(response, 200, await activeLibrary.moveDocument(body)); return
        case 'POST document/delete': {
          if (body.confirm !== true) { sendError(response, 400, 'CONFIRM_REQUIRED', '删除需要明确确认'); return }
          sendJson(response, 200, await activeLibrary.deleteDocument(body)); return
        }
        case 'POST search': sendJson(response, 200, { results: await activeLibrary.search(body) }); return
        case 'POST project/create': sendJson(response, 200, await activeLibrary.createProject(body)); return
        case 'POST delivery/set': sendJson(response, 200, await activeLibrary.setDelivery(body)); return
        case 'POST sync': await activeLibrary.reconcile('manual'); sendJson(response, 200, { revision: activeLibrary.state.revision, lastScanAt: activeLibrary.lastScanAt }); return
        case 'POST inbox/offer': sendJson(response, 200, await activeLibrary.offerInbox(body)); return
        case 'POST session/binding/get': sendJson(response, 200, await activeLibrary.getBinding(body.sessionId)); return
        case 'POST session/binding/set': sendJson(response, 200, await activeLibrary.setBinding(body)); return
        default: sendError(response, 404, 'NOT_FOUND', '接口不存在或方法不受支持'); return
      }
    } catch (error) {
      if (response.writableEnded || response.destroyed) return
      if (!response.headersSent) {
        if (error instanceof KnowledgeError) sendError(response, error.status, error.code, error.message)
        else if (error?.code === 'ENOENT') sendError(response, 404, 'NOT_FOUND', '目标不存在')
        else if (error?.code === 'EACCES' || error?.code === 'EPERM') sendError(response, 403, 'ACCESS_DENIED', '没有访问该路径的权限')
        else if (error?.code === 'ENOTDIR' || error?.code === 'EISDIR') sendError(response, 400, 'INVALID_PATH', '资源路径无效')
        else if (error?.code === 'EEXIST') sendError(response, 409, 'ALREADY_EXISTS', '目标已存在')
        else sendError(response, 500, 'INTERNAL_ERROR', '知识库处理请求失败，请稍后重试')
      } else {
        try { response.end() } catch { /* ignore */ }
      }
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    bindingToken += 1
    const previous = library
    library = null
    const previousLibraryId = previous?.state?.libraryId ?? null
    const previousRevision = Number.isInteger(previous?.state?.revision) ? previous.state.revision : 0
    try { previous?.dispose() } catch { /* ignore */ }
    bridge._notifyControllerEvent({
      type: 'library-disposed',
      libraryId: previousLibraryId,
      revision: previousRevision,
      reason: 'disposed',
      at: nowIso(),
    })
    bridge._clearListeners()
  }

  return {
    handler,
    rebind,
    publicMeta,
    dispose,
    get library() { return library },
    get service() { return bridge },
    get bridge() { return bridge },
    get settingsFile() { return settingsFile },
  }
}

/* ------------------------- host controller v2 ---------------------------- */

function createKnowledgeController({ config = {}, env = process.env, admit, settingsFile: explicitSettingsFile = null, watchEnabled = true }) {
  const settingsDirPath = explicitSettingsFile ? dirname(resolve(explicitSettingsFile)) : settingsDir(env)
  const settingsFile = explicitSettingsFile || join(settingsDirPath, 'no996-workbench-knowledge.json')
  const registryFile = join(settingsDirPath, 'libraries.json')
  let library = null
  let activeRoot = null
  let activeSource = null
  let activeError = null
  let bindingToken = 0
  let disposed = false
  let lastRebind = null
  let registry = null
  let registryLoaded = false
  const instances = new Map()
  const jobs = new Map()
  const indexingIds = new Set()

  function rootLocked() {
    return Boolean((typeof config?.dataRoot === 'string' && config.dataRoot.trim()) || envValue(env, DATA_ROOT_ENV))
  }

  function knownLockInstanceIds() {
    const ids = new Set()
    for (const entry of instances.values()) {
      if (entry?.lib?.instanceId) ids.add(entry.lib.instanceId)
    }
    return ids
  }

  function computeSource(root) {
    if (typeof config?.dataRoot === 'string' && config.dataRoot.trim()) {
      const cfg = validateRoot(config.dataRoot, env)
      if (cfg.ok && samePath(cfg.root, root)) return 'config'
    }
    const envRaw = envValue(env, DATA_ROOT_ENV)
    if (envRaw) {
      const ev = validateRoot(envRaw, env)
      if (ev.ok && samePath(ev.root, root)) return `env:${DATA_ROOT_ENV}`
    }
    return 'settings'
  }

  function rootSourceFor(recordRoot, resolution, persisted) {
    if (typeof config?.dataRoot === 'string' && config.dataRoot.trim()) {
      const cfg = validateRoot(config.dataRoot, env)
      if (cfg.ok && samePath(cfg.root, recordRoot)) return 'config'
    }
    const envRaw = envValue(env, DATA_ROOT_ENV)
    if (envRaw) {
      const ev = validateRoot(envRaw, env)
      if (ev.ok && samePath(ev.root, recordRoot)) return `env:${DATA_ROOT_ENV}`
    }
    if (typeof persisted?.dataRoot === 'string' && persisted.dataRoot.trim()) {
      const pv = validateRoot(persisted.dataRoot, env)
      if (pv.ok && samePath(pv.root, recordRoot)) return 'settings'
    }
    if (resolution?.ok && resolution.root && samePath(resolution.root, recordRoot)) return resolution.source
    return 'settings'
  }

  function normalizeRegistry(parsed) {
    const out = { version: 1, activeId: null, libraries: [], sessions: {} }
    if (!isPlainObject(parsed)) return out
    if (Array.isArray(parsed.libraries)) {
      for (const raw of parsed.libraries) {
        if (!isPlainObject(raw) || typeof raw.root !== 'string' || !raw.root.trim() || !isAbsolute(raw.root)) continue
        const root = resolve(raw.root)
        const id = libraryIdFor(root)
        if (out.libraries.some((entry) => entry.id === id)) continue
        out.libraries.push({
          id,
          name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 120) : (basename(root) || '知识库'),
          root,
          mode: raw.mode === 'readonly' ? 'readonly' : 'readwrite',
          structure: raw.structure === 'custom' ? 'custom' : 'standard',
          createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : nowIso(),
        })
      }
    }
    if (typeof parsed.activeId === 'string' && out.libraries.some((entry) => entry.id === parsed.activeId)) {
      out.activeId = parsed.activeId
    }
    if (isPlainObject(parsed.sessions)) {
      for (const [sessionId, value] of Object.entries(parsed.sessions)) {
        if (!isPlainObject(value) || RESERVED_OBJECT_KEYS.has(sessionId)) continue
        out.sessions[sessionId] = {
          libraryId: typeof value.libraryId === 'string' && value.libraryId.trim() ? value.libraryId.trim() : null,
          enabled: value.enabled !== false,
        }
      }
    }
    return out
  }

  async function ensureRegistryLoaded() {
    if (registryLoaded && registry) return registry
    let parsed = null
    try { parsed = JSON.parse(await readFile(registryFile, 'utf8')) } catch { parsed = null }
    registry = normalizeRegistry(parsed)
    registryLoaded = true
    return registry
  }

  async function persistRegistry() {
    if (!registry) return false
    try {
      await mkdir(dirname(registryFile), { recursive: true })
      const persisted = { ...registry, libraries: registry.libraries.filter((entry) => !entry.suggested) }
      await atomicWrite(registryFile, `${JSON.stringify(persisted, null, 2)}\n`)
      return true
    } catch {
      return false
    }
  }

  function makeRecordFor(root, name) {
    return {
      id: libraryIdFor(root),
      name: name || basename(root) || '知识库',
      root: resolve(root),
      mode: 'readwrite',
      structure: 'standard',
      createdAt: nowIso(),
    }
  }

  function ensureRecordForRoot(root, extra = {}) {
    const id = libraryIdFor(root)
    let record = registry.libraries.find((entry) => entry.id === id)
    if (!record) {
      record = makeRecordFor(root, extra.name)
      if (extra.mode) record.mode = extra.mode
      if (extra.structure) record.structure = extra.structure
      registry.libraries.push(record)
    }
    return record
  }

  function disposeEntry(entry) {
    if (!entry) return
    try { entry.lib?.dispose() } catch { /* ignore */ }
    if (instances.get(entry.record.id) === entry) instances.delete(entry.record.id)
  }

  async function ensureInstance(record) {
    const existing = instances.get(record.id)
    const desiredExternal = record.mode === 'readonly'
    if (existing && existing.lib && !existing.lib.disposed && samePath(existing.record.root, record.root) && existing.external === desiredExternal) {
      existing.record = { ...record }
      existing.lib.name = record.name
      await existing.ready
      return existing
    }
    if (existing) disposeEntry(existing)
    const external = desiredExternal
    const stateDir = external ? join(settingsDirPath, 'library-state', record.id) : undefined
    const lib = new KnowledgeLibrary(record.root, env, {
      name: record.name,
      stateDir,
      readonly: external,
      onDocsChanged: (event) => bridge._emitFromLibrary(lib, event),
    })
    const entry = { record: { ...record }, lib, mode: record.mode, external, root: record.root, watching: false, ready: null }
    instances.set(record.id, entry)
    entry.ready = (async () => {
      try { await lib.load() } catch { /* load tolerates missing state */ }
      if (disposed || lib.disposed) return
      if (lib.state.initialized) {
        try { await lib.reconcile('startup') } catch { /* reconcile keeps old state */ }
      }
      if (disposed || lib.disposed) return
      if (watchEnabled && !entry.watching) {
        entry.watching = true
        try { lib.startWatching() } catch { /* polling fallback */ }
      }
    })()
    await entry.ready
    return entry
  }

  async function loadAllInstances() {
    await ensureRegistryLoaded()
    for (const record of [...registry.libraries]) {
      try { await ensureInstance(record) } catch { /* keep listing */ }
    }
  }

  function recordStatus(record) {
    const entry = instances.get(record.id)
    const lib = entry?.lib || (library && samePath(library.root, record.root) ? library : null)
    const meta = lib ? lib.meta() : null
    return {
      initialized: Boolean(lib?.state?.initialized),
      docsCount: lib ? Object.keys(lib.state.docs || {}).length : 0,
      readOnly: Boolean(meta?.readOnly),
      missingRoot: lib ? Boolean(lib.missingRoot) : true,
      lastScanError: lib?.lastScanError || null,
      indexing: indexingIds.has(record.id),
    }
  }

  function recordPublic(record) {
    return {
      id: record.id,
      name: record.name,
      root: record.root,
      mode: record.mode,
      structure: record.structure,
      active: registry?.activeId === record.id,
      status: recordStatus(record),
    }
  }

  // A launcher-suggested default root (resolution.source === 'workbench') is
  // only a proposal; it must not appear as a usable library until the user
  // actually initializes or connects it.
  function isVisibleRecord(record) {
    if (!record) return false
    if (!record.suggested) return true
    return Boolean(instances.get(record.id)?.lib?.state?.initialized)
  }

  function visibleRecords() {
    if (!registry || !Array.isArray(registry.libraries)) return []
    return registry.libraries.filter(isVisibleRecord)
  }

  async function listLibrariesInternal() {
    await loadAllInstances()
    return visibleRecords().map(recordPublic)
  }

  function defaultSelection() {
    const activeId = registry?.activeId || null
    if (!activeId) return { libraryId: null, enabled: false }
    const record = visibleRecords().find((entry) => entry.id === activeId)
    if (!record) return { libraryId: activeId, enabled: false }
    const entry = instances.get(activeId)
    const lib = entry?.lib || (library && samePath(library.root, record.root) ? library : null)
    return { libraryId: activeId, enabled: Boolean(lib?.state?.initialized) }
  }

  function getSelectionSync(sessionId) {
    const stored = registry?.sessions && own(registry.sessions, sessionId) ? registry.sessions[sessionId] : null
    if (stored) {
      let libraryId = stored.libraryId ?? null
      if (libraryId && !visibleRecords().some((entry) => entry.id === libraryId)) libraryId = null
      let enabled = stored.enabled !== false
      if (!libraryId && enabled) {
        const fallback = defaultSelection()
        libraryId = fallback.libraryId
        if (!libraryId) enabled = false
      }
      return { libraryId, enabled }
    }
    return defaultSelection()
  }

  async function selectionView(sessionId) {
    await loadAllInstances()
    const selection = getSelectionSync(sessionId)
    const records = visibleRecords()
    const record = selection.libraryId ? records.find((entry) => entry.id === selection.libraryId) : null
    const libraries = records.map(recordPublic)
    let libraryView = null
    if (record) {
      const pub = recordPublic(record)
      libraryView = { id: pub.id, name: pub.name, root: pub.root, mode: pub.mode, structure: pub.structure, status: pub.status }
    }
    return { sessionId, enabled: selection.enabled, libraryId: selection.libraryId, library: libraryView, libraries }
  }

  async function resolveSessionLibrary(sessionId) {
    await ensureRegistryLoaded()
    const selection = getSelectionSync(sessionId)
    let record = selection.libraryId ? visibleRecords().find((entry) => entry.id === selection.libraryId) : null
    if (!record && registry.activeId) record = visibleRecords().find((entry) => entry.id === registry.activeId) || null
    let lib = null
    if (record) {
      try { lib = (await ensureInstance(record)).lib } catch { lib = null }
    }
    if (!lib) lib = library
    return { selection, record, lib }
  }

  const bridge = createKnowledgeBridge(() => library, {
    isDisposed: () => disposed,
    rootReason: () => activeError || 'DATA_ROOT_UNCONFIGURED',
    resolveSession: async (sessionId, libraryIdOverride) => {
      if (disposed) return { reason: 'LIBRARY_DISPOSED' }
      await ensureRegistryLoaded()
      const selection = getSelectionSync(sessionId)
      if (!selection.enabled) return { disabled: true, reason: 'SESSION_DISABLED' }
      const targetId = libraryIdOverride || selection.libraryId || registry.activeId || null
      const record = targetId ? visibleRecords().find((entry) => entry.id === targetId) : null
      if (!record) return { reason: libraryIdOverride ? 'LIBRARY_UNAVAILABLE' : (activeError || 'LIBRARY_UNAVAILABLE') }
      try {
        const entry = await ensureInstance(record)
        return { lib: entry.lib, libraryName: entry.record.name || entry.lib.name }
      } catch {
        return { reason: 'LIBRARY_UNAVAILABLE' }
      }
    },
    resolveLibraryById: async (libraryId) => {
      if (disposed) return null
      await ensureRegistryLoaded()
      const record = visibleRecords().find((entry) => entry.id === libraryId)
      if (!record) return null
      try { return (await ensureInstance(record)).lib } catch { return null }
    },
    getSessionSelection: async (sessionId) => {
      if (disposed) return { enabled: false, libraryId: null, libraryName: null, reason: 'LIBRARY_DISPOSED' }
      await ensureRegistryLoaded()
      const selection = getSelectionSync(sessionId)
      const record = selection.libraryId ? visibleRecords().find((entry) => entry.id === selection.libraryId) : null
      if (selection.enabled && record) {
        try {
          const entry = await ensureInstance(record)
          return { ...selection, lib: entry.lib, libraryName: entry.record.name || entry.lib.name }
        } catch { /* fall through */ }
      }
      return { ...selection, libraryName: record?.name ?? null }
    },
  })

  async function rebindInternal() {
    const my = ++bindingToken
    let persisted = {}
    if (!rootLocked()) {
      persisted = await readSettings(settingsFile)
      if (my !== bindingToken) return
    }
    await ensureRegistryLoaded()
    if (my !== bindingToken) return
    const resolution = resolveConfiguredRoot(config, env, persisted)
    let activeRecord = null
    let source = resolution.ok ? resolution.source : null
    let errorCode = resolution.ok ? null : resolution.code
    let persistNeeded = false
    if (rootLocked()) {
      if (resolution.ok) {
        const id = libraryIdFor(resolution.root)
        activeRecord = registry.libraries.find((entry) => entry.id === id) || null
        if (!activeRecord) {
          activeRecord = makeRecordFor(resolution.root)
          registry.libraries.push(activeRecord)
          persistNeeded = true
        }
        if (registry.activeId !== id) {
          registry.activeId = id
          persistNeeded = true
        }
        source = resolution.source
      } else {
        activeRecord = null
        errorCode = resolution.code
      }
    } else {
      const existingActive = registry.activeId ? registry.libraries.find((entry) => entry.id === registry.activeId) : null
      if (existingActive) {
        activeRecord = existingActive
        source = rootSourceFor(activeRecord.root, resolution, persisted)
      } else if (resolution.ok) {
        const id = libraryIdFor(resolution.root)
        activeRecord = registry.libraries.find((entry) => entry.id === id) || null
        if (!activeRecord) {
          activeRecord = makeRecordFor(resolution.root)
          if (resolution.source === 'workbench') activeRecord.suggested = true
          registry.libraries.push(activeRecord)
        }
        registry.activeId = id
        if (resolution.source !== 'workbench') persistNeeded = true
        source = resolution.source
      }
    }
    if (persistNeeded) await persistRegistry().catch(() => {})
    if (my !== bindingToken) return
    if (!activeRecord) {
      activeRoot = null
      activeSource = null
      activeError = errorCode || 'DATA_ROOT_UNCONFIGURED'
      library = null
      if (disposed) return
      bridge._notifyControllerEvent({ type: 'library-rebound', libraryId: null, revision: 0, reason: activeError, at: nowIso() })
      return
    }
    let entry = null
    try { entry = await ensureInstance(activeRecord) } catch { entry = null }
    if (my !== bindingToken || disposed) return
    if (!entry) {
      activeRoot = activeRecord.root
      activeSource = source || 'settings'
      activeError = 'LIBRARY_UNAVAILABLE'
      library = null
      return
    }
    activeRoot = activeRecord.root
    activeSource = source || 'settings'
    activeError = null
    library = entry.lib
    bridge._notifyControllerEvent({
      type: 'library-rebound',
      libraryId: library.state.libraryId || activeRecord.id,
      revision: Number.isInteger(library.state.revision) ? library.state.revision : 0,
      reason: 'bound',
      at: nowIso(),
    })
  }

  function rebind() {
    const run = rebindInternal()
    lastRebind = run
    run.catch(() => {}).finally(() => { if (lastRebind === run) lastRebind = null })
    return run
  }

  function publicMeta() {
    const settingsEditable = !rootLocked()
    const base = {
      plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name: PLUGIN_ID },
      configured: false,
      root: null,
      rootSource: activeSource || null,
      rootError: activeError || 'DATA_ROOT_UNCONFIGURED',
      settingsEditable,
      initialized: false,
      libraryId: null,
      name: null,
      structure: null,
      mode: 'readwrite',
      revision: 0,
      docsCount: 0,
      skillsCount: 0,
      projectsCount: 0,
      lastScanAt: null,
      lastScanError: null,
      lastChangeAt: null,
      watcher: 'off',
      missingRoot: false,
      readOnly: false,
      lockConflict: null,
      permissionSummary: '尚未配置知识库目录',
      hasLibraryState: false,
      template: TOP_DIRS,
      projectSubdirs: PROJECT_SUBDIRS,
    }
    if (!activeRoot) return base
    if (!library) return { ...base, root: activeRoot }
    return { ...library.meta(), rootSource: activeSource, rootError: null, settingsEditable }
  }

  function unconfiguredChanges(since, all) {
    const reset = all ? false : (typeof since !== 'number' || !Number.isFinite(since) || since < 0 || since > 0)
    return { revision: 0, libraryId: null, reset, changes: [], lastScanAt: null, initialized: false, missingRoot: false, watcher: 'off', lastChangeAt: null }
  }

  function trimJobs() {
    while (jobs.size > MAX_BOOTSTRAP_JOBS) {
      let victim = null
      for (const [key, job] of jobs) {
        if (job.state !== 'running') { victim = key; break }
      }
      if (!victim) victim = jobs.keys().next().value
      if (victim === undefined) break
      jobs.delete(victim)
    }
  }

  function publicJob(job) {
    return {
      id: job.id,
      state: job.state,
      stage: job.stage,
      label: job.label,
      processed: job.processed,
      total: job.total,
      logs: job.logs.map((entry) => ({ ...entry })),
      error: job.error ? { ...job.error } : null,
      result: job.result,
    }
  }

  function jobLog(job, stage, message, level = 'info') {
    job.logs.push({ at: nowIso(), stage, message, level })
    if (job.logs.length > 400) job.logs.splice(0, job.logs.length - 400)
  }

  function jobStage(job, stage, label) {
    job.stage = stage
    job.label = label
  }

  async function countIndexableFiles(lib) {
    const collected = { dirs: [], files: [] }
    try { await lib.walk(lib.root, '', collected) } catch { return 0 }
    return collected.files.filter((file) => isTextPath(file.rel)).length
  }

  function isRetryableError(error) {
    if (error instanceof KnowledgeError) return false
    const code = error?.code
    if (['EACCES', 'EPERM', 'ENOENT', 'ENOTDIR', 'EISDIR', 'EEXIST', 'EROFS'].includes(code)) return false
    return true
  }

  function startBootstrapJob(body) {
    const validation = validateRoot(body.dataRoot, env)
    if (!validation.ok) throw new KnowledgeError(400, validation.code, rootMessage(validation.code))
    const root = validation.root
    if (rootLocked() && (!activeRoot || !samePath(root, activeRoot))) {
      throw new KnowledgeError(403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能更改')
    }
    const mode = body.mode === undefined || body.mode === null || body.mode === '' ? 'standard' : body.mode
    if (mode !== 'standard' && mode !== 'index') throw new KnowledgeError(400, 'INVALID_MODE', 'mode 只能是 standard 或 index')
    if (body.readOnly !== undefined && typeof body.readOnly !== 'boolean') throw new KnowledgeError(400, 'INVALID_INPUT', 'readOnly 必须是布尔值')
    const subdirs = normalizeSubdirRequests(body.subdirs)
    const includeTemplates = body.includeTemplates === true || body.fullSubdirs === true
    const job = {
      id: `job_${randomUUID()}`,
      state: 'running',
      stage: 'permission',
      label: '检查目录权限',
      processed: 0,
      total: 0,
      logs: [],
      error: null,
      result: null,
      _root: root,
      _mode: mode,
      _subdirs: subdirs,
      _includeTemplates: includeTemplates,
      _readOnly: body.readOnly === true,
      _createdAt: Date.now(),
    }
    jobs.set(job.id, job)
    trimJobs()
    void runBootstrapJob(job)
    return job.id
  }

  async function runBootstrapJob(job) {
    const root = job._root
    const libraryId = libraryIdFor(root)
    let createdEntry = null
    let replacedEntry = null
    let existingEntry = null
    let lib = null
    const rollback = async () => {
      if (createdEntry) {
        try { createdEntry.lib.dispose() } catch { /* ignore */ }
        if (instances.get(libraryId) === createdEntry) instances.delete(libraryId)
      }
      if (replacedEntry) {
        try {
          const restored = await ensureInstance(replacedEntry.record)
          if (registry && registry.activeId === replacedEntry.record.id) {
            library = restored.lib
            activeRoot = replacedEntry.record.root
            activeError = null
          }
        } catch { /* old library remains on disk */ }
      } else if (existingEntry && !existingEntry.lib.disposed && instances.get(libraryId) === existingEntry) {
        // Reused the existing instance; keep it active and usable.
        if (registry && registry.activeId === libraryId) {
          library = existingEntry.lib
          activeRoot = existingEntry.record.root
          activeError = null
        }
      }
    }
    try {
      jobStage(job, 'permission', '检查目录权限')
      jobLog(job, 'permission', '正在检查目标目录权限')
      const rootStat = await stat(root).catch(() => null)
      if (rootStat && !rootStat.isDirectory()) throw new KnowledgeError(409, 'BOOTSTRAP_CONFLICT', '目标路径已存在但不是文件夹')
      const rootExists = Boolean(rootStat)
      if (job._readOnly && !rootExists) throw new KnowledgeError(409, 'ROOT_MISSING', '只读模式需要已存在的知识库目录')
      const writable = probeWritableDir(root)
      const effectiveReadOnly = job._readOnly === true || !writable
      if (!writable && !job._readOnly) jobLog(job, 'permission', '目录不可写，将以只读模式建立外部索引', 'warn')
      else if (job._readOnly) jobLog(job, 'permission', '按请求使用只读模式', 'info')
      else jobLog(job, 'permission', '目录可读写')

      jobStage(job, 'config', '准备知识库配置')
      jobLog(job, 'config', '正在准备知识库状态与配置')
      if (!rootExists) {
        try {
          await mkdir(root, { recursive: true })
        } catch {
          throw new KnowledgeError(403, 'PERMISSION_DENIED', '无法创建知识库目录')
        }
      }
      await ensureRegistryLoaded()
      const existingRecord = registry.libraries.find((entry) => entry.id === libraryId) || null
      const recordName = existingRecord?.name || basename(root) || '知识库'
      const desiredMode = effectiveReadOnly ? 'readonly' : 'readwrite'
      existingEntry = instances.get(libraryId) || null
      if (existingEntry && !existingEntry.lib.disposed && samePath(existingEntry.record.root, root) && existingEntry.external === effectiveReadOnly) {
        lib = existingEntry.lib
      } else {
        if (existingEntry) {
          replacedEntry = existingEntry
          try { existingEntry.lib.dispose() } catch { /* ignore */ }
          instances.delete(libraryId)
        }
        const stateDir = effectiveReadOnly ? join(settingsDirPath, 'library-state', libraryId) : undefined
        const createdLib = new KnowledgeLibrary(root, env, {
          name: recordName,
          stateDir,
          readonly: effectiveReadOnly,
          onDocsChanged: (event) => bridge._emitFromLibrary(createdLib, event),
        })
        lib = createdLib
        createdEntry = {
          record: existingRecord ? { ...existingRecord } : makeRecordFor(root, recordName),
          lib: createdLib,
          mode: desiredMode,
          external: effectiveReadOnly,
          root,
          watching: false,
          ready: Promise.resolve(),
        }
        instances.set(libraryId, createdEntry)
      }
      indexingIds.add(libraryId)
      let initTry = 0
      for (;;) {
        initTry += 1
        try {
          await lib.load()
          if (effectiveReadOnly || job._mode === 'index') await lib.initIndexOnly()
          else await lib.initLibrary({ includeTemplates: job._includeTemplates, fullSubdirs: job._includeTemplates, subdirs: job._subdirs })
          break
        } catch (error) {
          if (initTry < 2 && isRetryableError(error)) {
            jobLog(job, 'config', `初始化遇到临时错误，正在重试（${initTry}/2）`, 'warn')
            await sleep(120)
            continue
          }
          throw error
        }
      }
      if (effectiveReadOnly && job._mode === 'standard') {
        jobLog(job, 'config', '只读模式不创建 11 个目录，已按保留结构方式建立索引', 'warn')
      }
      jobLog(job, 'config', `知识库配置已准备（${effectiveReadOnly ? '只读外部状态' : job._mode === 'index' ? '保留目录结构' : '标准 11 目录'}）`)

      jobStage(job, 'index', '正在建立索引')
      jobLog(job, 'index', '开始扫描并索引文档')
      job.processed = 0
      job.total = await countIndexableFiles(lib)
      let reconcileTry = 0
      for (;;) {
        reconcileTry += 1
        try {
          await lib.reconcile('bootstrap-run', (processed, total) => {
            job.processed = processed
            if (Number.isFinite(total)) job.total = total
          })
          break
        } catch (error) {
          if (reconcileTry < 2 && isRetryableError(error)) {
            jobLog(job, 'index', `索引遇到临时错误，正在重试（${reconcileTry}/2）`, 'warn')
            await sleep(120)
            continue
          }
          throw error
        }
      }
      if (job.processed === 0 && job.total === 0) jobLog(job, 'index', '目录中没有可索引的文本文件')
      else jobLog(job, 'index', `已处理 ${job.processed}/${job.total} 个文本文件`)

      jobStage(job, 'verify', '校验索引结果')
      jobLog(job, 'verify', '正在校验索引结果')
      await lib.load()
      if (!lib.state.initialized) throw new KnowledgeError(500, 'VERIFY_FAILED', '知识库初始化校验失败')
      if (!existsSync(lib.stateFile)) throw new KnowledgeError(500, 'VERIFY_FAILED', '知识库状态文件缺失')
      const docsCount = Object.keys(lib.state.docs || {}).length
      jobLog(job, 'verify', `已索引 ${docsCount} 个文件，修订 ${lib.state.revision || 0}`)
      if (disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库服务已停用')

      const record = existingRecord || makeRecordFor(root, recordName)
      record.root = root
      record.name = record.name || recordName
      record.mode = desiredMode
      record.structure = lib.state.structure === 'custom' ? 'custom' : 'standard'
      if (record.suggested) delete record.suggested
      if (!existingRecord) registry.libraries.push(record)
      registry.activeId = record.id
      if (!rootLocked()) {
        try {
          await mkdir(dirname(settingsFile), { recursive: true })
          await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: root }, null, 2)}\n`)
        } catch {
          throw new KnowledgeError(500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED'))
        }
      }
      await persistRegistry()
      let entry = instances.get(record.id)
      if (!entry) {
        entry = { record: { ...record }, lib, mode: desiredMode, external: effectiveReadOnly, root, watching: false, ready: Promise.resolve() }
        instances.set(record.id, entry)
      } else {
        entry.record = { ...record }
        entry.mode = desiredMode
        entry.external = effectiveReadOnly
        entry.root = root
      }
      lib.name = record.name
      library = lib
      activeRoot = root
      activeSource = computeSource(root)
      activeError = null
      if (watchEnabled && !entry.watching) {
        entry.watching = true
        try { lib.startWatching() } catch { /* polling fallback */ }
      }
      bridge._notifyControllerEvent({
        type: 'library-rebound',
        libraryId: lib.state.libraryId || record.id,
        revision: Number.isInteger(lib.state.revision) ? lib.state.revision : 0,
        reason: 'bootstrap',
        at: nowIso(),
      })
      job.processed = job.total
      job.state = 'done'
      job.stage = 'done'
      job.label = '完成'
      job.result = publicMeta()
    } catch (error) {
      try { await rollback() } catch { /* ignore */ }
      job.state = 'error'
      job.stage = 'error'
      job.label = '失败'
      let code = 'BOOTSTRAP_FAILED'
      let message = '知识库初始化失败，请稍后重试'
      let action = 'retry'
      if (error instanceof KnowledgeError) {
        code = error.code
        message = error.message
        action = error.status === 403 ? 'chooseDirectory' : 'none'
      } else if (error?.code === 'EACCES' || error?.code === 'EPERM') {
        code = 'PERMISSION_DENIED'
        message = '没有权限访问目标目录'
        action = 'chooseDirectory'
      } else if (error?.code === 'ENOSPC') {
        code = 'NO_SPACE'
        message = '磁盘空间不足'
        action = 'retry'
      }
      job.error = { code, message, action }
      jobLog(job, 'error', `${code}: ${message}`, 'error')
    } finally {
      indexingIds.delete(libraryId)
    }
  }

  async function handler(request, response, peer) {
    try {
      let admission
      if (peer) admission = { peer }
      else {
        try { admission = await admit(request) } catch { admission = { rejection: 401 } }
      }
      if (!admission || 'rejection' in admission) {
        const status = typeof admission?.rejection === 'number' ? admission.rejection : 401
        sendError(response, status, status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN', '未授权的请求')
        return
      }
      const admitted = admission.peer
      if (!admitted || admitted.principal?.kind !== 'owner' || admitted.signal?.aborted) {
        sendError(response, 403, 'FORBIDDEN', '仅已认证的 owner 可以访问知识库')
        return
      }
      if (lastRebind) await lastRebind.catch(() => {})
      const url = new URL(request.url ?? '/', 'http://dsh.invalid')
      const pathname = url.pathname
      let sub = pathname.startsWith(`${API_PREFIX}/`) ? pathname.slice(API_PREFIX.length + 1) : pathname === API_PREFIX ? '' : null
      if (sub === null) { sendError(response, 404, 'NOT_FOUND', '接口不存在'); return }
      const method = String(request.method ?? 'GET').toUpperCase()
      let body = {}
      if (method !== 'GET' && method !== 'HEAD') {
        let raw
        try {
          raw = await readBody(request)
        } catch (error) {
          if (error?.code === 'BODY_TOO_LARGE') { sendError(response, 413, 'BODY_TOO_LARGE', '请求体超过上限'); return }
          sendError(response, 400, 'INVALID_INPUT', '无法读取请求体'); return
        }
        if (raw.length > 0) {
          try {
            const parsed = JSON.parse(raw.toString('utf8'))
            if (!isPlainObject(parsed)) throw new Error('not object')
            body = parsed
          } catch {
            sendError(response, 400, 'INVALID_INPUT', '请求体必须是合法 JSON 对象'); return
          }
        }
      }
      if (sub === '' || sub === '/') sub = 'meta'

      if (sub === 'meta' && method === 'GET') { sendJson(response, 200, publicMeta()); return }

      if (sub === 'config' && method === 'POST') {
        if (rootLocked()) { sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能在面板中更改'); return }
        const validation = validateRoot(body.dataRoot, env)
        if (!validation.ok) { sendError(response, 400, validation.code, rootMessage(validation.code)); return }
        await ensureRegistryLoaded()
        const record = ensureRecordForRoot(validation.root, { mode: 'readwrite' })
        registry.activeId = record.id
        try {
          await mkdir(settingsDir(env), { recursive: true })
          await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: validation.root }, null, 2)}\n`)
        } catch {
          sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
        }
        await persistRegistry().catch(() => {})
        await rebind()
        sendJson(response, 200, publicMeta()); return
      }

      if (sub === 'bootstrap/inspect' && method === 'POST') {
        let candidate
        if (body.dataRoot !== undefined && body.dataRoot !== null && body.dataRoot !== '') candidate = validateRoot(body.dataRoot, env)
        else if (activeRoot) candidate = validateRoot(activeRoot, env)
        else candidate = { ok: false, code: activeError || 'DATA_ROOT_UNCONFIGURED' }
        if (!candidate.ok) { sendError(response, 400, candidate.code || 'DATA_ROOT_UNCONFIGURED', rootMessage(candidate.code)); return }
        const analysis = await inspectDirectory(candidate.root, env, { knownLockInstanceIds: knownLockInstanceIds() })
        sendJson(response, 200, analysis); return
      }

      if (sub === 'bootstrap/preview' && method === 'POST') {
        let candidate
        if (body.dataRoot !== undefined && body.dataRoot !== null && body.dataRoot !== '') candidate = validateRoot(body.dataRoot, env)
        else if (activeRoot) candidate = validateRoot(activeRoot, env)
        else candidate = { ok: false, code: activeError || 'DATA_ROOT_UNCONFIGURED' }
        if (!candidate.ok) { sendError(response, 400, candidate.code || 'DATA_ROOT_UNCONFIGURED', rootMessage(candidate.code)); return }
        const root = candidate.root
        const analysis = await inspectDirectory(root, env, { knownLockInstanceIds: knownLockInstanceIds() })
        let rootExists = false
        let rootIsDir = false
        let rootConflict = false
        try {
          const st = await stat(root)
          rootExists = true
          if (st.isDirectory()) rootIsDir = true
          else rootConflict = true
        } catch { /* root missing */ }
        const dirs = []
        for (const dir of TOP_DIRS) {
          let status = 'missing'
          if (rootExists) {
            if (!rootIsDir) status = 'conflict'
            else {
              try {
                const st = await lstat(join(root, dir.name))
                if (st.isSymbolicLink() || !st.isDirectory()) status = 'conflict'
                else status = 'existing'
              } catch { status = 'missing' }
            }
          }
          dirs.push({ name: dir.name, desc: dir.desc, status, children: [...dir.children] })
        }
        sendJson(response, 200, { ...analysis, root, rootExists, rootIsDir, rootConflict, dirs, template: TOP_DIRS }); return
      }

      if (sub === 'bootstrap/run' && method === 'POST') {
        const jobId = startBootstrapJob(body)
        sendJson(response, 200, { jobId }); return
      }

      if (sub === 'bootstrap/job' && method === 'GET') {
        const id = url.searchParams.get('id')
        const job = id ? jobs.get(id) : null
        if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', '初始化任务不存在或已过期'); return }
        sendJson(response, 200, publicJob(job)); return
      }

      if (sub === 'library/copy-import' && method === 'POST') {
        const result = await copyImportDirectory(body.source, body.target)
        sendJson(response, 200, result); return
      }

      if (sub === 'libraries' && method === 'GET') {
        await ensureRegistryLoaded()
        const libraries = await listLibrariesInternal()
        sendJson(response, 200, { activeId: registry.activeId || null, libraries }); return
      }

      if (sub === 'libraries/activate' && method === 'POST') {
        await ensureRegistryLoaded()
        const id = typeof body.id === 'string' ? body.id.trim() : ''
        if (!id) { sendError(response, 400, 'INVALID_INPUT', '缺少知识库 id'); return }
        const record = registry.libraries.find((entry) => entry.id === id)
        if (!record) { sendError(response, 404, 'LIBRARY_NOT_FOUND', '知识库不存在'); return }
        if (rootLocked() && (!activeRoot || !samePath(record.root, activeRoot))) {
          sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能切换知识库'); return
        }
        const entry = await ensureInstance(record)
        registry.activeId = id
        if (!rootLocked()) {
          try {
            await mkdir(dirname(settingsFile), { recursive: true })
            await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: record.root }, null, 2)}\n`)
          } catch {
            sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
          }
        }
        await persistRegistry()
        library = entry.lib
        activeRoot = record.root
        activeSource = computeSource(record.root)
        activeError = null
        bridge._notifyControllerEvent({
          type: 'library-rebound',
          libraryId: entry.lib.state.libraryId || record.id,
          revision: Number.isInteger(entry.lib.state.revision) ? entry.lib.state.revision : 0,
          reason: 'activate',
          at: nowIso(),
        })
        sendJson(response, 200, publicMeta()); return
      }

      if (sub === 'libraries/rename' && method === 'POST') {
        await ensureRegistryLoaded()
        const id = typeof body.id === 'string' ? body.id.trim() : ''
        const record = id ? registry.libraries.find((entry) => entry.id === id) : null
        if (!record) { sendError(response, 404, 'LIBRARY_NOT_FOUND', '知识库不存在'); return }
        const newName = typeof body.name === 'string' ? body.name.trim() : ''
        if (!newName || newName.length > 120 || /[\x00-\x1f\x7f]/.test(newName)) {
          sendError(response, 400, 'INVALID_NAME', '知识库名称无效'); return
        }
        record.name = newName
        const entry = instances.get(id)
        if (entry?.lib) entry.lib.name = newName
        await persistRegistry()
        sendJson(response, 200, { ok: true }); return
      }

      if (sub === 'libraries/remove' && method === 'POST') {
        await ensureRegistryLoaded()
        const id = typeof body.id === 'string' ? body.id.trim() : ''
        const index = id ? registry.libraries.findIndex((entry) => entry.id === id) : -1
        if (index < 0) { sendError(response, 404, 'LIBRARY_NOT_FOUND', '知识库不存在'); return }
        const record = registry.libraries[index]
        if (rootLocked() && activeRoot && samePath(record.root, activeRoot)) {
          sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能移除'); return
        }
        registry.libraries.splice(index, 1)
        for (const [sessionId, selection] of Object.entries(registry.sessions)) {
          if (selection && selection.libraryId === id) delete registry.sessions[sessionId]
        }
        const wasActive = registry.activeId === id
        const entry = instances.get(id)
        if (entry) {
          try { entry.lib.dispose() } catch { /* ignore */ }
          instances.delete(id)
        }
        if (wasActive) {
          let next = registry.libraries.find((candidate) => instances.get(candidate.id)?.lib?.state?.initialized) || registry.libraries[0] || null
          if (next) {
            let nextEntry = null
            try { nextEntry = await ensureInstance(next) } catch { nextEntry = null }
            if (nextEntry) {
              registry.activeId = next.id
              library = nextEntry.lib
              activeRoot = next.root
              activeSource = computeSource(next.root)
              activeError = null
              if (!rootLocked()) {
                try {
                  await mkdir(dirname(settingsFile), { recursive: true })
                  await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: next.root }, null, 2)}\n`)
                } catch { /* keep registry */ }
              }
              bridge._notifyControllerEvent({
                type: 'library-rebound',
                libraryId: nextEntry.lib.state.libraryId || next.id,
                revision: Number.isInteger(nextEntry.lib.state.revision) ? nextEntry.lib.state.revision : 0,
                reason: 'remove',
                at: nowIso(),
              })
            }
          } else {
            registry.activeId = null
            library = null
            activeRoot = null
            activeSource = null
            activeError = 'DATA_ROOT_UNCONFIGURED'
            bridge._notifyControllerEvent({ type: 'library-rebound', libraryId: null, revision: 0, reason: 'remove', at: nowIso() })
          }
        }
        await persistRegistry()
        sendJson(response, 200, { ok: true }); return
      }

      if (sub === 'session/selection/get' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        sendJson(response, 200, await selectionView(sessionId)); return
      }

      if (sub === 'session/selection/set' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        await loadAllInstances()
        const current = getSelectionSync(sessionId)
        let enabled = current.enabled
        if (own(body, 'enabled') && body.enabled !== undefined) {
          if (typeof body.enabled !== 'boolean') { sendError(response, 400, 'INVALID_INPUT', 'enabled 必须是布尔值'); return }
          enabled = body.enabled
        }
        let libraryId = current.libraryId
        if (own(body, 'libraryId') && body.libraryId !== undefined) {
          if (body.libraryId === null) libraryId = null
          else if (typeof body.libraryId !== 'string' || !body.libraryId.trim()) {
            sendError(response, 400, 'INVALID_INPUT', 'libraryId 无效'); return
          } else {
            const id = body.libraryId.trim()
            const record = registry.libraries.find((entry) => entry.id === id)
            if (!record) { sendError(response, 404, 'LIBRARY_NOT_FOUND', '知识库不存在'); return }
            const entry = await ensureInstance(record)
            if (!entry.lib.state.initialized) {
              sendError(response, 409, 'LIBRARY_NOT_INITIALIZED', '知识库尚未初始化'); return
            }
            libraryId = id
          }
        }
        registry.sessions[sessionId] = { libraryId: libraryId ?? null, enabled }
        if (!(await persistRegistry())) {
          sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
        }
        sendJson(response, 200, await selectionView(sessionId)); return
      }

      if (sub === 'session/sources' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        const turn = isPlainObject(body.turn) && own(body.turn, 'turn') ? body.turn.turn : body.turn
        if (!(typeof turn === 'number' && Number.isFinite(turn)) && !(typeof turn === 'string' && turn.trim())) {
          sendError(response, 400, 'INVALID_TURN', 'turn 无效'); return
        }
        sendJson(response, 200, bridge.getTurnSources(sessionId, turn)); return
      }

      if (sub === 'session/binding/get' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        const { selection, record, lib } = await resolveSessionLibrary(sessionId)
        if (!lib) { sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED')); return }
        const result = await lib.getBinding(sessionId)
        sendJson(response, 200, {
          ...result,
          enabled: selection.enabled,
          libraryId: lib.state.libraryId || record?.id || null,
          libraryName: record?.name || lib.name || null,
        }); return
      }

      if (sub === 'session/binding/set' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        const { selection, record, lib } = await resolveSessionLibrary(sessionId)
        if (!lib) { sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED')); return }
        const result = await lib.setBinding(body)
        sendJson(response, 200, {
          ...result,
          enabled: selection.enabled,
          libraryId: lib.state.libraryId || record?.id || null,
          libraryName: record?.name || lib.name || null,
        }); return
      }

      if (sub === 'bootstrap/confirm' && method === 'POST') {
        normalizeSubdirRequests(body.subdirs)
        const locked = rootLocked()
        if (body.dataRoot !== undefined && body.dataRoot !== null && body.dataRoot !== '') {
          const validation = validateRoot(body.dataRoot, env)
          if (!validation.ok) { sendError(response, 400, validation.code, rootMessage(validation.code)); return }
          if (locked) {
            if (!activeRoot || !samePath(validation.root, activeRoot)) {
              sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能更改'); return
            }
          } else if (!activeRoot || !samePath(validation.root, activeRoot)) {
            await ensureRegistryLoaded()
            const record = ensureRecordForRoot(validation.root, { mode: 'readwrite' })
            registry.activeId = record.id
            try {
              await mkdir(settingsDir(env), { recursive: true })
              await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: validation.root }, null, 2)}\n`)
            } catch {
              sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
            }
            await persistRegistry().catch(() => {})
            await rebind()
          }
        }
        if (!library) { sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED')); return }
        const includeTemplates = body.includeTemplates === true || body.fullSubdirs === true
        const result = await library.initLibrary({ includeTemplates, fullSubdirs: body.fullSubdirs === true, subdirs: body.subdirs })
        await library.reconcile('bootstrap')
        if (watchEnabled) {
          const entry = [...instances.values()].find((item) => item.lib === library)
          if (entry) entry.watching = true
          library.startWatching()
        }
        await ensureRegistryLoaded()
        const activeRecord = registry.libraries.find((entry) => entry.id === registry.activeId)
        if (activeRecord) {
          activeRecord.mode = library.forcedReadOnly ? 'readonly' : 'readwrite'
          activeRecord.structure = library.state.structure === 'custom' ? 'custom' : 'standard'
          activeRecord.name = activeRecord.name || library.name
          if (!rootLocked() && activeSource === 'workbench') {
            try {
              await mkdir(dirname(settingsFile), { recursive: true })
              await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: activeRecord.root }, null, 2)}\n`)
              activeSource = 'settings'
            } catch { /* keep suggestion */ }
          }
          await persistRegistry().catch(() => {})
        }
        sendJson(response, 200, { ...result, ...publicMeta(), revision: library.state.revision }); return
      }

      if (sub === 'changes' && method === 'GET') {
        const rawSince = url.searchParams.get('since')
        const since = rawSince === null || rawSince === '' ? 0 : Number(rawSince)
        const rawWait = Number(url.searchParams.get('wait') || 0)
        const wait = Number.isFinite(rawWait) ? Math.min(Math.max(Math.floor(rawWait), 0), MAX_WAIT_MS) : 0
        const all = url.searchParams.get('all') === '1' || url.searchParams.get('history') === '1'
        if (!library) { sendJson(response, 200, unconfiguredChanges(since, all)); return }
        let snapshot = library.changesSnapshot(since, { all })
        if (!all && wait > 0 && snapshot.revision === since && !snapshot.reset) {
          const controller = new AbortController()
          const onClose = () => { if (!response.writableEnded) controller.abort() }
          response.on('close', onClose)
          request.on('aborted', onClose)
          await library.waitForRevisionChange(since, wait, (cb) => {
            if (controller.signal.aborted) { cb(); return () => {} }
            controller.signal.addEventListener('abort', cb, { once: true })
            return () => controller.signal.removeEventListener('abort', cb)
          })
          response.removeListener('close', onClose)
          request.removeListener('aborted', onClose)
          if (controller.signal.aborted || response.destroyed) return
          snapshot = library.changesSnapshot(since, { all })
        }
        sendJson(response, 200, snapshot); return
      }

      const activeLibrary = library
      if (!activeLibrary) {
        sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED'))
        return
      }

      switch (`${method} ${sub}`) {
        case 'GET tree': sendJson(response, 200, await activeLibrary.tree()); return
        case 'GET skills': sendJson(response, 200, { skills: await activeLibrary.skills(), revision: activeLibrary.state.revision, lastScanAt: activeLibrary.lastScanAt }); return
        case 'GET projects': sendJson(response, 200, { projects: await activeLibrary.listProjects(), revision: activeLibrary.state.revision }); return
        case 'GET raw': {
          const target = await activeLibrary.resolveSafe(url.searchParams.get('rel'))
          const ext = pathExt(target.rel)
          const mime = IMAGE_MIME.get(ext)
          if (!mime) throw new KnowledgeError(415, 'UNSUPPORTED_MEDIA_TYPE', '仅支持读取图片文件')
          let info
          try { info = await stat(target.abs) } catch { throw new KnowledgeError(404, 'ASSET_NOT_FOUND', '图片不存在') }
          if (!info.isFile()) throw new KnowledgeError(404, 'ASSET_NOT_FOUND', '图片不存在')
          if (info.size > MAX_IMAGE_BYTES) throw new KnowledgeError(413, 'OVERSIZED_ASSET', '图片超过大小上限')
          const buf = await readFile(target.abs)
          if (buf.length > MAX_IMAGE_BYTES) throw new KnowledgeError(413, 'OVERSIZED_ASSET', '图片超过大小上限')
          if (!looksLikeImage(ext, buf)) throw new KnowledgeError(415, 'UNSUPPORTED_MEDIA_TYPE', '文件内容不是受支持的图片')
          const etag = `"${sha256(buf)}"`
          const headers = {
            'content-type': mime,
            'cache-control': 'private, max-age=0, must-revalidate',
            'x-content-type-options': 'nosniff',
            etag,
          }
          if (mime === 'image/svg+xml') {
            headers['content-security-policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
          }
          if (request.headers['if-none-match'] === etag) {
            response.writeHead(304, headers)
            response.end()
            return
          }
          response.writeHead(200, { ...headers, 'content-length': String(buf.length) })
          response.end(buf)
          return
        }
        case 'POST document/read': sendJson(response, 200, await activeLibrary.readDocument(body.rel)); return
        case 'POST document/save': sendJson(response, 200, await activeLibrary.saveDocument(body.rel, body.content, body.expectedHash)); return
        case 'POST document/create': sendJson(response, 200, await activeLibrary.createDocument(body)); return
        case 'POST document/move': sendJson(response, 200, await activeLibrary.moveDocument(body)); return
        case 'POST document/delete': {
          if (body.confirm !== true) { sendError(response, 400, 'CONFIRM_REQUIRED', '删除需要明确确认'); return }
          sendJson(response, 200, await activeLibrary.deleteDocument(body)); return
        }
        case 'POST search': sendJson(response, 200, { results: await activeLibrary.search(body) }); return
        case 'POST project/create': sendJson(response, 200, await activeLibrary.createProject(body)); return
        case 'POST delivery/set': sendJson(response, 200, await activeLibrary.setDelivery(body)); return
        case 'POST sync': await activeLibrary.reconcile('manual'); sendJson(response, 200, { revision: activeLibrary.state.revision, lastScanAt: activeLibrary.lastScanAt }); return
        case 'POST inbox/offer': sendJson(response, 200, await activeLibrary.offerInbox(body)); return
        default: sendError(response, 404, 'NOT_FOUND', '接口不存在或方法不受支持'); return
      }
    } catch (error) {
      if (response.writableEnded || response.destroyed) return
      if (!response.headersSent) {
        if (error instanceof KnowledgeError) {
          if (error.suggestedTarget !== undefined) {
            sendJson(response, error.status, { error: { code: error.code, message: error.message, action: 'chooseTarget', suggestedTarget: error.suggestedTarget } })
          } else {
            sendError(response, error.status, error.code, error.message)
          }
        } else if (error?.code === 'ENOENT') sendError(response, 404, 'NOT_FOUND', '目标不存在')
        else if (error?.code === 'EACCES' || error?.code === 'EPERM') sendError(response, 403, 'ACCESS_DENIED', '没有访问该路径的权限')
        else if (error?.code === 'ENOTDIR' || error?.code === 'EISDIR') sendError(response, 400, 'INVALID_PATH', '资源路径无效')
        else if (error?.code === 'EEXIST') sendError(response, 409, 'ALREADY_EXISTS', '目标已存在')
        else sendError(response, 500, 'INTERNAL_ERROR', '知识库处理请求失败，请稍后重试')
      } else {
        try { response.end() } catch { /* ignore */ }
      }
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    bindingToken += 1
    const previous = library
    library = null
    const previousLibraryId = previous?.state?.libraryId ?? null
    const previousRevision = Number.isInteger(previous?.state?.revision) ? previous.state.revision : 0
    for (const entry of [...instances.values()]) {
      try { entry.lib?.dispose() } catch { /* ignore */ }
    }
    instances.clear()
    bridge._notifyControllerEvent({
      type: 'library-disposed',
      libraryId: previousLibraryId,
      revision: previousRevision,
      reason: 'disposed',
      at: nowIso(),
    })
    bridge._clearListeners()
  }

  return {
    handler,
    rebind,
    publicMeta,
    dispose,
    get library() { return library },
    get service() { return bridge },
    get bridge() { return bridge },
    get settingsFile() { return settingsFile },
    get registryFile() { return registryFile },
  }
}

/** Unit-test friendly server factory (not used by the official route). */
export function createKnowledgeServer(options = {}) {
  const ownerPeer = { principal: { kind: 'owner' }, signal: new AbortController().signal }
  const config = options.config ?? (options.dataRoot ? { dataRoot: options.dataRoot } : {})
  const env = options.env ?? process.env
  const admit = typeof options.admission === 'function' ? options.admission : () => ({ peer: ownerPeer })
  const controller = createKnowledgeController({ config, env, admit, settingsFile: options.settingsFile ?? null, watchEnabled: options.watch !== false })
  const ready = controller.rebind()
  return {
    handler: controller.handler,
    get library() { return controller.library },
    get service() { return controller.bridge },
    get bridge() { return controller.bridge },
    get meta() { return controller.publicMeta() },
    rebind: controller.rebind,
    ready,
    close: () => controller.dispose(),
    dispose: () => controller.dispose(),
  }
}

/* -------------------------------- plugin ---------------------------------- */

export function apply(ctx, config = {}) {
  const controller = createKnowledgeController({
    config,
    env: process.env,
    admit: (request) => ctx.connection.admit(request),
  })
  if (typeof ctx.provide === 'function') {
    ctx.provide(BRIDGE_SERVICE, controller.bridge)
  }
  ctx.effect(
    () => ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'required',
      handler: controller.handler,
    }),
    'workbench-knowledge: authenticated API routes',
  )
  ctx.effect(() => () => { try { controller.dispose() } catch { /* ignore */ } }, 'workbench-knowledge: release lock, watchers and waiters')
  void controller.rebind()
  return controller
}
