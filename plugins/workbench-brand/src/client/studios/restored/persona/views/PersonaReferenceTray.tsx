/**
 * Controlled reference tray for context persona/product/materials. Missing
 * references stay visible with an unavailable reason; every row can be
 * removed and each kind can be reselected from the current authorized context.
 */
import { X } from 'lucide-react'
import { IconButton, Select } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  PERSONA_REFERENCE_KIND_LABELS,
  type PersonaReferenceKind,
  type PersonaReferenceLike,
  type PersonaReferenceRow,
} from '../references.ts'

function optionList(
  placeholder: string,
  refs: readonly PersonaReferenceLike[],
  selectedIds: readonly string[],
): { readonly value: string; readonly label: string }[] {
  return [
    { value: '', label: placeholder },
    ...refs
      .filter((ref) => !selectedIds.includes(ref.id))
      .map((ref) => ({
        value: ref.id,
        label: ref.version ? `${ref.label} · ${ref.version}` : ref.label,
      })),
  ]
}

export function PersonaReferenceTray(props: {
  readonly rows: readonly PersonaReferenceRow[]
  readonly personaRefId: string
  readonly productRefId: string
  readonly materialIds: readonly string[]
  readonly personas: readonly PersonaReferenceLike[]
  readonly products: readonly PersonaReferenceLike[]
  readonly materials: readonly PersonaReferenceLike[]
  readonly onRemove: (kind: PersonaReferenceKind, id: string) => void
  readonly onSelect: (kind: PersonaReferenceKind, id: string) => void
}) {
  const {
    rows, personaRefId, productRefId, materialIds, personas, products, materials, onRemove, onSelect,
  } = props
  const unavailable = rows.filter((row) => row.status === 'unavailable')
  const selectedPersonaAvailable = rows.some((row) => row.kind === 'persona' && row.status === 'available')
  const selectedProductAvailable = rows.some((row) => row.kind === 'product' && row.status === 'available')
  const personaOptions = [
    {
      value: '',
      label: personas.length === 0
        ? '当前没有可用人设'
        : selectedPersonaAvailable ? '保持当前人设…' : '选择可用人设…',
    },
    ...personas.map((ref) => ({
      value: ref.id,
      label: ref.version ? `${ref.label} · ${ref.version}` : ref.label,
    })),
  ]
  const productOptions = [
    {
      value: '',
      label: products.length === 0
        ? '当前没有可用产品'
        : selectedProductAvailable ? '保持当前产品…' : '选择可用产品…',
    },
    ...products.map((ref) => ({
      value: ref.id,
      label: ref.version ? `${ref.label} · ${ref.version}` : ref.label,
    })),
  ]
  const availableMaterialCount = materials.filter((ref) => !materialIds.includes(ref.id)).length
  const materialOptions = optionList(
    materials.length === 0
      ? '当前没有可用资料'
      : (availableMaterialCount === 0 ? '已选用全部可用资料' : '添加可用资料…'),
    materials,
    materialIds,
  )
  return (
    <section className="persona-refs" aria-label="人设引用与资料" data-persona-references="">
      <header className="persona-refs__head">
        <strong>引用</strong>
        <span className="persona-refs__meta" data-persona-reference-count={rows.length}>
          {rows.length === 0 ? '未选用' : `${rows.length} 项`}
          {unavailable.length > 0 ? ` · ${unavailable.length} 项不可用` : ''}
        </span>
      </header>
      {rows.length === 0 ? (
        <p className="persona-refs__empty">尚未选用人设、产品或资料；不会自动附带，也不会自动选用第一条。</p>
      ) : (
        <ul className="persona-refs__list">
          {rows.map((row) => (
            <li
              key={`${row.kind}:${row.id}`}
              className={`persona-refs__row is-${row.status}`}
              data-persona-reference-kind={row.kind}
              data-persona-reference-id={row.id}
              data-persona-reference-status={row.status}
            >
              <span className="persona-refs__kind">{PERSONA_REFERENCE_KIND_LABELS[row.kind]}</span>
              <span className="persona-refs__name">{row.label}</span>
              {row.version ? <span className="persona-refs__version">{row.version}</span> : null}
              <span className="persona-refs__status">{row.status === 'available' ? '可用' : '不可用'}</span>
              <IconButton
                label={`移除引用：${PERSONA_REFERENCE_KIND_LABELS[row.kind]} ${row.label}`}
                icon={<X size={13} aria-hidden="true" />}
                size="sm"
                onClick={() => onRemove(row.kind, row.id)}
                data-persona-reference-remove={`${row.kind}:${row.id}`}
              />
              {row.reason ? <p className="persona-refs__reason">{row.reason}</p> : null}
            </li>
          ))}
        </ul>
      )}
      {unavailable.length > 0 ? (
        <p className="persona-refs__alert" role="alert" data-persona-reference-alert="">
          有不可用引用：请逐项移除或重选后再执行 AI；当前草稿不会被自动改写。
        </p>
      ) : null}
      <details className="persona-refs__picker">
        <summary>重选或添加引用</summary>
        <div className="persona-refs__pickerGrid">
          <Select
            id="persona-ref-persona"
            label="人设引用"
            variant="field"
            size="sm"
            ariaLabel="重选人设引用"
            value={personaRefId && selectedPersonaAvailable ? personaRefId : ''}
            options={personaOptions}
            onChange={(value) => {
              if (value) onSelect('persona', value)
            }}
          />
          <Select
            id="persona-ref-product"
            label="产品引用"
            variant="field"
            size="sm"
            ariaLabel="重选产品引用"
            value={productRefId && selectedProductAvailable ? productRefId : ''}
            options={productOptions}
            onChange={(value) => {
              if (value) onSelect('product', value)
            }}
          />
          <Select
            id="persona-ref-material"
            label="资料引用"
            variant="field"
            size="sm"
            ariaLabel="添加资料引用"
            value=""
            options={materialOptions}
            onChange={(value) => {
              if (value) onSelect('material', value)
            }}
          />
        </div>
      </details>
    </section>
  )
}
