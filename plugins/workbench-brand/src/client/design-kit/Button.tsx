import { forwardRef, type ButtonHTMLAttributes } from 'react'

export type KitButtonVariant =
  | 'default'
  | 'primary'
  | 'generate'
  | 'toolbar'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'glass'

export type KitButtonSize = 'xs' | 'sm' | 'default' | 'lg' | 'action' | 'icon' | 'icon-sm'

export interface KitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: KitButtonVariant
  size?: KitButtonSize
}

export const KitButton = forwardRef<HTMLButtonElement, KitButtonProps>(function KitButton(
  { className = '', variant = 'default', size = 'default', type = 'button', ...props },
  ref,
) {
  const classes = [
    'no996-kit-btn',
    `no996-kit-btn--${variant}`,
    `no996-kit-btn--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button
      ref={ref}
      type={type}
      data-no996-kit-button=""
      data-variant={variant}
      data-size={size}
      className={classes}
      {...props}
    />
  )
})
