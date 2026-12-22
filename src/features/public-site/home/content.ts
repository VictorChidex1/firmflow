/**
 * Homepage copy and content lists (Public Website Phase 1).
 * Copy follows the approved direction in FIRMFLOW_PUBLIC_WEBSITE_PHASES.md.
 * Claims stay aligned with the product architecture: no fabricated customers,
 * statistics, certifications, testimonials, or unapproved trial/pricing terms.
 */

export interface ProblemItem {
  title: string
  description: string
}

export const HOME_PROBLEMS: ProblemItem[] = [
  {
    title: 'Leads spread across too many places',
    description:
      'Enquiries arrive by email, referral and message, and end up tracked in different spreadsheets and inboxes.',
  },
  {
    title: 'Follow-ups slip through the cracks',
    description:
      'When next actions live in one person’s inbox or memory, a promising conversation can go quiet.',
  },
  {
    title: 'Onboarding starts from scratch',
    description:
      'Each new client means re-entering the same information and manually chasing the same checklist and documents.',
  },
  {
    title: 'Documents arrive through disconnected channels',
    description:
      'Requests and submissions scattered across email and folders are hard to track, review and follow up.',
  },
  {
    title: 'Owners and deadlines are hard to see',
    description:
      'When responsibilities live across different tools, it is not clear who owes what or what is due next.',
  },
  {
    title: 'No single view of the firm',
    description:
      'Owners piece together status from several places instead of seeing leads, onboarding and work in one view.',
  },
]

export const SOLUTION_CAPABILITIES = [
  'Lead & prospect management',
  'Client records',
  'Structured onboarding',
  'Internal tasks & workflows',
  'Document requests & submissions',
  'Client collaboration',
  'Follow-ups & reminders',
  'Operational visibility',
] as const

export const WORKSPACE_FEATURES: ProblemItem[] = [
  {
    title: 'Lead & prospect pipeline',
    description: 'Track every enquiry from first contact through qualification to conversion.',
  },
  {
    title: 'Client records',
    description: 'Keep contact details, relationship ownership and status together.',
  },
  {
    title: 'Onboarding overview',
    description: 'Run repeatable checklists with owners, due dates and blockers.',
  },
  {
    title: 'Internal tasks',
    description: 'Give firm work a clear assignee, priority and deadline.',
  },
  {
    title: 'Follow-up management',
    description: 'See when to contact a prospect or client next and record the outcome.',
  },
  {
    title: 'Document overview',
    description: 'Track document requests, submissions and shared files.',
  },
  {
    title: 'Team roles & permissions',
    description: 'Keep access aligned to each person’s responsibilities.',
  },
  {
    title: 'Operational dashboard',
    description: 'See what needs attention today and where to go next.',
  },
]

export const PORTAL_CAPABILITIES: ProblemItem[] = [
  {
    title: 'Separate client sign-in',
    description:
      'Clients enter through a dedicated Client Portal entry point, distinct from firm staff access.',
  },
  {
    title: 'Onboarding steps & forms',
    description: 'Complete only the steps and forms the firm chooses to share.',
  },
  {
    title: 'Document requests & uploads',
    description: 'See what is needed and submit requested files.',
  },
  {
    title: 'Progress & outstanding items',
    description: 'Plain-language status so clients always know what happens next.',
  },
  {
    title: 'Shared files & deadlines',
    description:
      'Access files the firm has explicitly shared and view assigned tasks or deadlines.',
  },
]

export const AUTOMATION_STEPS = [
  'A document is requested',
  'The request remains outstanding',
  'A reminder becomes due',
  'The client is notified through an enabled channel',
  'The client submits the document',
  'The firm sees the updated status',
] as const

export const VISIBILITY_THEMES = [
  'Lead pipeline activity',
  'New-client onboarding progress',
  'Outstanding document requests',
  'Tasks due and overdue',
  'Follow-up status',
  'Team workload',
] as const

export const HOW_IT_WORKS_STEPS: ProblemItem[] = [
  {
    title: 'Set up your firm',
    description:
      'Create the firm’s workspace, configure basic information, and invite authorized team members.',
  },
  {
    title: 'Organize your operations',
    description:
      'Manage leads, convert prospects into clients, assign work, and start structured onboarding.',
  },
  {
    title: 'Collaborate with clients',
    description:
      'Invite clients into their dedicated portal, collect required information and documents, and track outstanding work.',
  },
]

export const SECURITY_TOPICS: ProblemItem[] = [
  {
    title: 'Firm-level data separation',
    description:
      'Every operational record belongs to exactly one firm, and access requires an active membership in that firm.',
  },
  {
    title: 'Role-based access',
    description:
      'Owners, admins, managers and staff have distinct permissions checked on the server — not only hidden in the interface.',
  },
  {
    title: 'Separate firm and client experiences',
    description:
      'Firm staff use the Firm Workspace; clients use a dedicated Client Portal limited to what the firm shares with them.',
  },
  {
    title: 'Private document access',
    description:
      'Client files are kept in private, firm- and client-scoped storage with controlled access — never public download links.',
  },
  {
    title: 'Controlled invitations',
    description:
      'Firm access is granted through invitations and is revoked promptly when a membership is removed or suspended.',
  },
  {
    title: 'Secure handling of records',
    description:
      'Sensitive data is limited to what operations need, and secrets stay server-side — out of the browser bundle and logs.',
  },
]

export interface FaqItem {
  question: string
  answer: string
}

export const HOME_FAQS: FaqItem[] = [
  {
    question: 'What is FirmFlow?',
    answer:
      'FirmFlow is an operations platform for accounting and bookkeeping firms. It brings leads, client records, onboarding, document requests, internal tasks, follow-ups and operational visibility together in one connected workspace. It is not accounting, tax or payroll software.',
  },
  {
    question: 'Who is FirmFlow built for?',
    answer:
      'Accounting and bookkeeping firms — from independent professionals to growing teams — and their clients, who use the dedicated Client Portal to share information and track requests.',
  },
  {
    question: 'What is included in the Firm Workspace?',
    answer:
      'The Firm Workspace covers lead and prospect management, client records, onboarding templates and checklists, internal tasks, follow-ups, document requests and file overview, team roles and operational reporting.',
  },
  {
    question: 'How does the Client Portal work?',
    answer:
      'Each client relationship has its own portal entry. Clients sign in separately, complete the onboarding steps and forms your firm shares with them, respond to document requests, upload files, and see the status of their outstanding items.',
  },
  {
    question: 'Do my clients need their own access?',
    answer:
      'Yes. Clients use a separate client-facing sign-in and only see items your firm explicitly shares with them. They never see internal notes, other clients, team tasks or firm-wide records.',
  },
  {
    question: 'Can I explore FirmFlow before creating an account?',
    answer:
      'Yes. The live demo is designed to be entered without registration or an email address. Each demo session uses its own isolated, fictional sample workspace so you can explore the workflow safely.',
  },
  {
    question: 'What is included in the free trial?',
    answer:
      'A free trial gives your firm its own workspace so your team can evaluate the workflow with your own setup. The exact trial duration and entitlements will be confirmed and published before launch.',
  },
  {
    question: 'How do monthly and annual subscriptions work?',
    answer:
      'FirmFlow subscriptions are priced in USD and offered on a monthly or annual basis. Annual billing is charged once per year, with both the annual total and the effective monthly equivalent shown clearly.',
  },
  {
    question: 'Can I change plans as my firm grows?',
    answer:
      'Plans are structured around team seats and active-client capacity, so a firm can move to a larger plan as its team and client base grow. Specific change and billing rules will be published with the pricing page.',
  },
  {
    question: 'How is firm and client information separated?',
    answer:
      'Every firm’s operational records are scoped to that firm. Access requires an active membership with the right role, enforced by security rules and server-side functions. Client Portal users only see records explicitly associated with their relationship and shared with them.',
  },
]
