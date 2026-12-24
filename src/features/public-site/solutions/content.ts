/**
 * Approved copy for the public Solutions page (/solutions).
 * Focus: business problems, practice types and real workflows — distinct from
 * the Product page's capability tour. No invented customers, statistics,
 * testimonials, certifications, AI features, integrations or automated claims.
 */

export const SOLUTIONS_TITLE = 'FirmFlow Solutions | Operations Software for Accounting Firms'
export const SOLUTIONS_DESCRIPTION =
  'Discover how FirmFlow helps accounting and bookkeeping firms organise leads, client onboarding, document collection, follow-ups and daily operations.'

export interface CopyItem {
  title: string
  description: string
}

export const OPERATIONAL_CHALLENGES: CopyItem[] = [
  {
    title: 'Leads are difficult to track',
    description:
      'Enquiries can arrive through email, referrals, messages and other channels. Without a consistent process, it becomes difficult to see which prospects have been contacted, which need follow-up and which are ready to become clients.',
  },
  {
    title: 'Client onboarding becomes fragmented',
    description:
      'New clients often need to provide information, complete requirements and submit documents before work can begin. Coordinating these activities manually can make onboarding harder to manage.',
  },
  {
    title: 'Document collection requires constant coordination',
    description:
      'Firms regularly need information and documents from clients. Tracking what has been requested, received or is still outstanding can create repeated administrative work.',
  },
  {
    title: 'Daily responsibilities become harder to oversee',
    description:
      'Tasks, follow-ups and client activities can become difficult to coordinate when responsibilities and progress are not clearly visible.',
  },
]

export const BOOKKEEPING_SOLUTIONS: CopyItem[] = [
  {
    title: 'Client information in one organised environment',
    description:
      'Maintain structured client records and keep relevant operational information associated with the right relationship.',
  },
  {
    title: 'Document requests and collection',
    description:
      'Organise the documents your firm needs from clients and monitor the status of outstanding submissions.',
  },
  {
    title: 'Consistent client onboarding',
    description:
      'Give new bookkeeping clients a clearer onboarding process, with relevant requirements and progress visibility.',
  },
  {
    title: 'Follow-up visibility',
    description:
      'Help your team identify which client requirements and outstanding activities need attention.',
  },
]

export const ACCOUNTING_SOLUTIONS: CopyItem[] = [
  {
    title: 'Prospect and lead organisation',
    description:
      'Maintain visibility into potential clients, their current status and the next actions required.',
  },
  {
    title: 'Structured client onboarding',
    description:
      'Organise the information and documents needed when a new client begins working with your firm.',
  },
  {
    title: 'Client document coordination',
    description:
      'Keep document requests associated with the relevant client and monitor outstanding submissions.',
  },
  {
    title: 'Internal operational visibility',
    description:
      'Give authorised team members a clearer view of client activities, outstanding work and responsibilities.',
  },
]

export const LIFECYCLE_STAGES: Array<CopyItem & { index: string; caption: string }> = [
  {
    index: '01',
    title: 'Attract and organise prospects',
    description:
      'Maintain a structured view of new enquiries, prospect information and follow-up activities.',
    caption: 'Illustrative fragment — new enquiry',
  },
  {
    index: '02',
    title: 'Convert and onboard clients',
    description:
      'When a prospect becomes a client, organise the relevant client record and onboarding requirements.',
    caption: 'Illustrative fragment — client record',
  },
  {
    index: '03',
    title: 'Request and collect documents',
    description:
      'Share the required document requests with the client and monitor submissions through the connected Client Portal.',
    caption: 'Illustrative fragment — document request',
  },
  {
    index: '04',
    title: 'Coordinate ongoing activities',
    description:
      'Maintain visibility into outstanding client requirements, tasks and follow-up responsibilities.',
    caption: 'Illustrative fragment — follow-up',
  },
]

export const DOCUMENT_TEAM_CAPABILITIES = [
  'Create document requests.',
  'Associate requests with the correct client.',
  'Monitor outstanding submissions.',
  'Review submitted documents.',
  'Maintain visibility into request status.',
] as const

export const DOCUMENT_CLIENT_CAPABILITIES = [
  'View document requests shared by the firm.',
  'Understand what is still outstanding.',
  'Submit requested files.',
  'See relevant submission statuses.',
] as const

export const TEAM_SOLUTIONS: CopyItem[] = [
  {
    title: 'Clear responsibilities',
    description: 'Associate operational activities with the appropriate team members.',
  },
  {
    title: 'Task visibility',
    description: 'Maintain a clearer view of outstanding work and activities requiring attention.',
  },
  {
    title: 'Client-related context',
    description: 'Keep relevant tasks connected to the client and workflow they relate to.',
  },
  {
    title: 'Operational overview',
    description: 'Help authorised users understand outstanding activities across the firm.',
  },
]

export const CLIENT_EXPERIENCE_AREAS: CopyItem[] = [
  {
    title: 'A dedicated place to work with your firm',
    description: "Give clients an access point separate from the firm's internal workspace.",
  },
  {
    title: 'Clear onboarding requirements',
    description: 'Help clients understand the information and activities required to get started.',
  },
  {
    title: 'Document submission',
    description: 'Allow clients to submit requested documents through their portal.',
  },
  {
    title: 'Visibility into outstanding requirements',
    description: 'Show relevant request statuses and onboarding progress.',
  },
]

export const CONNECTED_LAYERS: CopyItem[] = [
  {
    title: 'Your internal operations',
    description:
      'Your team uses the Firm Workspace to organise prospects, client records, onboarding activities, tasks and document requests.',
  },
  {
    title: 'Your client interactions',
    description:
      'Clients use the Client Portal to complete onboarding requirements, submit documents and view information shared by their firm.',
  },
  {
    title: 'Your operational oversight',
    description:
      'Authorised firm users maintain visibility into relevant activities and outstanding requirements.',
  },
]

export interface SolutionsFaqItem {
  question: string
  answer: string
}

export const SOLUTIONS_FAQS: SolutionsFaqItem[] = [
  {
    question: 'Is FirmFlow designed for bookkeeping firms or accounting firms?',
    answer:
      'FirmFlow is designed for both accounting and bookkeeping firms. It helps organise operational activities such as lead management, client onboarding, document collection and client coordination.',
  },
  {
    question: "Can FirmFlow support my firm's existing workflow?",
    answer:
      'FirmFlow is designed to support the operational processes surrounding your client relationships. The precise configuration and available workflows depend on the features provided in your subscription and product release.',
  },
  {
    question: 'Does FirmFlow replace accounting software?',
    answer:
      'No. FirmFlow focuses on operational management, client onboarding, document requests and coordination. It is not positioned as a replacement for accounting, bookkeeping, tax preparation or financial reporting software.',
  },
  {
    question: 'Can my clients access their own portal?',
    answer:
      'Yes. FirmFlow includes a dedicated Client Portal experience for authorised clients. It is separate from the internal Firm Workspace.',
  },
  {
    question: 'Can I manage multiple clients?',
    answer:
      'FirmFlow is designed to help accounting and bookkeeping firms organise multiple client relationships and their associated operational activities.',
  },
  {
    question: 'Can my team manage document requests?',
    answer:
      'The Firm Workspace is designed to help authorised team members create and manage client document requests and monitor their status.',
  },
  {
    question: 'Do clients need to create an account before using the live demo?',
    answer:
      "No. The public live demo can be explored without registration. It uses illustrative sample data. This is separate from access to an actual firm's Client Portal.",
  },
  {
    question: 'How much does FirmFlow cost?',
    answer:
      'FirmFlow offers subscription pricing in USD, with monthly and annual billing options. Visit the Pricing page for current subscription prices.',
  },
  {
    question: 'Can FirmFlow work alongside our current accounting tools?',
    answer:
      'FirmFlow is intended to complement the accounting tools a firm already uses by organising operational workflows around its client relationships.',
  },
  {
    question: 'How do we get started?',
    answer:
      'Explore the live demo, review the pricing plans and start a free trial when you are ready.',
  },
]
