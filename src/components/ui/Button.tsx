import type { ButtonHTMLAttributes } from 'react'

type ButtonVariant =
  'primary' | 'gradient' | 'banner' | 'banner-ghost' | 'secondary' | 'soft' | 'danger' | 'danger-soft' | 'success-soft'
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'lg-caption' | 'icon'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary/90',
  // Blue-to-cyan call to action, e.g. Update Password.
  gradient:
    'bg-linear-to-r from-[#1d4ed8] to-[#0ea5d9] font-semibold text-white shadow-[0_4px_12px_rgb(29_78_216/0.3)] hover:opacity-90',
  // For use on the blue BannerHeader: solid white, and see-through white.
  banner: 'bg-surface font-semibold text-primary shadow-card hover:bg-primary-50',
  'banner-ghost': 'border border-white/40 bg-white/15 font-semibold text-white hover:bg-white/25',
  secondary: 'border border-line bg-surface text-copy hover:bg-subtle',
  soft: 'border border-info bg-primary/5 text-primary hover:bg-primary/10',
  danger: 'bg-danger-solid text-white hover:bg-danger-solid/90',
  'danger-soft': 'border border-danger bg-danger-bg text-danger hover:bg-danger-bg/70',
  'success-soft': 'border border-success-border bg-success-bg text-success hover:bg-success-bg/70',
}

// Pick a size rather than overriding padding/text with className: two Tailwind
// utilities for the same property don't reliably resolve by class order.
const sizes: Record<ButtonSize, string> = {
  xs: 'h-8.5 gap-1.5 px-3 text-caption', // inline actions, e.g. "Upload logo"
  sm: 'h-control gap-1 px-4 text-caption', // "Open →" row actions, Logout
  md: 'h-10 gap-2 px-5.5 text-body', // auth form submit
  lg: 'h-control-lg gap-2.5 px-4 text-body', // page-header actions
  'lg-caption': 'h-control-lg gap-1.5 px-5 text-caption', // dialog and form footers
  icon: 'size-control', // square icon-only button; give it an aria-label
}

/** Shared classes so links (e.g. router <Link>) can look like buttons. */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
}: { variant?: ButtonVariant; size?: ButtonSize } = {}) {
  return `inline-flex shrink-0 items-center justify-center rounded-control font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]}`
}

/**
 * Button row at the bottom of a form or dialog: stacked full-width on phones with the
 * main action on top (put it last in the markup), right-aligned in a row from `sm` up.
 */
export const actionRowClasses = 'flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

export function Button({ variant, size, className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`${buttonClasses({ variant, size })} ${className}`} {...props} />
}
