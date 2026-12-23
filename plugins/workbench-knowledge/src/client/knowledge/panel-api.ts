/**
 * Shared same-origin transport client and polling constants for the knowledge
 * conversation surfaces. Routes and error copy are unchanged from the original
 * panel module.
 */
import { createApiClient } from '../../../../../shared/workbench-ui/client/api'

export const API_PREFIX = '/api/workbench-knowledge'
export const PANEL_KEY = 'no996.workbench-knowledge'
export const PANEL_POLL_MS = 3000
export const COMPOSER_POLL_MS = 3500
export const HIDDEN_POLL_MS = 12000

export const api = createApiClient(API_PREFIX, {
  networkMessage: '无法连接到知识库服务，请确认当前 DSH Host 仍在运行。',
  readFailedMessage: '读取知识库响应失败，请稍后重试。',
  forbiddenMessage: '当前身份无权访问该知识库。',
  notFoundMessage: '知识库接口未挂载（404），请确认插件版本与工作台匹配。',
})
