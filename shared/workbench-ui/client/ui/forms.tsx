/**
 * Form controls for workbench-ui: SearchField, Input, TextArea and the
 * controlled Checkbox. These wrap native inputs inside the shared styled
 * shell while keeping label/aria wiring identical.
 */
import {
  forwardRef,
  useId,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import {
  IconCloseOutlineRegular,
  IconSearchOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import * as DshPrimitives from '@deepseek-ai/dsh-client-ui-primitives'
import type { DataAttrs } from './config.ts'

function useFieldId(id?: string) {
  const auto = useId()
  return id ?? auto
}

export const SearchField = forwardRef<HTMLInputElement, {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel: string
  inputData?: DataAttrs
  className?: string
  inputClassName?: string
  disabled?: boolean
  onSubmit?: () => void
  allowClear?: boolean
  clearLabel?: string
  autoFocus?: boolean
  size?: 'md' | 'sm'
  fullWidth?: boolean
}>(function SearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  inputData,
  className = '',
  inputClassName = '',
  disabled = false,
  onSubmit,
  allowClear = true,
  clearLabel = '清除搜索',
  autoFocus = false,
  size = 'md',
  fullWidth = false,
}, ref) {
  return (
    <div className={`wb-search ${size === 'sm' ? 'wb-search--sm' : ''} ${fullWidth ? 'wb-search--full' : ''} ${className}`.trim()}>
      <IconSearchOutlineRegular size={16} className="wb-search__icon" aria-hidden="true" />
      <input
        ref={ref}
        className={`wb-search__input ${inputClassName}`.trim()}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && onSubmit) {
            event.preventDefault()
            onSubmit()
          }
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        disabled={disabled}
        autoFocus={autoFocus}
        spellCheck={false}
        {...(inputData ?? {})}
      />
      {allowClear && value ? (
        <button type="button" className="wb-search__clear" aria-label={clearLabel} onClick={() => onChange('')}>
          <IconCloseOutlineRegular size={13} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
})

export type WbInputProps = {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  icon?: ReactNode
  containerClassName?: string
  inputClassName?: string
} & InputHTMLAttributes<HTMLInputElement>

export const Input = forwardRef<HTMLInputElement, WbInputProps>(function Input({
  label,
  hint,
  error,
  icon,
  id,
  className = '',
  containerClassName = '',
  inputClassName = '',
  ...rest
}, ref) {
  const inputId = useFieldId(id)
  return (
    <div className={`wb-field ${error ? 'has-error' : ''} ${containerClassName}`.trim()}>
      {label ? <label className="wb-field__label" htmlFor={inputId}>{label}</label> : null}
      <div className={`wb-input ${className}`.trim()}>
        {icon ? <span className="wb-input__icon" aria-hidden="true">{icon}</span> : null}
        <input ref={ref} id={inputId} className={`wb-input__el ${inputClassName}`.trim()} {...rest} />
      </div>
      {hint ? <p className="wb-field__hint">{hint}</p> : null}
      {error ? <p className="wb-field__error" role="alert">{error}</p> : null}
    </div>
  )
})

export type WbTextAreaProps = {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  containerClassName?: string
  textareaClassName?: string
} & TextareaHTMLAttributes<HTMLTextAreaElement>

export const TextArea = forwardRef<HTMLTextAreaElement, WbTextAreaProps>(function TextArea({
  label,
  hint,
  error,
  id,
  className = '',
  containerClassName = '',
  textareaClassName = '',
  ...rest
}, ref) {
  const inputId = useFieldId(id)
  return (
    <div className={`wb-field ${error ? 'has-error' : ''} ${containerClassName}`.trim()}>
      {label ? <label className="wb-field__label" htmlFor={inputId}>{label}</label> : null}
      <div className={`wb-textarea ${className}`.trim()}>
        <textarea ref={ref} id={inputId} className={textareaClassName || undefined} {...rest} />
      </div>
      {hint ? <p className="wb-field__hint">{hint}</p> : null}
      {error ? <p className="wb-field__error" role="alert">{error}</p> : null}
    </div>
  )
})

export type WbCheckboxProps = {
  /** Controlled checked state. */
  checked: boolean
  /** Fires with the next boolean state; never emits a raw ChangeEvent. */
  onChange: (checked: boolean) => void
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  className?: string
  containerClassName?: string
  inputClassName?: string
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'checked' | 'defaultChecked' | 'onChange' | 'children'
>

export const Checkbox = forwardRef<HTMLInputElement, WbCheckboxProps>(function Checkbox({
  checked,
  onChange,
  label,
  hint,
  error,
  id,
  disabled = false,
  className = '',
  containerClassName = '',
  inputClassName = '',
  ...rest
}, ref) {
  const checkboxId = useFieldId(id)
  const hintId = hint ? `${checkboxId}-hint` : undefined
  const errorId = error ? `${checkboxId}-error` : undefined
  const { 'aria-describedby': ariaDescribedBy, 'aria-invalid': ariaInvalid, ...inputRest } = rest
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className={`wb-field wb-checkbox-field ${error ? 'has-error' : ''} ${containerClassName}`.trim()}>
      <label
        className={['wb-checkbox', disabled ? 'is-disabled' : '', className].filter(Boolean).join(' ')}
        htmlFor={checkboxId}
      >
        <input
          {...inputRest}
          ref={ref}
          id={checkboxId}
          type="checkbox"
          className={`wb-checkbox__input ${inputClassName}`.trim()}
          checked={checked}
          disabled={disabled}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.currentTarget.checked)}
          aria-describedby={describedBy}
          aria-invalid={ariaInvalid ?? (error ? true : undefined)}
        />
        {label !== undefined && label !== null ? <span className="wb-checkbox__label">{label}</span> : null}
      </label>
      {hint ? <p id={hintId} className="wb-field__hint">{hint}</p> : null}
      {error ? <p id={errorId} className="wb-field__error" role="alert">{error}</p> : null}
    </div>
  )
})

export interface WbCheckboxGroupOption {
  value: string
  label: ReactNode
  hint?: ReactNode
  disabled?: boolean
}

export type WbCheckboxGroupProps = {
  value: readonly string[]
  options: readonly WbCheckboxGroupOption[]
  onChange: (next: readonly string[]) => void
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
  layout?: 'stack' | 'row' | 'wrap' | 'grid'
  columns?: number
  id?: string
  className?: string
  containerClassName?: string
}

/**
 * Controlled multi-select group over {@link Checkbox}. With `label` it renders
 * a fieldset/legend pair (callers are expected to pass `label`); without one
 * it falls back to a `role="group" aria-label="选项组"` container so the group
 * always has an accessible name source. Callback values always follow
 * `options` order, regardless of click order.
 */
export function CheckboxGroup({
  value,
  options,
  onChange,
  label,
  hint,
  error,
  required = false,
  layout = 'stack',
  columns,
  id,
  className = '',
  containerClassName = '',
}: WbCheckboxGroupProps) {
  const groupId = useFieldId(id)
  const hintId = hint ? `${groupId}-hint` : undefined
  const errorId = error ? `${groupId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  const groupClassName = `wb-checkbox-group wb-checkbox-group--${layout} ${className}`.trim()
  const toggle = (optionValue: string, checked: boolean) => {
    const next = new Set(value)
    if (checked) next.add(optionValue)
    else next.delete(optionValue)
    onChange(options.map((option) => option.value).filter((optionValue) => next.has(optionValue)))
  }
  const optionsNode = (
    <div
      className="wb-checkbox-group__options"
      style={layout === 'grid' ? { gridTemplateColumns: `repeat(${columns ?? 3}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((option) => (
        <Checkbox
          key={option.value}
          id={`${groupId}-${option.value.replace(/[^A-Za-z0-9_-]/g, '-')}`}
          checked={value.includes(option.value)}
          disabled={option.disabled}
          label={option.label}
          hint={option.hint}
          onChange={(checked) => toggle(option.value, checked)}
        />
      ))}
    </div>
  )
  const hintNode = hint ? <p id={hintId} className="wb-field__hint">{hint}</p> : null
  const errorNode = error ? <p id={errorId} className="wb-field__error" role="alert">{error}</p> : null
  return (
    <div className={`wb-field ${error ? 'has-error' : ''} ${containerClassName}`.trim()}>
      {label !== undefined && label !== null ? (
        <fieldset id={groupId} className={groupClassName} aria-describedby={describedBy}>
          <legend className="wb-checkbox-group__legend">
            {label}
            {required ? <span aria-hidden="true" className="wb-checkbox-group__required">*</span> : null}
          </legend>
          {optionsNode}
          {hintNode}
          {errorNode}
        </fieldset>
      ) : (
        <div id={groupId} role="group" aria-label="选项组" className={groupClassName} aria-describedby={describedBy}>
          {optionsNode}
          {hintNode}
          {errorNode}
        </div>
      )}
    </div>
  )
}

export type WbSwitchProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  disabled?: boolean
  className?: string
}

/**
 * Controlled switch adapter over the official accessible primitive. Memory
 * and knowledge surfaces share this single entry instead of importing the
 * official Switch directly in each view.
 */
export function Switch({ className = '', label = '', ...rest }: WbSwitchProps) {
  const OfficialSwitch = (
    DshPrimitives as unknown as {
      Switch?: (props: {
        checked: boolean
        onChange: (checked: boolean) => void
        label: string
        disabled?: boolean
      }) => ReactNode
    }
  ).Switch
  return (
    <span className={`wb-switch ${className}`.trim()}>
      {OfficialSwitch
        ? <OfficialSwitch {...rest} label={label} />
        : (
            <button
              type="button"
              role="switch"
              aria-checked={rest.checked}
              aria-label={label || undefined}
              disabled={rest.disabled}
              className="wb-switch__fallback"
              onClick={() => { if (!rest.disabled) rest.onChange(!rest.checked) }}
            >
              {label}
            </button>
          )}
    </span>
  )
}
