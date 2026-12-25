import { ArrowDown, ArrowRight } from 'lucide-react'

/**
 * Editorial company/product visual: typographic CV Digitals wordmark (no
 * invented company logo) connected to the FirmFlow product.
 */
export function CVDigitalsBrandVisual({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="rounded-2xl border border-border bg-surface-canvas p-4 sm:p-6">
        <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="rounded-xl bg-brand-navy p-5 text-center sm:p-6">
            <p className="text-2xl font-bold tracking-tight text-white">CV Digitals</p>
            <p className="mt-1.5 text-[10px] font-semibold tracking-[0.14em] text-brand-blue-border uppercase">
              Software development company
            </p>
            <p className="mt-3 text-xs leading-relaxed text-white/70">
              Digital products and custom software built around practical business needs.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="flex flex-col items-center justify-center gap-1.5 text-center text-brand-blue"
          >
            <ArrowRight className="hidden size-4 sm:block" />
            <ArrowDown className="size-4 sm:hidden" />
            <span className="text-[10px] font-semibold tracking-[0.12em] text-text-muted uppercase">
              Builds
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface-default p-5 text-center sm:p-6">
            <img
              src="/images/firmflow-logo-trimmed.png"
              alt="FirmFlow"
              width={1665}
              height={357}
              className="mx-auto h-8 w-auto"
            />
            <p className="mt-3 text-xs leading-relaxed text-text-secondary">
              An operations platform for accounting and bookkeeping firms.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
