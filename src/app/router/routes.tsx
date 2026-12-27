import type { RouteObject } from 'react-router-dom'

import { AppShell } from '@/app/layouts/AppShell'
import { RouteErrorPage } from '@/app/router/RouteErrorPage'
import { AcceptInvitePage } from '@/features/auth/AcceptInvitePage'
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { VerifyEmailPage } from '@/features/auth/VerifyEmailPage'
import { ClientAcceptInvitePage } from '@/features/client-portal/ClientAcceptInvitePage'
import { ClientLoginPage } from '@/features/client-portal/ClientLoginPage'
import { ClientPortalPage } from '@/features/client-portal/ClientPortalPage'
import { RequireClientPortal } from '@/features/client-portal/RequireClientPortal'
import { ClientDetailPage } from '@/features/clients/ClientDetailPage'
import { ClientsPage } from '@/features/clients/ClientsPage'
import { OverviewPage } from '@/features/dashboard/OverviewPage'
import { EnquiriesPage } from '@/features/enquiries/EnquiriesPage'
import { FollowUpsPage } from '@/features/follow-ups/FollowUpsPage'
import { LeadDetailPage } from '@/features/leads/LeadDetailPage'
import { LeadsPage } from '@/features/leads/LeadsPage'
import { NotFoundPage } from '@/features/not-found/NotFoundPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { AboutPage } from '@/features/public-site/about/AboutPage'
import { ContactPage } from '@/features/public-site/contact/ContactPage'
import { HomePage } from '@/features/public-site/home/HomePage'
import { PublicLayout } from '@/features/public-site/layout/PublicLayout'
import { PricingPage } from '@/features/public-site/pricing/PricingPage'
import { ProductPage } from '@/features/public-site/product/ProductPage'
import { UpcomingPage } from '@/features/public-site/shared/UpcomingPage'
import { SolutionsPage } from '@/features/public-site/solutions/SolutionsPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { TasksPage } from '@/features/tasks/TasksPage'
import { TeamPage } from '@/features/team/TeamPage'
import { RequireAuth } from '@/lib/auth/RequireAuth'

export interface InterimPublicPage {
  path: string
  title: string
  description: string
}

/**
 * Public routes that belong to later phases (Public Website Phase 2 pages not
 * yet built, plus account-entry pages for the authentication phase). Each
 * resolves to one honest "coming in a later phase" page so there are no dead links.
 */
export const INTERIM_PUBLIC_PAGES: InterimPublicPage[] = [
  {
    path: 'demo',
    title: 'Live Demo',
    description:
      'Explore a fictional sample firm workspace and Client Portal — no registration or email required.',
  },
  {
    path: 'privacy',
    title: 'Privacy Policy',
    description:
      'How FirmFlow collects, uses, stores and retains personal and business information.',
  },
  {
    path: 'terms',
    title: 'Terms of Service',
    description: 'The terms governing access to and use of FirmFlow.',
  },
]

/**
 * Route table, exported separately from the browser router so tests can mount
 * it with a memory router.
 *
 * `/` is the public website; the authenticated Firm Workspace lives under `/app`.
 */
export const appRoutes: RouteObject[] = [
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'product', element: <ProductPage /> },
      { path: 'solutions', element: <SolutionsPage /> },
      { path: 'pricing', element: <PricingPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'verify-email', element: <VerifyEmailPage /> },
      { path: 'accept-invite', element: <AcceptInvitePage /> },
      { path: 'client/login', element: <ClientLoginPage /> },
      { path: 'client/accept-invite', element: <ClientAcceptInvitePage /> },
      ...INTERIM_PUBLIC_PAGES.map((page) => ({
        path: page.path,
        element: <UpcomingPage title={page.title} description={page.description} />,
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: 'client',
    element: (
      <RequireClientPortal>
        <ClientPortalPage />
      </RequireClientPortal>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: 'app',
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: 'leads', element: <LeadsPage /> },
      { path: 'leads/:leadId', element: <LeadDetailPage /> },
      { path: 'clients', element: <ClientsPage /> },
      { path: 'clients/:clientId', element: <ClientDetailPage /> },
      { path: 'onboarding', element: <OnboardingPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'follow-ups', element: <FollowUpsPage /> },
      {
        path: 'enquiries',
        element: (
          <RequireAuth>
            <EnquiriesPage />
          </RequireAuth>
        ),
      },
      { path: 'team', element: <TeamPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
