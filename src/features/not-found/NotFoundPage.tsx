import { SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/feedback/EmptyState'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/lib/seo'

export function NotFoundPage() {
  usePageTitle('Page not found — FirmFlow')

  return (
    <div className="mx-auto max-w-lg py-16">
      <EmptyState
        icon={SearchX}
        title="Page not found"
        description="The page you are looking for does not exist or has moved."
        action={
          <Button asChild>
            <Link to="/">Back to home</Link>
          </Button>
        }
      />
    </div>
  )
}
