/**
 * Local-only shared dev/test model auto-seeder.
 *
 * Reads `<repoRoot>/.local/dev-models.json` (gitignored, never committed).
 * - Writes `apiKeyEnv=apiKey` entries into `<dshHome>/.env` (mode 0o600,
 *   preserving unrelated lines). `@deepseek-ai/dsh-credentials-local` reads
 *   `$DSH_HOME/.env` as a native fallback ranked below `$DSH_HOME/.credentials.yaml`,
 *   so edits saved in the Settings UI always win.
 * - Writes a non-secret Cordis YAML patch `<runtimeDir>/dev-models.patch.yml`
 *   targeting `id: llm-pi-ai` (`@deepseek-ai/dsh-llm-pi-ai`) with provider
 *   models and `apiKeyEnv` only — NEVER the raw `apiKey`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

interface DevModelEntry {
  readonly id: string
  readonly name?: string
  readonly contextWindow?: number
  readonly maxTokens?: number
  readonly input?: readonly string[]
}

interface DevProviderEntry {
  readonly apiKeyEnv?: string
  readonly apiKey?: string
  readonly baseUrl?: string
  readonly models?: readonly DevModelEntry[]
}

interface DevModelsConfig {
  readonly providers?: Readonly<Record<string, DevProviderEntry>>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function yamlStr(value: string): string {
  return JSON.stringify(value)
}

function mergeDotEnv(envPath: string, updates: ReadonlyMap<string, string>): void {
  if (updates.size === 0) return
  let existing = ''
  if (existsSync(envPath)) {
    try {
      existing = readFileSync(envPath, 'utf8')
    } catch {
      existing = ''
    }
  }
  const lines = existing.length > 0 ? existing.split(/\r?\n/) : []
  const handled = new Set<string>()
  const nextLines = lines.map((line) => {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line)
    if (!match) return line
    const key = match[1]!
    if (!updates.has(key)) return line
    handled.add(key)
    return `${key}=${updates.get(key)!}`
  })
  while (nextLines.length > 0 && nextLines[nextLines.length - 1] === '') {
    nextLines.pop()
  }
  for (const [key, value] of updates) {
    if (!handled.has(key)) {
      nextLines.push(`${key}=${value}`)
    }
  }
  writeFileSync(envPath, `${nextLines.join('\n')}\n`, { encoding: 'utf8', mode: 0o600 })
}

function renderDevModelsPatch(providers: Readonly<Record<string, DevProviderEntry>>): string {
  const lines: string[] = [
    '# Auto-generated from .local/dev-models.json (no secrets stored here).',
    '- id: llm-pi-ai',
    '  name: "@deepseek-ai/dsh-llm-pi-ai"',
    '  config:',
    '    providers:',
  ]
  for (const [providerId, entry] of Object.entries(providers)) {
    if (!providerId || !isRecord(entry)) continue
    lines.push(`      ${yamlStr(providerId)}:`)
    if (typeof entry.baseUrl === 'string' && entry.baseUrl.trim()) {
      lines.push(`        baseUrl: ${yamlStr(entry.baseUrl.trim())}`)
    }
    if (typeof entry.apiKeyEnv === 'string' && entry.apiKeyEnv.trim()) {
      lines.push(`        apiKeyEnv: ${yamlStr(entry.apiKeyEnv.trim())}`)
    }
    if (Array.isArray(entry.models) && entry.models.length > 0) {
      lines.push('        models:')
      for (const model of entry.models) {
        if (!isRecord(model) || typeof model.id !== 'string' || !model.id.trim()) continue
        lines.push(`          - id: ${yamlStr(model.id.trim())}`)
        if (typeof model.name === 'string' && model.name.trim()) {
          lines.push(`            name: ${yamlStr(model.name.trim())}`)
        }
        if (typeof model.contextWindow === 'number' && Number.isFinite(model.contextWindow) && model.contextWindow > 0) {
          lines.push(`            contextWindow: ${Math.trunc(model.contextWindow)}`)
        }
        if (typeof model.maxTokens === 'number' && Number.isFinite(model.maxTokens) && model.maxTokens > 0) {
          lines.push(`            maxTokens: ${Math.trunc(model.maxTokens)}`)
        }
        if (Array.isArray(model.input)) {
          const validInputs = model.input.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          if (validInputs.length > 0) {
            lines.push('            input:')
            for (const inputKind of validInputs) {
              lines.push(`              - ${yamlStr(inputKind.trim())}`)
            }
          }
        }
      }
    }
  }
  return `${lines.join('\n')}\n`
}

export function seedLocalDevModels(repoRoot: string, dshHome: string, runtimeDir: string): string | null {
  const configPath = join(repoRoot, '.local', 'dev-models.json')
  if (!existsSync(configPath)) return null
  let parsed: DevModelsConfig
  try {
    const raw = JSON.parse(readFileSync(configPath, 'utf8')) as unknown
    if (!isRecord(raw) || !isRecord(raw.providers)) return null
    parsed = raw as DevModelsConfig
  } catch {
    return null
  }
  const providers = parsed.providers
  if (!providers || Object.keys(providers).length === 0) return null

  const envUpdates = new Map<string, string>()
  for (const entry of Object.values(providers)) {
    if (!isRecord(entry)) continue
    if (
      typeof entry.apiKeyEnv === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(entry.apiKeyEnv.trim())
      && typeof entry.apiKey === 'string' && entry.apiKey.trim().length > 0
    ) {
      envUpdates.set(entry.apiKeyEnv.trim(), entry.apiKey.trim())
    }
  }

  mkdirSync(dshHome, { recursive: true })
  if (envUpdates.size > 0) {
    mergeDotEnv(join(dshHome, '.env'), envUpdates)
  }

  mkdirSync(runtimeDir, { recursive: true })
  const patchPath = join(runtimeDir, 'dev-models.patch.yml')
  writeFileSync(patchPath, renderDevModelsPatch(providers), { encoding: 'utf8', mode: 0o600 })
  return patchPath
}
