import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen, LoaderCircle, RefreshCw } from 'lucide-react'
import {
  BrainSnapshotSchema,
  type BrainDocument,
  type BrainEntity,
  type BrainSnapshot,
} from '../../../shared/brain-contract.ts'
import { openAssistant, useLocalAssistant } from '@/features/ai-assistant'
import { capabilityEmployee } from '@/features/mission/capability-roster.ts'
import type { LocalReferencePage } from '../../local/shell-model.ts'
import './capability-workbar.css'

/**
 * 能力页顶部的「能力员工」工作条：
 * - 读取本机真实 MyBrain 快照（项目 / 产品 / 人设 / 文档），不写假数据；
 * - 选好本次用的真实资料与要求后，把「能力员工职责 + 真实资料 + 本次要求」整理成
 *   草稿放进右侧助手输入框（不自动发送、不调用模型）；
 * - 原页的样例交互保持不动，本工作条不改写原页任何控件。
 */

const EMPTY_SNAPSHOT: BrainSnapshot | null = null

function trimBody(body: string, limit = 900): string {
  const text = body.trim()
  if (text.length <= limit) return text
  return `${text.slice(0, limit)}…（已截断，完整内容见「我的记忆」）`
}

function entityOptions(snapshot: BrainSnapshot | null, type: BrainEntity['type']): BrainEntity[] {
  if (!snapshot) return []
  return snapshot.entities.filter((entity) => entity.type === type && entity.status === 'active')
}

function docScopeLabel(doc: BrainDocument, projects: readonly BrainEntity[]): string {
  if (doc.projectId) {
    const project = projects.find((item) => item.id === doc.projectId)
    return project ? project.name : '项目资料'
  }
  if (doc.scope === 'personal') return '个人'
  return '工作区'
}

export function CapabilityWorkbar({ pageId }: { pageId: LocalReferencePage }) {
  const employee = capabilityEmployee(pageId)
  const { state, store } = useLocalAssistant()
  const client = store.getClient()

  const [snapshot, setSnapshot] = useState<BrainSnapshot | null>(EMPTY_SNAPSHOT)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [projectId, setProjectId] = useState('')
  const [productId, setProductId] = useState('')
  const [personaId, setPersonaId] = useState('')
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([])
  const [requirement, setRequirement] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const loadSeq = useRef(0)

  const load = useCallback(async () => {
    const seq = ++loadSeq.current
    if (!client.hasToken()) {
      setLoading(false)
      setLoadError('本地授权已失效：请关闭本页，重新双击桌面「启动不加班AI工作台」打开页面。')
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      const next = await client.postDomain('/brain/snapshot', {}, BrainSnapshotSchema)
      if (seq !== loadSeq.current) return
      setSnapshot(next)
    } catch (error) {
      if (seq !== loadSeq.current) return
      const code =
        error && typeof error === 'object' && 'failure' in error
          ? (error as { failure?: { code?: string } }).failure?.code
          : undefined
      setLoadError(
        code === 'LOCAL_AUTH_REQUIRED'
          ? '本地授权已失效：请关闭本页，重新双击桌面「启动不加班AI工作台」打开页面。'
          : '读取我的资料失败：请确认本地工作台正在运行。',
      )
    } finally {
      if (seq === loadSeq.current) setLoading(false)
    }
  }, [client])

  // 等本地授权交换完成（boot === 'ready'）后再读取资料，避免页面刚打开时抢跑 401。
  useEffect(() => {
    if (state.boot === 'idle' || state.boot === 'loading') return
    if (state.boot === 'error') {
      setLoading(false)
      setLoadError(
        state.bootError?.code === 'LOCAL_AUTH_REQUIRED'
          ? '本地授权已失效：请关闭本页，重新双击桌面「启动不加班AI工作台」打开页面。'
          : '读取我的资料失败：请确认本地工作台正在运行。',
      )
      return
    }
    void load()
    const onUpdated = () => {
      void load()
    }
    window.addEventListener('no996:brain-updated', onUpdated)
    return () => {
      loadSeq.current += 1
      window.removeEventListener('no996:brain-updated', onUpdated)
    }
  }, [load, state.boot, state.bootError?.code])

  const projects = useMemo(() => entityOptions(snapshot, 'project'), [snapshot])
  const products = useMemo(() => entityOptions(snapshot, 'product'), [snapshot])
  const personas = useMemo(() => entityOptions(snapshot, 'persona'), [snapshot])

  // 真实实体首次到达时默认选中第一个：不硬编码任何项目/产品/人设名称。
  useEffect(() => {
    if (projects.length > 0 && !projects.some((item) => item.id === projectId)) {
      setProjectId(projects[0]!.id)
    }
  }, [projects, projectId])
  useEffect(() => {
    if (products.length > 0 && !products.some((item) => item.id === productId)) {
      setProductId(products[0]!.id)
    }
  }, [products, productId])
  useEffect(() => {
    if (personas.length > 0 && !personas.some((item) => item.id === personaId)) {
      setPersonaId(personas[0]!.id)
    }
  }, [personas, personaId])

  const documents = useMemo(() => {
    if (!snapshot) return []
    return snapshot.documents.filter((doc) => {
      if (doc.status !== 'active') return false
      if (doc.projectId) return doc.projectId === projectId
      return doc.scope !== 'project'
    })
  }, [snapshot, projectId])

  // 切换项目时，默认勾选属于该项目的资料，其余保持不勾选。
  useEffect(() => {
    setSelectedDocIds(documents.filter((doc) => doc.projectId === projectId).map((doc) => doc.id))
    setNotice(null)
  }, [documents, projectId])

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
    setNotice(null)
  }

  if (!employee) return null

  const project = projects.find((item) => item.id === projectId) ?? null
  const product = products.find((item) => item.id === productId) ?? null
  const persona = personas.find((item) => item.id === personaId) ?? null
  const chosenDocs = documents.filter((doc) => selectedDocIds.includes(doc.id))
  const canHandoff = snapshot !== null && (chosenDocs.length > 0 || requirement.trim().length > 0)

  const handleHandoff = () => {
    const lines: string[] = [
      `请「${employee.name}」开工：${employee.duty}`,
      `需要输入：${employee.inputs}`,
      `交付：${employee.outputs}`,
      '',
      `【我的项目】${project?.name ?? '（未选择）'}`,
      `【我的产品】${product?.name ?? '（未选择）'}`,
      `【我的人设】${persona?.name ?? '（未选择）'}`,
    ]
    if (chosenDocs.length > 0) {
      lines.push('', '【参考资料（来自我的记忆）】')
      chosenDocs.forEach((doc, index) => {
        lines.push(`${index + 1}. ${doc.title}（我的记忆 v${doc.revision}）`, trimBody(doc.body), '')
      })
    }
    lines.push(
      '【本次要求】',
      requirement.trim() || `按「${employee.name}」的职责完成本次工作，缺什么先列出来让我确认。`,
      '',
      '（草稿由工作台生成，尚未发送；确认后再发给右侧助手。）',
    )
    openAssistant({ draft: lines.join('\n') })
    setNotice(
      chosenDocs.length > 0
        ? `已把 ${chosenDocs.length} 篇真实资料和本次要求放进右侧助手输入框（尚未发送）。`
        : '已把本次要求放进右侧助手输入框（尚未发送）。',
    )
  }

  return (
    <section className="cap-bar" aria-label={`能力员工：${employee.name}`} data-capability-workbar={pageId}>
      <div className="cap-bar__head">
        <div className="cap-bar__who">
          <span className="cap-bar__badge">能力员工</span>
          <strong>{employee.name}</strong>
          <span className="cap-bar__duty">{employee.duty}</span>
        </div>
        <div className="cap-bar__links">
          <Link to="/workbench/team" className="cap-bar__link">
            我的团队
          </Link>
          <Link to="/workbench/panels" className="cap-bar__link">
            我的面板
          </Link>
          <button
            type="button"
            className="cap-bar__link cap-bar__link--btn"
            onClick={() => void load()}
            aria-label="刷新我的资料"
          >
            {loading ? (
              <LoaderCircle size={13} className="cap-bar__spin" aria-hidden="true" />
            ) : (
              <RefreshCw size={13} aria-hidden="true" />
            )}
            刷新资料
          </button>
        </div>
      </div>

      {loadError ? (
        <p className="cap-bar__error" role="alert">
          {loadError}
        </p>
      ) : null}

      <div className="cap-bar__controls">
        <label className="cap-bar__field" htmlFor="cap-bar-project">
          <span>项目</span>
          <select
            id="cap-bar-project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            disabled={projects.length === 0}
          >
            {projects.length === 0 ? <option value="">暂无项目</option> : null}
            {projects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="cap-bar__field" htmlFor="cap-bar-product">
          <span>产品</span>
          <select
            id="cap-bar-product"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            disabled={products.length === 0}
          >
            {products.length === 0 ? <option value="">暂无产品</option> : null}
            {products.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="cap-bar__field" htmlFor="cap-bar-persona">
          <span>人设</span>
          <select
            id="cap-bar-persona"
            value={personaId}
            onChange={(event) => setPersonaId(event.target.value)}
            disabled={personas.length === 0}
          >
            {personas.length === 0 ? <option value="">暂无人设</option> : null}
            {personas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="cap-bar__docs" role="group" aria-label="选择要交给能力员工的真实资料">
        <span className="cap-bar__docs-label">
          <BookOpen size={13} aria-hidden="true" /> 我的资料（已选 {chosenDocs.length} / {documents.length}）
        </span>
        {documents.length === 0 ? (
          <span className="cap-bar__hint">
            {loading ? '正在读取我的资料…' : '当前项目还没有可用资料，可到「我的知识库 / 我的项目」里新建。'}
          </span>
        ) : (
          <ul className="cap-bar__doc-list">
            {documents.map((doc) => {
              const checked = selectedDocIds.includes(doc.id)
              return (
                <li key={doc.id}>
                  <label className={`cap-bar__doc${checked ? ' is-checked' : ''}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleDoc(doc.id)} />
                    <span className="cap-bar__doc-title">{doc.title}</span>
                    <span className="cap-bar__doc-meta">
                      {docScopeLabel(doc, projects)} · v{doc.revision}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="cap-bar__compose">
        <label className="cap-bar__field cap-bar__field--grow" htmlFor="cap-bar-requirement">
          <span>本次要求</span>
          <input
            id="cap-bar-requirement"
            type="text"
            value={requirement}
            onChange={(event) => {
              setRequirement(event.target.value)
              setNotice(null)
            }}
            placeholder={`例如：用选中的资料出一版，缺什么先列出来让我确认`}
          />
        </label>
        <button
          type="button"
          className="cap-bar__submit"
          onClick={handleHandoff}
          disabled={!canHandoff}
          aria-label={`把所选资料交给能力员工「${employee.name}」，放入右侧助手草稿`}
        >
          <ArrowUpRight size={14} aria-hidden="true" />
          交给能力员工（放入右侧助手草稿，不自动发送）
        </button>
      </div>

      {notice ? (
        <p className="cap-bar__notice" role="status" aria-live="polite">
          {notice}
        </p>
      ) : null}
    </section>
  )
}

export default CapabilityWorkbar