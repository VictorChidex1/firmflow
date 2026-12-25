/**
 * Approved copy for the About page (/about): why FirmFlow exists, the vision,
 * product philosophy, audiences, CV Digitals and guiding principles.
 * No fabricated founders, dates, offices, customers, awards or statistics.
 */

export const ABOUT_TITLE = 'About FirmFlow | Built by CV Digitals'
export const ABOUT_DESCRIPTION =
  'Learn why FirmFlow exists, the vision behind its accounting operations platform and how CV Digitals is building a better way for accounting and bookkeeping firms to manage their client operations.'

export interface AboutCopyItem {
  title: string
  description: string
}

export const VISION_PANELS: Array<AboutCopyItem & { id: string }> = [
  {
    id: 'firm',
    title: 'For the firm',
    description:
      'A clearer operational environment for managing client relationships and daily work.',
  },
  {
    id: 'team',
    title: 'For the team',
    description:
      'Better visibility into responsibilities, activities and outstanding requirements.',
  },
  {
    id: 'client',
    title: 'For the client',
    description:
      'A more straightforward experience for completing onboarding and providing requested information.',
  },
]

export const FIRM_WORKSPACE_CAPABILITIES = [
  'Lead and prospect management.',
  'Client records.',
  'Client onboarding.',
  'Document request management.',
  'Tasks and follow-up visibility.',
  'Team coordination.',
  'Operational overview.',
] as const

export const CLIENT_PORTAL_CAPABILITIES = [
  'Dedicated client access.',
  'Onboarding requirements.',
  'Document submission.',
  'Document request visibility.',
  'Onboarding progress.',
  'Access to information shared by the firm.',
] as const

export const PHILOSOPHY_PRINCIPLES: Array<AboutCopyItem & { index: string }> = [
  {
    index: '01',
    title: 'Start with the problem',
    description: 'Understand the operational challenge before deciding what to build.',
  },
  {
    index: '02',
    title: 'Design around real workflows',
    description:
      'Connect features to meaningful business activities rather than treating them as isolated functions.',
  },
  {
    index: '03',
    title: 'Make complexity manageable',
    description:
      'Build clear interfaces that help people understand their work without unnecessary friction.',
  },
  {
    index: '04',
    title: 'Build for reliability',
    description:
      'Prioritise thoughtful engineering, appropriate access control and dependable product behaviour.',
  },
]

export const AUDIENCES: Array<AboutCopyItem & { index: string }> = [
  {
    index: 'Audience 01',
    title: 'Bookkeeping firms',
    description:
      'Bookkeeping practices manage ongoing client relationships, recurring information requirements and regular document collection. FirmFlow is designed to help organise the client records, document requests, onboarding and operational activities surrounding that work.',
  },
  {
    index: 'Audience 02',
    title: 'Accounting practices',
    description:
      'Accounting firms coordinate client relationships, onboarding requirements, document collection and internal responsibilities. FirmFlow is designed to provide a more structured environment for managing these activities.',
  },
  {
    index: 'Audience 03',
    title: 'Growing professional teams',
    description:
      'As a practice expands, keeping client information and operational responsibilities organised becomes increasingly important. FirmFlow is being developed to support firms as their operational requirements evolve.',
  },
]

export const GUIDING_PRINCIPLES: Array<AboutCopyItem & { index: string }> = [
  {
    index: 'Principle 01',
    title: 'Practicality over unnecessary complexity',
    description:
      'We want the product to solve meaningful operational problems without making everyday work unnecessarily complicated.',
  },
  {
    index: 'Principle 02',
    title: 'Clarity over clutter',
    description: 'Important information and actions should be easy to understand.',
  },
  {
    index: 'Principle 03',
    title: 'Connected experiences',
    description:
      'The internal work of a firm and the experience of its clients should support one another while respecting their different access needs.',
  },
  {
    index: 'Principle 04',
    title: 'Security as a design responsibility',
    description:
      'Access to firm and client information must be handled carefully, with appropriate authorisation and protection.',
  },
  {
    index: 'Principle 05',
    title: 'Continuous improvement',
    description:
      'A useful product should continue to evolve through implementation experience, feedback and a better understanding of customer needs.',
  },
  {
    index: 'Principle 06',
    title: 'Business value over feature volume',
    description:
      'The objective is not to build the longest feature list. It is to build capabilities that help firms organise their operations more effectively.',
  },
]

export const FUTURE_FOCUS_AREAS: Array<AboutCopyItem & { id: string }> = [
  {
    id: 'coordination',
    title: 'Better operational coordination',
    description:
      'Continue improving how firms organise client activities, responsibilities and workflows.',
  },
  {
    id: 'clients',
    title: 'Better client experiences',
    description:
      'Continue refining the Client Portal and the ways clients complete requirements and interact with their firms.',
  },
  {
    id: 'workflows',
    title: 'Better connected workflows',
    description:
      'Continue strengthening the relationship between internal operations and client-facing activities.',
  },
]
