/** Official DSH slot registration + right-sidebar service wiring for the knowledge client.
 * Kept separate from the panel composition: components are injected by the entry
 * so the slot module never imports the entry and cannot form a cycle. */
import { acquireSharedStyle } from '../../../../../shared/workbench-ui/client/ui'
import css from '../styles.css'
import onboardingCss from '../onboarding.css'
import panelCss from '../panel.css'
import { NO_SESSION_SPLIT_MESSAGE, PANEL_CONTENT_KEY, PANEL_KEY, PANEL_KIND, PANEL_TAB_ID, READER_CONTENT_KEY, READER_KIND, READER_TAB_ID } from './constants'
import { friendlySplitOpenError, recordPendingSplitFeedback, setSidebarService, sidebarRuntime, waitForSidebarSession, waitSidebarDelay, waitSidebarFrame } from './sidebar-runtime'

export interface KnowledgeSlotComponents {
  KnowledgePanel: any
  KnowledgeGlyph: any
  KnowledgeSummary: any
  KnowledgePanelTab: any
  KnowledgeComposerButton: any
  KnowledgeSourcesTail: any
  ReaderTab: any
  ReaderTabTitle: any
}

export function createApply(components: KnowledgeSlotComponents) {
  const { KnowledgePanel, KnowledgeGlyph, KnowledgeSummary, KnowledgePanelTab, KnowledgeComposerButton, KnowledgeSourcesTail, ReaderTab, ReaderTabTitle } = components

  return function apply(ctx: any) {
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const releaseShared = acquireSharedStyle()
    const style = document.createElement('style')
    style.setAttribute('data-plugin', 'no996-workbench-knowledge')
    style.textContent = `${css}\n${onboardingCss}\n${panelCss}`
    document.head.appendChild(style)
    return () => { style.remove(); releaseShared() }
  }, 'workbench-knowledge: scoped styles')

  const openReaderInSidebar = async (rel: string): Promise<void> => {
    const service = sidebarRuntime.service
    if (!service || typeof service.openContent !== 'function') {
      throw new Error('当前界面暂不支持右侧栏分屏阅读。')
    }
    const open = () => service.openContent(READER_KIND, { rel }, { key: READER_CONTENT_KEY })
    let mountedSession: any = undefined
    try { mountedSession = service.mounted?.getSnapshot?.() } catch { mountedSession = undefined }
    if (mountedSession) {
      try {
        open()
        return
      } catch (e) {
        throw new Error(friendlySplitOpenError(e))
      }
    }
    try { ctx.layout?.selectPanel?.(null) } catch { /* ignore */ }
    const hasSession = await waitForSidebarSession(service)
    if (!hasSession) {
      recordPendingSplitFeedback(NO_SESSION_SPLIT_MESSAGE)
      try { ctx.layout?.selectPanel?.(PANEL_KEY) } catch { /* ignore */ }
      throw new Error(NO_SESSION_SPLIT_MESSAGE)
    }
    let lastError: unknown = null
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        await waitSidebarFrame()
        if (!sidebarRuntime.service || sidebarRuntime.service !== service) {
          throw new Error('当前界面暂不支持右侧栏分屏阅读。')
        }
        open()
        return
      } catch (e) {
        lastError = e
        if (attempt < 4) await waitSidebarDelay(120)
      }
    }
    const message = friendlySplitOpenError(lastError)
    recordPendingSplitFeedback(message)
    try { ctx.layout?.selectPanel?.(PANEL_KEY) } catch { /* ignore */ }
    throw new Error(message)
  }

  ctx.effect(() => {
    return () => {
      for (const cancel of [...sidebarRuntime.pending]) {
        try { cancel() } catch { /* ignore */ }
      }
      sidebarRuntime.pending.clear()
      const service = sidebarRuntime.service
      if (!service) return
      try {
        const tabs = service.openTabs?.getSnapshot?.() ?? []
        for (const tab of tabs) {
          if (!tab || tab.kind !== READER_KIND) continue
          try { service.closeIn?.(tab.sessionId, tab.tabId) } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
      setSidebarService(null)
    }
  }, 'workbench-knowledge: right sidebar reader cleanup')

  const pickDirectory = async (): Promise<string | null> => {
    try {
      const ws = (typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : null) ?? ctx.uiWorkspace ?? null
      if (ws && typeof ws.pickDirectory === 'function') {
        const picked = await ws.pickDirectory()
        return typeof picked === 'string' && picked.trim() ? picked : null
      }
    } catch { /* fall back to manual path input */ }
    return null
  }

  const openPanelInRightBar = (): boolean => {
    const service = sidebarRuntime.service
    try {
      if (service && typeof service.openContent === 'function' && service.mounted?.getSnapshot?.()) {
        service.openContent(PANEL_KIND, {}, { key: PANEL_CONTENT_KEY })
        return true
      }
    } catch { /* retry after returning to the conversation below */ }
    return false
  }

  const openConversationPanel = (): boolean => {
    if (openPanelInRightBar()) return true
    // No native right-sidebar session surface is mounted (for example on the
    // workbench home). Callers such as the composer button fall back to a
    // shared SideSheet drawer instead of jumping away from the conversation.
    return false
  }

  const Panel = () => (
    <KnowledgePanel
      layout={ctx.layout}
      openInSidebar={openReaderInSidebar}
      pickDirectory={pickDirectory}
      openConversationPanel={openConversationPanel}
    />
  )
  const Sidebar = (props: any) => (
    <KnowledgeSummary
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      presentation={props?.presentation}
      openPanel={openConversationPanel}
      layout={ctx.layout}
    />
  )
  const PanelTab = (props: any) => (
    <KnowledgePanelTab
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      layout={ctx.layout}
      pickDirectory={pickDirectory}
    />
  )
  const ComposerButton = (props: any) => (
    <KnowledgeComposerButton
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      openPanel={openConversationPanel}
      pickDirectory={pickDirectory}
      layout={ctx.layout}
    />
  )
  const SourcesTail = (props: any) => (
    <KnowledgeSourcesTail
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      turn={props?.turn}
    />
  )

  ctx.inject(['sidebarRight', 'sidebarRightTabs'], (scope: any) => {
    setSidebarService(scope.sidebarRight)
    scope.effect(() => () => {
      if (sidebarRuntime.service === scope.sidebarRight) setSidebarService(null)
    }, 'workbench-knowledge: right sidebar service presence')
    scope.effect(
      () => scope.sidebarRightTabs.register({
        id: READER_TAB_ID,
        kind: READER_KIND,
        title: () => '知识库',
        keepMounted: true,
      }),
      'workbench-knowledge: right sidebar reader type',
    )
    scope.effect(
      () => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({ name: 'sidebar.right.pane.tab', key: READER_TAB_ID }, ReaderTab)),
      'workbench-knowledge: right sidebar reader body',
    )
    scope.effect(
      () => scope.slots.inject('sidebar.right.pane.tab.title', () => scope.slots.register({ name: 'sidebar.right.pane.tab.title', key: READER_TAB_ID }, ReaderTabTitle)),
      'workbench-knowledge: right sidebar reader title',
    )
    scope.effect(
      () => scope.sidebarRightTabs.register({
        id: PANEL_TAB_ID,
        kind: PANEL_KIND,
        title: () => '知识库',
        keepMounted: false,
      }),
      'workbench-knowledge: right sidebar panel type',
    )
    scope.effect(
      () => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({ name: 'sidebar.right.pane.tab', key: PANEL_TAB_ID }, PanelTab)),
      'workbench-knowledge: right sidebar panel body',
    )
  })

  ctx.effect(
    () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_KEY }, Panel)),
    'workbench-knowledge: main panel',
  )
  ctx.effect(
    () => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_KEY, order: 45, label: () => '知识库' }, KnowledgeGlyph)),
    'workbench-knowledge: sidebar entry',
  )
  ctx.effect(
    () => ctx.slots.inject('conversation.session.panel.section', () =>
      ctx.slots.register({ name: 'conversation.session.panel.section', id: 'no996.knowledge.summary', order: 60, label: () => '知识库' }, Sidebar),
    ),
    'workbench-knowledge: conversation sidebar summary',
  )
  ctx.effect(
    () => ctx.slots.inject('conversation.input.right', () =>
      ctx.slots.register({ name: 'conversation.input.right', id: 'no996.knowledge.toggle', order: 81, label: () => '知识库' }, ComposerButton),
    ),
    'workbench-knowledge: composer knowledge toggle',
  )
  ctx.effect(
    () => ctx.slots.inject('conversation.chat.turnTail', () =>
      ctx.slots.register({ name: 'conversation.chat.turnTail', id: 'no996.knowledge.sources', order: 85, label: () => '知识来源' }, SourcesTail),
    ),
    'workbench-knowledge: turn knowledge sources',
  )
}
}
