import { z } from 'zod'
import * as C from '../../shared/brain-contract.ts'
import { BrainError, toErrorBody } from './errors.ts'
import type { BrainService } from './service.ts'

export interface BrainRouteContext {
  method: string
  path: string
  body?: unknown
  service: BrainService
}

export interface BrainRouteResult {
  status: number
  body: unknown
}

function parseBody<T>(schema: z.ZodType<T>, body: unknown, allowEmpty: boolean): T {
  const value = allowEmpty && (body === undefined || body === null) ? {} : body
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    throw new BrainError('INVALID_INPUT', '请求参数不合法，请检查必填字段与取值', 'none')
  }
  return parsed.data
}

function normalizePath(rawPath: string): string | null {
  if (rawPath.length === 0 || rawPath.includes('?') || rawPath.includes('#')) return null
  let path = rawPath
  if (path.startsWith(`${C.BRAIN_API_PREFIX}/`)) path = path.slice(C.BRAIN_API_PREFIX.length)
  if (!path.startsWith('/brain/')) return null
  return path
}

/**
 * 纯路由层：不读写文件、不依赖 HTTP 框架。
 * 匹配 GET /local/v1/brain/status 与 POST /local/v1/brain/<action>（也接受去掉 /local/v1 前缀的路径）；
 * 未匹配的方法/路径统一返回 null，交给调用方原有 404/405 处理。
 */
export async function handleBrainRoute(ctx: BrainRouteContext): Promise<BrainRouteResult | null> {
  if (!ctx || typeof ctx.method !== 'string' || typeof ctx.path !== 'string' || !ctx.service) return null
  const method = ctx.method.toUpperCase()
  const path = normalizePath(ctx.path)
  if (path === null) return null
  const routeKey = `${method} ${path}`
  try {
    switch (routeKey) {
      case 'GET /brain/status':
        return { status: 200, body: await ctx.service.status() }
      case 'POST /brain/snapshot': {
        parseBody(C.BrainSnapshotRequestSchema, ctx.body, true)
        return { status: 200, body: await ctx.service.snapshot() }
      }
      case 'POST /brain/document/save':
        return {
          status: 200,
          body: await ctx.service.saveDocument(parseBody(C.BrainDocumentSaveRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/archive':
        return {
          status: 200,
          body: await ctx.service.archive(parseBody(C.BrainArchiveRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/restore':
        return {
          status: 200,
          body: await ctx.service.restore(parseBody(C.BrainRestoreRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/history':
        return {
          status: 200,
          body: await ctx.service.history(parseBody(C.BrainHistoryRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/delete-preview':
        return {
          status: 200,
          body: await ctx.service.deletePreview(parseBody(C.BrainDeletePreviewRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/delete-confirm':
        return {
          status: 200,
          body: await ctx.service.deleteConfirm(parseBody(C.BrainDeleteConfirmRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/proposal/create':
        return {
          status: 200,
          body: await ctx.service.proposalCreate(parseBody(C.BrainProposalCreateRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/proposal/review':
        return {
          status: 200,
          body: await ctx.service.proposalReview(parseBody(C.BrainProposalReviewRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/entity':
        return {
          status: 200,
          body: await ctx.service.entity(parseBody(C.BrainEntityRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/template/save':
        return {
          status: 200,
          body: await ctx.service.templateSave(parseBody(C.BrainTemplateSaveRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/search':
        return {
          status: 200,
          body: await ctx.service.search(parseBody(C.BrainSearchRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/context-preview':
        return {
          status: 200,
          body: await ctx.service.contextPreview(parseBody(C.BrainContextPreviewRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/settings':
        return {
          status: 200,
          body: await ctx.service.settingsSave(parseBody(C.BrainSettingsSaveRequestSchema, ctx.body, false)),
        }
      case 'POST /brain/activity':
        return {
          status: 200,
          body: await ctx.service.activity(parseBody(C.BrainActivityRequestSchema, ctx.body, true)),
        }
      default:
        return null
    }
  } catch (error) {
    if (error instanceof BrainError) {
      return { status: error.status, body: toErrorBody(error.code, error.message, error.action) }
    }
    if (error instanceof z.ZodError) {
      return { status: 400, body: toErrorBody('INVALID_INPUT', '请求参数不合法，请检查必填字段与取值', 'none') }
    }
    return {
      status: 500,
      body: toErrorBody('INTERNAL_ERROR', '记忆服务内部错误，请稍后重试', 'wait'),
    }
  }
}
