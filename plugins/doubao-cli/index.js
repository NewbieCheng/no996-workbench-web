/**
 * Workbench-owned Cordis plugin that exposes the locally logged-in Doubao CLI
 * as a DSH LLM provider route (`doubao-cli`).
 *
 * The adapter treats one Doubao CLI `-p` invocation as one model turn. It
 * streams `stream-json` text/reasoning deltas back through DSH's provider
 * vocabulary and leaves tool execution to the CLI itself; DSH tool schemas are
 * not translated because the CLI owns its own agent loop. No credentials are
 * read or written here: authentication stays in the user's Doubao CLI login.
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { LlmError } from '@deepseek-ai/dsh-llm'

export const name = 'workbench-doubao-cli'
export const inject = ['llm']
export const PROVIDER_ID = 'doubao-cli'

const MAX_PROMPT_CODE_POINTS = 250_000
const MAX_ERROR_DETAIL = 500
const MODEL_LIST_TIMEOUT_MS = 15_000
const MODEL_LIST_MAX_AGE_MS = 5 * 60 * 1000
const CLI_PATH_ENV = 'DOUBAO_CLI_PATH'
const CLI_CWD_ENV = 'WORKBENCH_DOUBAO_CLI_CWD'

const EFFORT_NAMES = {
  none: '不推理',
  minimal: '极低',
  low: '低',
  medium: '中',
  high: '高',
  xhigh: '极高',
  max: '最高',
}

function safeText(value, max = MAX_ERROR_DETAIL) {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, max)
}

function pickString(record, key) {
  return record && typeof record === 'object' && typeof record[key] === 'string' ? record[key] : undefined
}

function parseJsonLine(line) {
  const trimmed = line.trim()
  if (!trimmed.startsWith('{')) return null
  try {
    const parsed = JSON.parse(trimmed)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function decodeModelList(output) {
  for (const line of output.split(/\r?\n/)) {
    const message = parseJsonLine(line)
    const result = message?.type === 'result' && message.is_error !== true ? message.result : undefined
    if (result && typeof result === 'object' && result.type === 'model_list' && Array.isArray(result.models)) {
      return result.models
        .map((entry) => {
          if (!entry || typeof entry !== 'object') return null
          const id = typeof entry.id === 'string' ? entry.id.trim() : ''
          if (!id) return null
          const displayName = typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : id
          const efforts = Array.isArray(entry.efforts)
            ? entry.efforts.filter((value) => typeof value === 'string' && value.length > 0)
            : []
          return {
            id,
            name: displayName,
            isDefault: entry.is_default === true,
            efforts,
            defaultEffort: typeof entry.default_effort === 'string' ? entry.default_effort : undefined,
          }
        })
        .filter(Boolean)
    }
  }
  return null
}

/**
 * Resolve the CLI binary without embedding any machine-specific absolute path
 * in source. An explicit config/env override wins, then the standard per-user
 * installer path, then PATH lookup.
 */
export function resolveCliPath(config = {}, env = process.env) {
  const configured = typeof config.cliPath === 'string' && config.cliPath.trim() ? config.cliPath.trim() : ''
  if (configured) return configured
  const fromEnv = typeof env?.[CLI_PATH_ENV] === 'string' ? env[CLI_PATH_ENV].trim() : ''
  if (fromEnv) return fromEnv
  const home = typeof env?.HOME === 'string' ? env.HOME : homedir()
  const installed = join(home, '.local', 'bin', 'doubao')
  return existsSync(installed) ? installed : 'doubao'
}

function contentBlockText(block) {
  if (!block || typeof block !== 'object') return ''
  switch (block.type) {
    case 'text':
      return typeof block.text === 'string' ? block.text : ''
    case 'reasoning':
      return ''
    case 'tool-call':
      return `[调用工具 ${typeof block.name === 'string' ? block.name : '未知'}]`
    case 'image':
      return '[图片]'
    case 'file':
      return '[文件]'
    default:
      return ''
  }
}

function messageText(message) {
  if (!message || typeof message !== 'object') return ''
  if (typeof message.content === 'string') return message.content
  if (!Array.isArray(message.content)) return ''
  return message.content
    .map(contentBlockText)
    .filter((part) => part.length > 0)
    .join('\n')
}

/**
 * Flatten DSH's conversation into one Doubao CLI prompt. DSH's own system and
 * developer messages are omitted because the CLI owns its own system prompt
 * and tool loop; only user, assistant, and tool-result turns are forwarded.
 */
export function buildPrompt(options) {
  const messages = Array.isArray(options?.messages) ? options.messages : []
  const turns = []
  for (const message of messages) {
    if (!message || typeof message !== 'object') continue
    if (message.role === 'system' || message.role === 'developer') continue
    const text = messageText(message).trim()
    if (!text) continue
    if (message.role === 'user') turns.push({ role: 'user', text })
    else if (message.role === 'assistant') turns.push({ role: 'assistant', text })
    else if (message.role === 'tool') turns.push({ role: 'tool', text })
  }

  const oneShotSystem = typeof options?.system === 'string' && options.system.trim() ? options.system.trim() : ''
  let prompt
  if (turns.length === 1 && turns[0].role === 'user' && !oneShotSystem) {
    prompt = turns[0].text
  } else if (turns.length > 0) {
    const labels = { user: '用户', assistant: '助手', tool: '工具结果' }
    const transcript = turns.map((turn) => `${labels[turn.role]}：${turn.text}`).join('\n\n')
    prompt = [
      oneShotSystem ? `系统说明：${oneShotSystem}\n` : '',
      '请根据下面的对话，直接回答最后一条用户消息。只输出给用户的最终回复，不要重复对话格式。',
      '',
      transcript,
    ]
      .filter((line, index, list) => line.length > 0 || (index > 0 && index < list.length - 1))
      .join('\n')
  } else if (oneShotSystem) {
    prompt = oneShotSystem
  } else {
    prompt = ''
  }

  const points = Array.from(prompt)
  if (points.length <= MAX_PROMPT_CODE_POINTS) return prompt
  const marker = '\n\n[较早的对话内容因长度限制已省略]\n\n'
  return `${marker}${points.slice(points.length - MAX_PROMPT_CODE_POINTS).join('')}`
}

/**
 * Convert one `stream-json` line from Doubao CLI into the small internal
 * vocabulary this adapter understands. Unknown events are ignored.
 */
export function parseCliEvent(line) {
  const message = parseJsonLine(line)
  if (!message) return null
  if (message.type === 'stream_event' && message.event && typeof message.event === 'object') {
    const event = message.event
    if (event.type === 'content_block_delta' && event.delta && typeof event.delta === 'object') {
      const delta = event.delta
      if (delta.type === 'text_delta' && typeof delta.text === 'string' && delta.text.length > 0) {
        return { type: 'text-delta', text: delta.text }
      }
      if (delta.type === 'thinking_delta' && typeof delta.thinking === 'string' && delta.thinking.length > 0) {
        return { type: 'reasoning-delta', text: delta.thinking }
      }
    }
    return null
  }
  if (message.type === 'result') {
    const result = message.result
    const content =
      result && typeof result === 'object'
        ? typeof result.content === 'string'
          ? result.content
          : typeof result.text === 'string'
            ? result.text
            : ''
        : ''
    return {
      type: 'result',
      isError: message.is_error === true,
      subtype: typeof message.subtype === 'string' ? message.subtype : '',
      content,
    }
  }
  return null
}

function classifyCliFailure(detail) {
  const text = safeText(detail)
  if (!text) return new LlmError('豆包 CLI 未返回可用结果。', 'EMPTY_RESPONSE')
  if (/未登录|请先登录|login required|not logged in|unauth/i.test(text)) {
    return new LlmError('豆包 CLI 尚未登录，请先在本机终端运行 doubao login。', 'ACCOUNT_SIGN_IN_REQUIRED')
  }
  if (/timeout|timed out|超时/i.test(text)) return new LlmError(`豆包 CLI 请求超时：${text}`, 'TIMEOUT')
  return new LlmError(`豆包 CLI 执行失败：${text}`, 'UNKNOWN')
}

export function createDoubaoAdapter(config = {}, deps = {}) {
  const env = deps.env ?? process.env
  const spawnImpl = deps.spawn ?? spawn
  const cliPath = deps.cliPath ?? resolveCliPath(config, env)
  const defaultCwd = deps.cwd ?? config.cwd ?? env?.[CLI_CWD_ENV] ?? process.cwd()
  const permissionMode =
    typeof config.permissionMode === 'string' && config.permissionMode.trim()
      ? config.permissionMode.trim()
      : 'ask_always'
  let catalogCache = null
  let catalogPromise = null

  async function loadCatalog(signal) {
    if (catalogCache && Date.now() - catalogCache.at < MODEL_LIST_MAX_AGE_MS) return catalogCache.models
    if (catalogPromise) return catalogPromise
    catalogPromise = (async () => {
      const child = spawn(cliPath, ['model', 'list', '--json'], {
        cwd: defaultCwd,
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
      let stdout = ''
      let stderr = ''
      child.stdout.setEncoding('utf8')
      child.stderr.setEncoding('utf8')
      child.stdout.on('data', (chunk) => {
        stdout += chunk
      })
      child.stderr.on('data', (chunk) => {
        stderr += chunk
      })
      const timer = setTimeout(() => child.kill('SIGTERM'), MODEL_LIST_TIMEOUT_MS)
      timer.unref?.()
      const abort = () => child.kill('SIGTERM')
      signal?.addEventListener('abort', abort, { once: true })
      try {
        const code = await new Promise((resolve) => {
          child.on('error', () => resolve(-1))
          child.on('close', (value) => resolve(value ?? -1))
        })
        const models = decodeModelList(stdout)
        if (code !== 0 || models === null) {
          if (models === null && /未登录|请先登录|login/i.test(stderr)) {
            throw new LlmError('豆包 CLI 尚未登录，请先在本机终端运行 doubao login。', 'ACCOUNT_SIGN_IN_REQUIRED')
          }
          throw new LlmError(`无法读取豆包 CLI 模型列表：${safeText(stderr || stdout) || '命令失败'}`, 'UNKNOWN')
        }
        catalogCache = { at: Date.now(), models }
        return models
      } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', abort)
        catalogPromise = null
      }
    })()
    return catalogPromise
  }

  function modelInfo(provider, entry) {
    const reasoning =
      Array.isArray(entry.efforts) && entry.efforts.length > 0
        ? {
            efforts: entry.efforts.map((effort) => ({
              id: effort,
              name: EFFORT_NAMES[effort] ?? effort,
            })),
            ...(entry.defaultEffort && entry.efforts.includes(entry.defaultEffort)
              ? { defaultEffort: entry.defaultEffort }
              : {}),
          }
        : undefined
    return {
      provider,
      id: entry.id,
      name: entry.name,
      ...(entry.isDefault ? { description: '豆包 CLI 默认模型' } : {}),
      inputModalities: ['text'],
      ...(reasoning ? { reasoning } : {}),
    }
  }

  const adapter = {
    providerInfo(provider) {
      return { id: provider, name: '豆包 CLI（本机账号）' }
    },
    providerRetryPolicy() {
      return undefined
    },
    imageRequestPricing() {
      return undefined
    },
    imageRequestTarget(_provider, _model, image) {
      return {
        width: image.width,
        height: image.height,
        maxImageBytes: image.bytes,
        imageTargetBytes: image.bytes,
      }
    },
    async listModels(provider) {
      try {
        const models = await loadCatalog()
        return models.map((entry) => modelInfo(provider, entry))
      } catch {
        return []
      }
    },
    async resolveModel(provider, model, signal) {
      let entry
      try {
        const models = await loadCatalog(signal)
        entry = models.find((candidate) => candidate.id === model)
      } catch {
        // Core routing accepts unlisted model ids; the CLI validates on call.
      }
      return entry ? modelInfo(provider, entry) : { provider, id: model, name: model, inputModalities: ['text'] }
    },
    async prepareCall(provider, model, signal) {
      const resolved = await adapter.resolveModel(provider, model, signal)
      return { model: resolved, stream: (options) => adapter.stream(options) }
    },
    async *stream(options) {
      const prompt = buildPrompt(options)
      if (!prompt) throw new LlmError('没有可发送给豆包 CLI 的对话内容。', 'INVALID_REQUEST')
      const cliArgs = ['-C', defaultCwd, '--permission-mode', permissionMode, '--model', options.model, '--output-format', 'stream-json']
      if (typeof options.reasoningEffort === 'string' && options.reasoningEffort.length > 0) {
        cliArgs.push('--effort', options.reasoningEffort)
      }
      cliArgs.push('-p', '-')

      const blocks = []
      let textBlock
      let reasoningBlock
      let resultEvent
      let aborted = false
      let pendingAbort
      const signal = options.signal
      const abortHandler = () => {
        aborted = true
        pendingAbort?.()
      }
      signal?.addEventListener('abort', abortHandler, { once: true })

      const ensureTextBlock = () => {
        if (textBlock === undefined) {
          textBlock = { index: blocks.length, type: 'text', text: '' }
          blocks.push(textBlock)
          pendingAbort?.({ type: 'block-start', index: textBlock.index, blockType: 'text' })
        }
        return textBlock
      }
      const ensureReasoningBlock = () => {
        if (reasoningBlock === undefined) {
          reasoningBlock = { index: blocks.length, type: 'reasoning', text: '' }
          blocks.push(reasoningBlock)
          pendingAbort?.({ type: 'block-start', index: reasoningBlock.index, blockType: 'reasoning' })
        }
        return reasoningBlock
      }

      const handleEvent = (event) => {
        if (!event) return
        if (event.type === 'text-delta') {
          const block = ensureTextBlock()
          block.text += event.text
          pendingAbort?.({ type: 'text-delta', index: block.index, text: event.text })
        } else if (event.type === 'reasoning-delta') {
          const block = ensureReasoningBlock()
          block.text += event.text
          pendingAbort?.({ type: 'reasoning-delta', index: block.index, text: event.text })
        } else if (event.type === 'result') {
          resultEvent = event
        }
      }

      const child = spawnImpl(cliPath, cliArgs, {
        cwd: defaultCwd,
        env,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })

      let stdout = ''
      let stderr = ''
      let pending = ''
      let spawnError = null
      let closedSettled = false
      let resolveClosed
      const closed = new Promise((resolve) => {
        resolveClosed = resolve
      })
      const settleClosed = (info) => {
        if (closedSettled) return
        closedSettled = true
        resolveClosed(info)
      }

      child.on('error', (error) => {
        spawnError = error
        settleClosed({ code: -1, signal: null })
      })
      child.on('close', (code, closeSignal) => settleClosed({ code, signal: closeSignal }))
      if (child.stdout) {
        child.stdout.setEncoding?.('utf8')
        child.stdout.on('data', (chunk) => {
          stdout += chunk
          if (stdout.length > 8 * 1024 * 1024) stdout = stdout.slice(-4 * 1024 * 1024)
          pending += chunk
          let newline
          while ((newline = pending.indexOf('\n')) >= 0) {
            const line = pending.slice(0, newline)
            pending = pending.slice(newline + 1)
            handleEvent(parseCliEvent(line))
          }
        })
      }
      if (child.stderr) {
        child.stderr.setEncoding?.('utf8')
        child.stderr.on('data', (chunk) => {
          stderr += chunk
          if (stderr.length > 16 * 1024) stderr = stderr.slice(-8 * 1024)
        })
      }

      const outQueue = []
      let wake = null
      const pushOut = (chunk) => {
        outQueue.push(chunk)
        if (wake) {
          const resolve = wake
          wake = null
          resolve()
        }
      }
      pendingAbort = pushOut

      try {
        child.stdin?.end?.(prompt, 'utf8')
      } catch {
        // The process may have exited before stdin was writable.
      }

      let killTimer
      const killChild = () => {
        try {
          child.kill('SIGTERM')
        } catch {}
        killTimer = setTimeout(() => {
          try {
            child.kill('SIGKILL')
          } catch {}
        }, 2000)
        killTimer.unref?.()
      }
      if (signal?.aborted) killChild()
      signal?.addEventListener('abort', killChild, { once: true })

      let exitInfo = null
      closed.then((info) => {
        exitInfo = info
        if (pending.trim().length > 0) {
          handleEvent(parseCliEvent(pending))
          pending = ''
        }
        pushOut(null)
      })

      try {
        while (true) {
          if (outQueue.length === 0) {
            await new Promise((resolve) => {
              wake = resolve
            })
          }
          const item = outQueue.shift()
          if (item === undefined) continue
          if (item === null) break
          yield item
        }

        if (spawnError) {
          if (spawnError.code === 'ENOENT') {
            throw new LlmError('找不到豆包 CLI，请确认已安装 doubao 命令或配置 DOUBAO_CLI_PATH。', 'INVALID_CONFIG')
          }
          throw new LlmError(`无法启动豆包 CLI：${safeText(spawnError.message || spawnError.name)}`, 'TRANSPORT')
        }
        if (aborted || signal?.aborted) {
          throw new LlmError('豆包 CLI 请求已取消。', 'ABORTED')
        }
        if (resultEvent?.isError) {
          throw classifyCliFailure(resultEvent.content || stderr || stdout)
        }
        if (!exitInfo) {
          exitInfo = await closed
        }
        if (exitInfo.code !== 0) {
          throw classifyCliFailure(stderr || stdout || `退出码 ${exitInfo.code ?? '未知'}`)
        }

        if (textBlock === undefined || textBlock.text.length === 0) {
          const finalText = resultEvent?.content ?? ''
          if (finalText.length > 0) {
            const index = blocks.length
            textBlock = { index, type: 'text', text: finalText }
            blocks.push(textBlock)
            yield { type: 'block-start', index, blockType: 'text' }
            yield { type: 'text-delta', index, text: finalText }
          }
        }
        if (blocks.every((block) => block.text.length === 0)) {
          throw new LlmError('豆包 CLI 未返回任何回复内容。', 'EMPTY_RESPONSE')
        }

        for (const block of blocks) {
          yield {
            type: 'block-end',
            index: block.index,
            block: block.type === 'text' ? { type: 'text', text: block.text } : { type: 'reasoning', text: block.text },
          }
        }
        yield { type: 'finish', reason: { kind: 'stop' } }
      } finally {
        signal?.removeEventListener('abort', abortHandler)
        signal?.removeEventListener('abort', killChild)
        if (killTimer) clearTimeout(killTimer)
        if (!exitInfo) {
          try {
            child.kill?.('SIGTERM')
          } catch {}
        }
      }
    },
  }
  return adapter
}

export function apply(ctx, config = {}) {
  const adapter = createDoubaoAdapter(config)
  ctx.effect(() => {
    const dispose = ctx.llm.registerAdapter([PROVIDER_ID], adapter)
    return () => dispose?.()
  }, 'workbench-doubao-cli: provider route')
}