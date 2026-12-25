import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { EnquiriesInbox } from './EnquiriesInbox'

/** Platform-admin Contact enquiries section shared by Overview and firm setup. */
export function AdminEnquiriesSection() {
  return (
    <section aria-labelledby="overview-enquiries-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="overview-enquiries-heading"
            className="text-xl font-semibold tracking-tight text-brand-navy"
          >
            Contact enquiries
          </h2>
          <p className="text-sm text-text-secondary">
            Messages submitted through the public contact form, available here for platform
            administrators.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/app/enquiries">
            Open full inbox
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <EnquiriesInbox />
    </section>
  )
}
