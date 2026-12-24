import { Eye, FileText, FolderOpen, Upload } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { DOCUMENT_FEATURES } from './content'
import { DocumentManagementPreview } from './visuals/DocumentManagementPreview'

const FEATURE_ICONS = [FileText, Upload, Eye, FolderOpen]

/** Section 7 — Document management. */
export function DocumentManagementSection() {
  return (
    <SectionContainer
      id="documents"
      labelledBy="documents-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="documents-heading"
        eyebrow="Document collection without the chaos"
        title="Know which documents have arrived, which are outstanding and what needs attention."
        description="Document collection is a recurring part of accounting operations. FirmFlow connects document requests to the relevant client and provides a clearer way for the firm and its clients to manage submission status."
      />

      <ul className="mt-9 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {DOCUMENT_FEATURES.map((feature, index) => {
          const Icon = FEATURE_ICONS[index] ?? FileText
          return (
            <li key={feature.title} className="min-w-0">
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                <Icon className="size-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-brand-navy">{feature.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                {feature.description}
              </p>
            </li>
          )
        })}
      </ul>

      <Reveal className="mt-10">
        <DocumentManagementPreview />
      </Reveal>
    </SectionContainer>
  )
}
