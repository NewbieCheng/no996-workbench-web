import type { ReactNode } from 'react'
import { StudioFormField } from '../../shared/studio-ui.tsx'
import { ADVANTAGE_FIELDS, AUDIENCE_FIELDS, REDLINE_FIELDS } from '../options.ts'
import type { PersonaProfile } from '../types.ts'

export function FieldShell({
  label,
  hint,
  required,
  error,
  children,
}: {
  readonly id: string
  readonly label: string
  readonly hint?: string
  readonly required?: boolean
  readonly error?: string
  readonly children: ReactNode
}) {
  return (
    <StudioFormField
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={`persona-field-row${error ? ' is-invalid' : ''}`}
    >
      {children}
    </StudioFormField>
  )
}

export function FieldList({ fields }: { readonly fields: ReadonlyArray<{ label: string; value: string }> }) {
  return (
    <dl className="persona-select-fields">
      {fields.map((field) => (
        <div key={field.label}>
          <dt>{field.label}</dt>
          <dd>{field.value.trim() || '待生成 / 待补充'}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ContextDetails({ draft }: { readonly draft: PersonaProfile }) {
  const advantages = ADVANTAGE_FIELDS.map((label) => ({
    label,
    value: label === '真实优势' ? draft.strengths || draft.cases : draft.differentiation,
  }))
  const audience = AUDIENCE_FIELDS.map((label) => ({
    label,
    value:
      label === '核心客户'
        ? draft.audiences || draft.targetClients
        : label === '三大痛点'
          ? draft.clientPainPoints
          : label === '典型场景'
            ? draft.clientSituations
            : label === '购买动机'
              ? draft.desiredImage
              : draft.delivery,
  }))
  const redlines = REDLINE_FIELDS.map((label) => ({
    label,
    value:
      label === '人设红线'
        ? draft.personaRedlines
        : label === '内容红线'
          ? draft.contentRedlines
          : draft.styleRedlines || draft.taboos,
  }))
  return (
    <details className="persona-select-context">
      <summary>查看人物优势、人群与表达红线</summary>
      <div className="persona-select-context__body">
        <section>
          <h3>人物优势</h3>
          <FieldList fields={advantages} />
        </section>
        <section>
          <h3>目标人群与需求</h3>
          <FieldList fields={audience} />
        </section>
        <section>
          <h3>表达红线</h3>
          <FieldList fields={redlines} />
        </section>
      </div>
    </details>
  )
}
