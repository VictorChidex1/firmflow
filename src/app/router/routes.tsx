import type { RouteObject } from 'react-router-dom'

import { AppShell } from '@/app/layouts/AppShell'
import { RouteErrorPage } from '@/app/router/RouteErrorPage'
import { ClientsPage } from '@/features/clients/ClientsPage'
import { OverviewPage } from '@/features/dashboard/OverviewPage'
import { FollowUpsPage } from '@/features/follow-ups/FollowUpsPage'
import { LeadsPage } from '@/features/leads/LeadsPage'
import { NotFoundPage } from '@/features/not-found/NotFoundPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { TasksPage } from '@/features/tasks/TasksPage'
import { TeamPage } from '@/features/team/TeamPage'

/**
 * Route table, exported separately from the browser router so tests can mount it
 * with a memory router.
 */
export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: 'leads', element: <LeadsPage /> },
      { path: 'clients', element: <ClientsPage /> },
      { path: 'onboarding', element: <OnboardingPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'follow-ups', element: <FollowUpsPage /> },
      { path: 'team', element: <TeamPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
