import { PageHeader } from '@/components/common/PageHeader'
import { usePageTitle } from '@/lib/seo'

import { EnquiriesInbox } from './EnquiriesInbox'

/**
 * Protected platform-admin contact inbox (`/app/enquiries`).
 * Auth + admin authorization are enforced server-side by `listContactEnquiries`
 * and Firestore rules deny all direct client access to the collections.
 */
export function EnquiriesPage() {
  usePageTitle('Contact enquiries — FirmFlow')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contact enquiries"
        description="Messages submitted through the public contact form. Access is restricted to platform administrators."
      />
      <EnquiriesInbox />
    </div>
  )
}
