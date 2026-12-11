import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'
import type { ComponentProps } from 'react'
import { twMerge } from 'tailwind-merge'

export const buttonVariants = cva('button', {
  variants: { variant: { default: 'button-solid', outline: 'button-outline' } },
  defaultVariants: { variant: 'default' },
})

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>

export function Button({ className, variant, ...props }: ButtonProps) {
  return <button data-slot="button" className={twMerge(clsx(buttonVariants({ variant }), className))} {...props} />
}
