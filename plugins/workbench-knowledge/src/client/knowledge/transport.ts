/** Authenticated same-origin knowledge API client and HTTP status helper. */
import { createApiClient, isApiError } from '../../../../../shared/workbench-ui/client/api'

const API_PREFIX = '/api/workbench-knowledge'
export const api = createApiClient(API_PREFIX, {
  networkMessage: '无法连接到知识库服务，请确认当前 DSH Host 仍在运行。',
  readFailedMessage: '读取知识库响应失败，请稍后重试。',
  forbiddenMessage: '当前身份无权访问该知识库路径。',
  notFoundMessage: '知识库接口未挂载（404）。',
})

export function errorStatus(error: unknown): number {
  return isApiError(error) ? error.status : 0
}
