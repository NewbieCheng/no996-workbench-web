/**
 * 本地全屏提词器：滚动计时、键盘快捷键与退出清理都在本组件内。
 *
 * 不改用普通弹窗层：提词器需要自己的计时器、滚动容器与 Home / Space / Esc
 * 快捷键语义。
 */
import { useEffect, useRef, useState } from 'react'
import { Button, Input } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Icon } from './icons.tsx'
import type { PrompterItem, ScriptMode } from './types.ts'

export function TeleprompterOverlay({
  mode,
  product,
  items,
  onClose,
}: {
  readonly mode: ScriptMode
  readonly product: string
  readonly items: readonly PrompterItem[]
  readonly onClose: () => void
}) {
  const [speed, setSpeed] = useState(2)
  const [fontSize, setFontSize] = useState(40)
  const [playing, setPlaying] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)
  const restoreScrollRef = useRef({ x: 0, y: 0 })
  const isVideo = mode === 'video'

  useEffect(() => {
    if (typeof window === 'undefined') return
    setReduceMotion(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true)
  }, [])

  useEffect(() => {
    if (!isVideo || typeof document === 'undefined') return undefined
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    restoreScrollRef.current = { x: window.scrollX, y: window.scrollY }
    return () => {
      const target = restoreFocusRef.current
      if (target?.isConnected) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          target.focus()
        }
      }
      try {
        window.scrollTo(restoreScrollRef.current.x, restoreScrollRef.current.y)
      } catch {
        // Scroll restoration is best-effort on older hosts.
      }
    }
  }, [isVideo])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(event: globalThis.KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const tag = target?.tagName ?? ''
      const interactive = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || target?.isContentEditable === true
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === ' ' && !interactive) {
        event.preventDefault()
        if (reduceMotion) return
        setPlaying((value) => !value)
        return
      }
      if (event.key === 'Home') {
        stageRef.current?.scrollTo({ top: 0 })
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose, reduceMotion])

  useEffect(() => {
    if (!playing || reduceMotion || typeof window === 'undefined') return undefined
    const timer = window.setInterval(() => {
      const el = stageRef.current
      if (el) el.scrollTop += speed
    }, 30)
    return () => window.clearInterval(timer)
  }, [playing, speed, reduceMotion])

  return (
    <div className="slr-prompter" role="dialog" aria-modal="true" aria-label="全屏提词器">
      <div className="slr-prompter__bar">
        <div className="slr-prompter__brand">
          <span className="slr-prompter__badge">{isVideo ? '视频分镜' : '直播控场'}</span>
          <strong className="slr-prompter__title">
            {product.trim() || '未命名主题'}
            <span className="slr-prompter__sub"> · 全屏提词器</span>
          </strong>
        </div>
        <div className="slr-prompter__controls">
          <label className="slr-prompter__control" title="调整自动滚屏速度">
            <span className="slr-prompter__control-label">速度</span>
            <Input
              type="range"
              min={1}
              max={8}
              step={1}
              value={speed}
              aria-label="滚屏速度"
              containerClassName="slr-control"
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
            <span className="slr-prompter__val">{speed}x</span>
          </label>
          <label className="slr-prompter__control" title="调整提词正文字号">
            <span className="slr-prompter__control-label">字号</span>
            <Input
              type="range"
              min={24}
              max={64}
              step={2}
              value={fontSize}
              aria-label="提词字号"
              containerClassName="slr-control"
              onChange={(event) => setFontSize(Number(event.target.value))}
            />
            <span className="slr-prompter__val">{fontSize}px</span>
          </label>
        </div>
        <div className="slr-prompter__actions">
          <Button
            className={`slr-prompter__btn-play${playing ? ' is-playing' : ''}`}
            aria-pressed={playing}
            disabled={reduceMotion}
            title="快捷键：空格键"
            onClick={() => setPlaying((value) => !value)}
          >
            <Icon name={playing ? 'pause' : 'play'} size={13} />
            <span>{reduceMotion ? '已停用滚动' : playing ? '暂停' : '开始提词'}</span>
          </Button>
          <Button
            className="slr-prompter__btn-ghost"
            title="回到开头（Home）"
            onClick={() => stageRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <Icon name="refresh" size={13} />
            <span>回到开头</span>
          </Button>
          <Button
            className="slr-prompter__btn-close"
            aria-label="关闭提词器"
            title="退出提词（Esc）"
            onClick={onClose}
          >
            <Icon name="close" size={14} />
            <span>关闭</span>
            <kbd className="slr-prompter__kbd">Esc</kbd>
          </Button>
        </div>
      </div>
      <div className="slr-prompter__stage" ref={stageRef}>
        <div className="slr-prompter__text" style={{ fontSize }}>
          {items.map((item, index) => (
            <div key={item.id} className="slr-prompter__segment">
              <div className="slr-prompter__seg-header" style={{ fontSize: Math.max(14, fontSize * 0.38) }}>
                <span className="slr-prompter__seg-no">#{String(index + 1).padStart(2, '0')}</span>
                <span className="slr-prompter__seg-name">{item.name.trim() || '未命名'}</span>
                {!isVideo && item.purpose.trim() ? (
                  <span className="slr-prompter__seg-purpose">· {item.purpose.trim()}</span>
                ) : null}
              </div>
              <div className="slr-prompter__seg-spoken">{item.spoken.trim() || '（未填写口播）'}</div>
              {!isVideo && item.aside.trim() ? (
                <div className="slr-prompter__seg-aside" style={{ fontSize: Math.max(12, fontSize * 0.32) }}>
                  <span className="slr-prompter__aside-tag">{isVideo ? '画面：' : '互动与动作：'}</span>
                  <span>{item.aside.trim()}</span>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      <div className="slr-prompter__foot">
        <div className="slr-prompter__shortcuts">
          <span>
            <kbd className="slr-prompter__kbd">空格键</kbd> 播放/暂停
          </span>
          <span>
            <kbd className="slr-prompter__kbd">Esc</kbd> 退出提词
          </span>
          <span>
            <kbd className="slr-prompter__kbd">Home</kbd> 回到开头
          </span>
        </div>
        <div className="slr-prompter__meta-info">共 {items.length} 个分段 · 当前稿</div>
      </div>
    </div>
  )
}
