import { ProductPreviewFrame } from '../shared/ProductPreviewFrame'

/** Fictional sample values used only inside the labelled illustrative preview. */
const PIPELINE = [
  { stage: 'New', count: 8, share: 100 },
  { stage: 'Contacted', count: 5, share: 63 },
  { stage: 'Qualified', count: 3, share: 38 },
  { stage: 'Proposal', count: 2, share: 25 },
]

const INDICATORS = [
  { label: 'Onboarding in progress', value: '4', note: '2 with blocked steps' },
  { label: 'Tasks due or overdue', value: '3', note: '1 overdue' },
  { label: 'Follow-ups due today', value: '2', note: '1 waiting for response' },
  { label: 'Open document requests', value: '3', note: '2 awaiting submission' },
]

/** Illustrative operational visibility preview — synthetic data, not live app data. */
export function VisibilityPreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Operational snapshot — Sample data" className={className}>
      <div className="space-y-4 bg-surface-canvas p-4 text-left">
        <div className="rounded-lg border border-border bg-surface-default p-3">
          <p className="mb-2 text-[10px] font-semibold text-brand-navy">Leads by stage</p>
          <ul className="space-y-2">
            {PIPELINE.map((item) => (
              <li key={item.stage} className="flex items-center gap-2 text-[10px]">
                <span className="w-16 shrink-0 text-text-secondary">{item.stage}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                  <span
                    className="block h-full rounded-full bg-brand-blue"
                    style={{ width: `${item.share}%` }}
                  />
                </span>
                <span className="w-5 shrink-0 text-right font-medium text-brand-navy tabular-nums">
                  {item.count}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {INDICATORS.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border bg-surface-default p-2.5"
            >
              <p className="text-[9px] leading-snug text-text-muted">{item.label}</p>
              <p className="mt-1 text-lg font-semibold text-brand-navy tabular-nums">
                {item.value}
              </p>
              <p className="text-[9px] text-text-muted">{item.note}</p>
            </div>
          ))}
        </div>
      </div>
    </ProductPreviewFrame>
  )
}
