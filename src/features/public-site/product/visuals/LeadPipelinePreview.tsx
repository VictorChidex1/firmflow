import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'

interface LeadCard {
  company: string
  contact: string
  next: string
}

interface PipelineStage {
  name: string
  cards: LeadCard[]
}

const STAGES: PipelineStage[] = [
  {
    name: 'New enquiry',
    cards: [
      { company: 'Northwind Demo LLC', contact: 'Avery Synthetic', next: 'New enquiry' },
      { company: 'Harbor Demo Books', contact: 'Jordan Sample', next: 'New enquiry' },
      { company: 'Cedar Demo Studio', contact: 'Casey Placeholder', next: 'New enquiry' },
    ],
  },
  {
    name: 'Contacted',
    cards: [
      { company: 'Blue Harbor Demo', contact: 'Riley Sample', next: 'Follow-up scheduled' },
      { company: 'Summit Demo Partners', contact: 'Taylor Placeholder', next: 'Awaiting reply' },
    ],
  },
  {
    name: 'Discovery',
    cards: [{ company: 'Maple Demo Group', contact: 'Jamie Synthetic', next: 'Discovery call' }],
  },
  {
    name: 'Proposal',
    cards: [{ company: 'Oakline Demo Services', contact: 'Morgan Sample', next: 'Proposal sent' }],
  },
  {
    name: 'Converted',
    cards: [
      { company: 'Beacon Demo Accounting', contact: 'Alex Placeholder', next: 'Client created' },
    ],
  },
]

/** Illustrative lead pipeline — example stages only; firms may configure their own process. */
export function LeadPipelinePreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Firm Workspace — Lead pipeline" className={className}>
      <div className="bg-surface-canvas p-3 text-left sm:p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold text-brand-navy">Lead pipeline</p>
          <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
            Sample pipeline
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {STAGES.map((stage) => (
            <div key={stage.name} className="rounded-lg border border-border bg-surface-canvas p-2">
              <div className="mb-2 flex items-center justify-between gap-1 px-0.5">
                <p className="truncate text-[10px] font-semibold text-brand-navy">{stage.name}</p>
                <span className="shrink-0 text-[9px] font-medium text-text-muted tabular-nums">
                  {stage.cards.length}
                </span>
              </div>
              <ul className="space-y-1.5">
                {stage.cards.map((card) => (
                  <li
                    key={card.company}
                    className="rounded-md border border-border bg-surface-default p-2"
                  >
                    <p className="truncate text-[10px] font-medium text-text-primary">
                      {card.company}
                    </p>
                    <p className="truncate text-[9px] text-text-muted">{card.contact}</p>
                    <p className="mt-1 truncate text-[9px] text-brand-blue">{card.next}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </ProductPreviewFrame>
  )
}
