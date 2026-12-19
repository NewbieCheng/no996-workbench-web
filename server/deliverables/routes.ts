import { DELIVERABLE_ROUTES } from '../../shared/deliverable-contract.ts'
import type { BusinessRouteRequest, BusinessRouteResult } from '../business/routes.ts'
import { DeliverableServiceError, type DeliverableService } from './service.ts'

export async function handleDeliverableRoute(input: {
  method: string
  path: string
  body: unknown
  service: DeliverableService
}): Promise<BusinessRouteResult | null> {
  const { method, path, body, service } = input
  if (
    path !== DELIVERABLE_ROUTES.list &&
    path !== DELIVERABLE_ROUTES.create &&
    path !== DELIVERABLE_ROUTES.revise &&
    path !== DELIVERABLE_ROUTES.review
  ) {
    return null
  }
  if (method !== 'POST') {
    return {
      status: 405,
      body: { error: { code: 'INVALID_INPUT', message: '不支持的请求方法', action: 'review' } },
    }
  }
  try {
    if (path === DELIVERABLE_ROUTES.list) {
      return { status: 200, body: await service.list((body ?? {}) as never) }
    }
    if (path === DELIVERABLE_ROUTES.create) {
      return { status: 200, body: await service.create(body as never) }
    }
    if (path === DELIVERABLE_ROUTES.revise) {
      return { status: 200, body: await service.revise(body as never) }
    }
    return { status: 200, body: await service.review(body as never) }
  } catch (error) {
    if (error instanceof DeliverableServiceError) {
      return {
        status: error.status,
        body: { error: { code: error.code, message: error.message, action: error.action } },
      }
    }
    return {
      status: 500,
      body: { error: { code: 'INTERNAL_ERROR', message: '作品服务处理失败', action: 'review' } },
    }
  }
}

export type DeliverableRouteHandler = (request: BusinessRouteRequest) => Promise<BusinessRouteResult | null>
