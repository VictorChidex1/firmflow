export interface PublicNavLink {
  label: string
  to: string
}

/** Primary public navigation (design spec §2.8). */
export const PRIMARY_PUBLIC_NAV: PublicNavLink[] = [
  { label: 'Product', to: '/product' },
  { label: 'Solutions', to: '/solutions' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'About', to: '/about' },
]

/** Secondary account links — discoverable but not competing with acquisition CTAs. */
export const ACCOUNT_PUBLIC_NAV: PublicNavLink[] = [
  { label: 'Sign In', to: '/login' },
  { label: 'Client Login', to: '/client/login' },
]

export const DEMO_CTA = { label: 'Explore Live Demo', to: '/demo' } as const
export const TRIAL_CTA = { label: 'Start Free Trial', to: '/register' } as const

export interface PublicFooterGroup {
  title: string
  links: PublicNavLink[]
}

export const PUBLIC_FOOTER_GROUPS: PublicFooterGroup[] = [
  {
    title: 'Product',
    links: [
      { label: 'Product', to: '/product' },
      { label: 'Solutions', to: '/solutions' },
      { label: 'Pricing', to: '/pricing' },
      { label: 'Explore Live Demo', to: '/demo' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '/about' },
      { label: 'Contact', to: '/contact' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Sign In', to: '/login' },
      { label: 'Client Login', to: '/client/login' },
      { label: 'Start Free Trial', to: '/register' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Service', to: '/terms' },
    ],
  },
]
