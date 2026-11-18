import { api } from './client'
import { resolveTtsSynthesisConfig } from './models'
import { demoPlatformVoices, isWorkbenchAiDemoMode } from './workbench-ai'

export interface PlatformVoiceCatalogItem {
  id: string
  label: string
  provider_code?: string
  supports_clone?: boolean
  supports_rate?: boolean
  points_display?: string
  description?: string
}

let catalog: PlatformVoiceCatalogItem[] | null = null

const DEEPSEEK_DEMO_VOICES: PlatformVoiceCatalogItem[] = [
  {
    id: 'stella',
    label: '海星 Stella · DeepSeek（女声·固定音色·演示）',
    provider_code: 'deepseek',
    supports_clone: false,
    supports_rate: false,
  },
  {
    id: 'tide',
    label: '暗潮 Tide · DeepSeek（男声·固定音色·演示）',
    provider_code: 'deepseek',
    supports_clone: false,
    supports_rate: false,
  },
]

export function getPlatformVoiceCatalog(): PlatformVoiceCatalogItem[] {
  if (catalog) return catalog
  const fallback: PlatformVoiceCatalogItem[] = demoPlatformVoices().map((v) => ({
    ...v,
    provider_code: 'dashscope',
    supports_clone: true,
    supports_rate: true,
  }))
  return [...DEEPSEEK_DEMO_VOICES, ...fallback]
}

export function isFixedRatePlatformVoice(voiceId: string | undefined): boolean {
  const normalized = (voiceId ?? '').trim().toLowerCase()
  if (!normalized) return false
  if (normalized === 'stella' || normalized === 'tide') return true
  const hit = getPlatformVoiceCatalog().find((item) => item.id.toLowerCase() === normalized)
  return hit?.supports_rate === false
}

export function resetPlatformVoiceCatalog(): void {
  catalog = null
}

/** 拉取并缓存平台统一音色目录（DeepSeek + 百炼系统音色，回退 default-tts）。 */
export async function ensurePlatformVoiceCatalog(): Promise<PlatformVoiceCatalogItem[]> {
  if (!isWorkbenchAiDemoMode()) {
    try {
      const res = await api.get<{
        data?: {
          system_voices?: Array<{
            voice_id: string
            display_name: string
            provider_code?: string
            supports_clone?: boolean
            supports_rate?: boolean
            points_display?: string
            description?: string
            ready?: boolean
          }>
        }
      }>('/ai/audio/voices/catalog')
      const sys = res.data?.data?.system_voices ?? []
      if (sys.length > 0) {
        catalog = sys.map((v) => ({
          id: v.voice_id,
          label: v.display_name,
          provider_code: v.provider_code,
          supports_clone: v.supports_clone,
          supports_rate: v.supports_rate,
          points_display: v.points_display,
          description: v.description,
        }))
        return catalog
      }
    } catch {
      // Fall back cleanly to default-tts config if older backend is mounted.
    }
  }
  const cfg = await resolveTtsSynthesisConfig()
  const merged = [...cfg.platformVoices]
  for (const ds of DEEPSEEK_DEMO_VOICES) {
    if (!merged.some((v) => v.id.toLowerCase() === ds.id)) {
      merged.unshift({ id: ds.id, label: ds.label })
    }
  }
  catalog = merged.map((v) => ({
    ...v,
    provider_code: v.id === 'stella' || v.id === 'tide' ? 'deepseek' : 'dashscope',
    supports_clone: !(v.id === 'stella' || v.id === 'tide'),
    supports_rate: !(v.id === 'stella' || v.id === 'tide'),
  }))
  return catalog
}
