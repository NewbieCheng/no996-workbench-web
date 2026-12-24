/**
 * Shared UI building blocks for the restored content studios.
 *
 * Purely presentational, local-only components: no network, persistence or
 * official conversation/composer primitives are replaced here. Every visual
 * class is namespaced with `ns-ui-` and styled in `shared/restored.css`.
 */
import type * as React from 'react'
import { Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'

function joinClassNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ')
}

function renderDefaultCell<T>(row: T, key: string): React.ReactNode {
  const value = (row as unknown as Record<string, unknown>)[key]
  if (value == null || value === '') return '—'
  if (typeof value === 'string' || typeof value === 'number') return value
  if (typeof value === 'boolean') return value ? '是' : '否'
  return String(value)
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      'button, a, input, select, textarea, label, [role="button"], [role="checkbox"], [role="switch"], [contenteditable="true"]',
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Data table                                                          */
/* ------------------------------------------------------------------ */

export function StudioDataTable<T>(props: {
  columns: readonly {
    key: string
    label: string
    width?: string
    align?: 'left' | 'center' | 'right'
    render?: (row: T) => React.ReactNode
  }[]
  rows: readonly T[]
  rowKey: (row: T) => string
  emptyText?: string
  selectedKey?: string
  onRowClick?: (row: T) => void
  actions?: (row: T) => React.ReactNode
  className?: string
}): React.ReactElement {
  const {
    columns,
    rows,
    rowKey,
    emptyText = '暂无数据',
    selectedKey,
    onRowClick,
    actions,
    className,
  } = props
  const columnCount = columns.length + (actions ? 1 : 0)

  return (
    <div className={joinClassNames('ns-ui-table', className)} data-ns-ui="table">
      <div className="ns-ui-table__scroll">
        <table className="ns-ui-table__table">
          <thead className="ns-ui-table__head">
            <tr className="ns-ui-table__row ns-ui-table__row--head">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className="ns-ui-table__cell ns-ui-table__cell--head"
                  style={{ width: column.width, textAlign: column.align ?? 'left' }}
                >
                  {column.label}
                </th>
              ))}
              {actions ? (
                <th
                  scope="col"
                  className="ns-ui-table__cell ns-ui-table__cell--head ns-ui-table__cell--actions"
                >
                  操作
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="ns-ui-table__body">
            {rows.length === 0 ? (
              <tr className="ns-ui-table__row ns-ui-table__row--empty">
                <td
                  colSpan={Math.max(columnCount, 1)}
                  className="ns-ui-table__cell ns-ui-table__empty"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const key = rowKey(row)
                const selected = selectedKey !== undefined && selectedKey === key
                return (
                  <tr
                    key={key}
                    className={joinClassNames(
                      'ns-ui-table__row',
                      selected && 'is-selected ns-ui-table__row--selected',
                      onRowClick && 'is-clickable ns-ui-table__row--clickable',
                    )}
                    data-selected={selected ? '' : undefined}
                    aria-selected={selected || undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={
                      onRowClick
                        ? (event) => {
                            if (!isInteractiveTarget(event.target)) onRowClick(row)
                          }
                        : undefined
                    }
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            if (event.target !== event.currentTarget) return
                            if (event.key !== 'Enter' && event.key !== ' ') return
                            event.preventDefault()
                            onRowClick(row)
                          }
                        : undefined
                    }
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className="ns-ui-table__cell"
                        style={{ textAlign: column.align ?? 'left' }}
                      >
                        {column.render ? column.render(row) : renderDefaultCell(row, column.key)}
                      </td>
                    ))}
                    {actions ? (
                      <td
                        className="ns-ui-table__cell ns-ui-table__cell--actions"
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        {actions(row)}
                      </td>
                    ) : null}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Form field                                                          */
/* ------------------------------------------------------------------ */

export function StudioFormField(props: {
  label: string
  required?: boolean
  hint?: string
  error?: string
  children: React.ReactNode
  className?: string
}): React.ReactElement {
  const { label, required = false, hint, error, children, className } = props

  return (
    <div
      className={joinClassNames('ns-ui-form-field', error && 'ns-ui-form-field--error has-error', className)}
      data-invalid={error ? '' : undefined}
    >
      <div className="ns-ui-form-field__labelRow">
        <label className="ns-ui-form-field__label">
          {label}
          {required ? (
            <span className="ns-ui-form-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      </div>
      <div className="ns-ui-form-field__control">{children}</div>
      {error ? (
        <p className="ns-ui-form-field__error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="ns-ui-form-field__hint">{hint}</p>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Action bar                                                          */
/* ------------------------------------------------------------------ */

export function StudioActionBar(props: {
  children: React.ReactNode
  className?: string
}): React.ReactElement {
  const { children, className } = props
  return (
    <div className={joinClassNames('ns-ui-action-bar', className)} data-ns-ui="action-bar">
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Close button                                                        */
/* ------------------------------------------------------------------ */

export function StudioCloseButton(props: {
  onClick: () => void
  label?: string
  className?: string
}): React.ReactElement {
  const { onClick, label = '关闭', className } = props
  return (
    <Pressable
      className={joinClassNames('ns-ui-close', className)}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <span aria-hidden="true">×</span>
    </Pressable>
  )
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export function StudioSection(props: {
  title: string
  subtitle?: string
  badge?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
}): React.ReactElement {
  const { title, subtitle, badge, actions, children, className } = props
  const hasBadge = badge !== undefined && badge !== null && badge !== false

  return (
    <section className={joinClassNames('ns-ui-section', className)} data-ns-ui="section">
      <header className="ns-ui-section__head">
        <div className="ns-ui-section__heading">
          <div className="ns-ui-section__titleRow">
            <h2 className="ns-ui-section__title">{title}</h2>
            {hasBadge ? <span className="ns-ui-section__badge">{badge}</span> : null}
          </div>
          {subtitle ? <p className="ns-ui-section__subtitle">{subtitle}</p> : null}
        </div>
        {actions ? <div className="ns-ui-section__actions">{actions}</div> : null}
      </header>
      <div className="ns-ui-section__body">{children}</div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Steps                                                               */
/* ------------------------------------------------------------------ */

export function StudioSteps(props: {
  steps: readonly string[]
  active: number
  onSelect?: (index: number) => void
}): React.ReactElement {
  const { steps, active, onSelect } = props

  return (
    <div className="ns-ui-steps" role="group" aria-label="步骤" data-ns-ui="steps">
      {steps.map((step, index) => {
        const isActive = index === active
        const isDone = index < active
        const itemClassName = joinClassNames(
          'ns-ui-steps__item',
          isActive && 'ns-ui-steps__item--active',
          isDone && 'ns-ui-steps__item--done',
        )
        const state = isActive ? 'active' : isDone ? 'done' : 'upcoming'
        const content = (
          <>
            <span className="ns-ui-steps__index" aria-hidden="true">
              {isDone ? '✓' : index + 1}
            </span>
            <span className="ns-ui-steps__label">{step}</span>
          </>
        )
        if (onSelect) {
          return (
            <Pressable
              key={`${index}-${step}`}
              className={itemClassName}
              data-state={state}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => onSelect(index)}
            >
              {content}
            </Pressable>
          )
        }
        return (
          <div
            key={`${index}-${step}`}
            className={itemClassName}
            data-state={state}
            aria-current={isActive ? 'step' : undefined}
          >
            {content}
          </div>
        )
      })}
    </div>
  )
}
