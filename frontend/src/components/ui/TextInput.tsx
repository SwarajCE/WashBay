import { forwardRef, type InputHTMLAttributes } from 'react'

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  ({ hasError = false, className = '', ...props }, ref) => (
    <input
      {...props}
      ref={ref}
      className={`min-h-11 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:ring-2 ${
        hasError
          ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
          : 'border-slate-300 focus:border-teal-600 focus:ring-teal-100'
      } ${className}`}
    />
  ),
)

TextInput.displayName = 'TextInput'
