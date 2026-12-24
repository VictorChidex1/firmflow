import { motion, useReducedMotion } from 'motion/react'

import { cn } from '@/lib/utils'

import { PageContainer } from '../shared/PageContainer'
import { getAnnualDiscountPercent, type BillingInterval } from './pricingCatalog'

interface BillingSelectorProps {
  billing: BillingInterval
  onBillingChange: (interval: BillingInterval) => void
}

const OPTIONS: Array<{ id: BillingInterval; label: string }> = [
  { id: 'monthly', label: 'Monthly' },
  { id: 'annual', label: 'Annually' },
]

/** Section 2 — Monthly / annual billing selector. */
export function BillingSelector({ billing, onBillingChange }: BillingSelectorProps) {
  const reduceMotion = useReducedMotion() ?? false
  const discount = getAnnualDiscountPercent()

  return (
    <section
      id="billing-selector"
      aria-labelledby="billing-selector-heading"
      className="scroll-mt-24 border-b border-border bg-surface-canvas py-12 sm:py-14"
    >
      <PageContainer className="flex flex-col items-center gap-4 text-center">
        <div className="space-y-2">
          <h2
            id="billing-selector-heading"
            className="text-[24px] leading-tight font-bold tracking-tight text-brand-navy sm:text-[28px]"
          >
            Choose how you want to pay.
          </h2>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-text-secondary sm:text-[15px]">
            Pay monthly for flexibility or choose annual billing and save {discount}%.
          </p>
        </div>

        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-default p-1.5 shadow-xs"
        >
          {OPTIONS.map((option) => {
            const active = billing === option.id
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => onBillingChange(option.id)}
                className={cn(
                  'relative inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active ? 'text-white' : 'text-text-secondary hover:text-brand-navy',
                )}
              >
                {active ? (
                  <motion.span
                    aria-hidden="true"
                    layoutId="pricing-billing-pill"
                    className="absolute inset-0 rounded-full bg-brand-navy shadow-sm"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }
                    }
                  />
                ) : null}
                <span className="relative z-10 inline-flex items-center gap-2">
                  {option.label}
                  {option.id === 'annual' ? (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        active
                          ? 'bg-white/15 text-brand-blue-border'
                          : 'bg-brand-blue-tint text-brand-blue',
                      )}
                    >
                      Save {discount}%
                    </span>
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>

        <p role="status" className="sr-only">
          {billing === 'annual'
            ? 'Showing annual billing prices, charged once per year.'
            : 'Showing monthly billing prices.'}
        </p>
      </PageContainer>
    </section>
  )
}
