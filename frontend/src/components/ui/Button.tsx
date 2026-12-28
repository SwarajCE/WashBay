import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'ghost'
  isLoading?: boolean
}

const variants = {
  primary: 'bg-teal-600 text-white hover:bg-teal-700 focus-visible:ring-teal-600',
  secondary:
    'border border-slate-300 bg-white text-navy-900 hover:bg-slate-50 focus-visible:ring-teal-600',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 focus-visible:ring-teal-600',
}

export function Button({
  children,
  variant = 'primary',
  isLoading = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || isLoading}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
    >
      {isLoading ? 'Please wait...' : children}
    </button>
  )
}
