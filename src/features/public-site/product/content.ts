/**
 * Approved copy for the public Product page (/product).
 * Keep claims aligned with the implemented/approved product capabilities:
 * no invented customers, statistics, testimonials, certifications, AI features,
 * automatic email, third-party integrations or workflow builders.
 */

export const PRODUCT_TITLE = 'FirmFlow Product | Accounting Firm Operations Software'
export const PRODUCT_DESCRIPTION =
  'Discover how FirmFlow helps accounting and bookkeeping firms manage leads, client onboarding, document requests, follow-ups and daily operations.'

export interface FeatureItem {
  title: string
  description: string
}

export const WORKSPACE_FEATURES: FeatureItem[] = [
  {
    title: 'Keep every opportunity organised.',
    description:
      'Maintain a structured view of prospective clients, their details, communication history, current status and next steps.',
  },
  {
    title: 'Keep client information connected to the work.',
    description:
      'Organise client records and maintain visibility into the activities, documents and onboarding requirements associated with each relationship.',
  },
  {
    title: 'Make ownership visible.',
    description:
      'Organise work, assign responsibilities and keep important actions from disappearing into informal conversations.',
  },
  {
    title: 'Understand what needs attention.',
    description:
      'Bring important operational information into one view so authorised team members can identify outstanding activities and follow up appropriately.',
  },
]

export const PORTAL_FEATURES: FeatureItem[] = [
  {
    title: 'Make getting started more organised.',
    description:
      'Clients can complete the onboarding information and requirements presented by their accounting firm.',
  },
  {
    title: 'Make document collection easier.',
    description:
      'Clients can upload requested documents through their dedicated portal instead of relying entirely on scattered email attachments.',
  },
  {
    title: 'Make the next step clear.',
    description:
      'Clients can see the document requests and outstanding requirements their firm has shared with them.',
  },
  {
    title: 'Help clients understand their progress.',
    description:
      'Present relevant onboarding progress and request statuses so clients can understand what has been completed and what remains outstanding.',
  },
  {
    title: 'Give clients their own secure experience.',
    description:
      'Clients should access only their authorised portal information, not the internal Firm Workspace.',
  },
]

export const LEAD_CAPABILITIES: FeatureItem[] = [
  {
    title: 'Capture and organise prospects',
    description: 'Keep prospective client information in a structured environment.',
  },
  {
    title: 'Track opportunity stages',
    description: "Understand where each prospect stands in your firm's acquisition process.",
  },
  {
    title: 'Maintain communication context',
    description: 'Keep relevant prospect information connected to the opportunity.',
  },
  {
    title: 'Identify next actions',
    description:
      'Make it easier to see which prospects require attention and what should happen next.',
  },
]

export const ONBOARDING_STAGES: FeatureItem[] = [
  {
    title: 'Create the client record',
    description: 'Organise the information associated with the new client.',
  },
  {
    title: 'Define onboarding requirements',
    description: 'Identify the information, documents and activities needed to get started.',
  },
  {
    title: 'Invite the client',
    description: 'Give the client access to their dedicated portal where applicable.',
  },
  {
    title: 'Track completion',
    description:
      'Monitor outstanding requirements and onboarding progress from the Firm Workspace.',
  },
]

export const DOCUMENT_FEATURES: FeatureItem[] = [
  {
    title: 'Create document requests',
    description: 'Specify which documents a client needs to provide.',
  },
  {
    title: 'Receive client submissions',
    description: 'Allow authorised clients to submit requested documents through their portal.',
  },
  {
    title: 'Monitor document status',
    description:
      'See which requests are outstanding, submitted, received or require further attention.',
  },
  {
    title: 'Keep documents connected to client records',
    description:
      'Maintain an organised relationship between client records, requests and submitted files.',
  },
]

export const AUTOMATION_FEATURES: FeatureItem[] = [
  {
    title: 'Follow-up visibility',
    description: 'Understand which prospects and clients require attention.',
  },
  {
    title: 'Task ownership',
    description: 'Keep operational responsibilities associated with the relevant team member.',
  },
  {
    title: 'Workflow consistency',
    description: 'Organise recurring processes around clear stages and requirements.',
  },
  {
    title: 'Automation opportunities',
    description: 'Reduce repetitive manual coordination through supported workflow automation.',
  },
]

export const VISIBILITY_CAPABILITIES: FeatureItem[] = [
  {
    title: 'Client overview',
    description: 'Maintain a clearer picture of active client relationships.',
  },
  {
    title: 'Task visibility',
    description: 'See outstanding work and its associated responsibilities.',
  },
  {
    title: 'Onboarding progress',
    description: 'Understand which clients are still completing their onboarding requirements.',
  },
  {
    title: 'Document request status',
    description: 'Identify outstanding submissions and completed requests.',
  },
  {
    title: 'Team organisation',
    description:
      'Give authorised users the access and responsibilities appropriate to their roles.',
  },
]

export const SECURITY_PRINCIPLES: FeatureItem[] = [
  {
    title: 'Separate workspaces',
    description:
      'The Firm Workspace and Client Portal serve different audiences and expose different experiences.',
  },
  {
    title: 'Role-based access',
    description: 'Firm users should receive access appropriate to their responsibilities.',
  },
  {
    title: 'Client-specific access',
    description:
      'Clients should only be able to access the information and documents authorised for their own relationship with the firm.',
  },
  {
    title: 'Controlled document access',
    description:
      'Document access should be governed by the relevant firm, client and user permissions.',
  },
  {
    title: 'Protected application operations',
    description:
      'Sensitive operations must be validated through trusted backend authorization and appropriate Firebase security controls.',
  },
]

export interface ProductFaqItem {
  question: string
  answer: string
}

export const PRODUCT_FAQS: ProductFaqItem[] = [
  {
    question: 'What is FirmFlow?',
    answer:
      'FirmFlow is an operational platform designed for accounting and bookkeeping firms. It helps organise leads, client onboarding, document requests, follow-ups and daily operations in one connected environment.',
  },
  {
    question: 'Who is FirmFlow designed for?',
    answer:
      'FirmFlow is designed primarily for accounting firms, bookkeeping practices and professional service teams that want a more structured way to manage their client operations.',
  },
  {
    question: 'What is the difference between the Firm Workspace and Client Portal?',
    answer:
      "The Firm Workspace is used by the accounting firm's authorised team members to manage internal operations, clients and workflows. The Client Portal is a separate experience where authorised clients can complete onboarding requirements, submit documents and view information shared with them by their firm.",
  },
  {
    question: 'Do my clients need a separate account?',
    answer:
      "Clients access their dedicated portal through an authorised client login or invitation process. Access is separate from the firm's internal workspace.",
  },
  {
    question: 'Can I manage leads and existing clients?',
    answer:
      'FirmFlow is designed to support both prospect management and existing client operations, helping firms maintain visibility from an initial enquiry through the client relationship.',
  },
  {
    question: 'Can clients upload documents?',
    answer:
      'The Client Portal is designed to support document submission against requests made available by the accounting firm. The exact available document workflows should reflect the implemented release.',
  },
  {
    question: 'Does FirmFlow replace accounting software?',
    answer:
      'No. FirmFlow focuses on operational coordination, client management, onboarding and document workflows. It is not positioned as a replacement for accounting, bookkeeping, tax preparation or financial reporting software.',
  },
  {
    question: 'Can I explore FirmFlow before subscribing?',
    answer:
      'Yes. You can explore the public live demo without creating an account. The demo uses illustrative sample data and does not require registration before entry.',
  },
  {
    question: 'How much does FirmFlow cost?',
    answer:
      'FirmFlow offers subscription pricing for the international market in USD, with monthly and annual billing options. Visit the Pricing page for current plan details.',
  },
  {
    question: 'How do I get started?',
    answer:
      'Explore the live demo to understand the product, review the pricing plans and start a free trial when you are ready.',
  },
]
