import * as React from 'react'
import { cn } from '@/lib/utils'

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[100px] w-full rounded-xl border border-[#E6E0D6] bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-[#7B8794] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6B5D]/35 focus-visible:border-[#4A6B5D] disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
        className,
      )}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = 'Textarea'

export { Textarea }
