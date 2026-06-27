# Build-Ready Website Template Spec

## 1. Core Direction

Build a reusable **Astro + Tailwind CSS** website starter for flexible business/service websites.

Primary goals:

- minimal premium visual style
- strong UI/UX foundation
- not “AI-looking”
- reusable across many projects
- easy for AI to customize safely
- fast, accessible, SEO-friendly
- light mode first
- dark mode optional later

## 2. Stack

Use:

```txt id="lilm12"
Astro
Tailwind CSS
TypeScript
pnpm
Prettier
ESLint
```

Do **not** install React by default.

React should be documented as optional.

## 3. Design System

Style direction:

```txt id="beotk0"
Minimal premium
Neutral-first
Balanced spacing
Sharp premium buttons
Flat clean cards
Subtle motion
No generic SaaS/AI visuals
```

Default font:

```txt id="yrxnyb"
Manrope
Fallback: Inter / system sans
```

Color strategy:

```txt id="fllh7m"
Neutral palette + one configurable accent color
CSS variables + Tailwind tokens
```

Avoid:

```txt id="3kons7"
purple/blue AI gradients
random glowing cards
fake logos
fake testimonials
too many icons
over-rounded components
generic hero illustrations
```

## 4. Pages

Active by default:

```txt id="on7e6m"
/
 /about
 /services
 /contact
 /privacy
 /terms
 /404
```

Prepared but disabled by config:

```txt id="7xdnvt"
/blog
/pricing
/faq
/work
/services/[slug]
/work/[slug]
```

Use feature flags:

```ts id="0tqmqp"
export const features = {
  blog: false,
  pricing: false,
  faq: false,
  caseStudies: false,
  servicePages: false,
  testimonials: false,
  newsletter: false,
  languageSwitcher: false,
};
```

## 5. Project Structure

```txt id="lljq0b"
src/
  assets/
  components/
    ui/
    forms/
    media/
    navigation/
    seo/
  config/
    site.config.ts
    brand.ts
    features.ts
    navigation.ts
    seo.ts
    social.ts
  content/
    site/
      home.ts
      about.ts
      services.ts
      contact.ts
      shared.ts
    blog/
    case-studies/
  layouts/
    MarketingLayout.astro
    SimplePageLayout.astro
    ContactLayout.astro
    LegalLayout.astro
  pages/
    index.astro
    about.astro
    services/
      index.astro
      [slug].astro
    contact.astro
    privacy.astro
    terms.astro
    404.astro
  sections/
    hero/
    services/
    process/
    faq/
    cta/
    testimonials/
    pricing/
    about/
    contact/
    media/
  styles/
    global.css
    tokens.css
    typography.css
  utils/
    cn.ts
    format.ts
    seo.ts
    featureFlags.ts
  types/
    site.ts
    content.ts
    sections.ts
```

## 6. Config System

Use a central config that imports smaller files.

```ts id="1z36ti"
// src/config/site.config.ts
import { brand } from './brand';
import { features } from './features';
import { navigation } from './navigation';
import { seo } from './seo';
import { socialLinks } from './social';

export const siteConfig = {
  brand,
  features,
  navigation,
  seo,
  socialLinks,
};
```

## 7. Brand Config

```ts id="kd1brb"
export const brand = {
  name: 'Project Name',
  tagline: 'Clear, calm, premium websites.',
  description: 'A short description of the project.',
  url: 'https://example.com',

  language: 'en',
  locale: 'en_US',
  swedishReady: true,

  logo: {
    type: 'text',
    text: 'Project Name',
    image: null,
  },

  accentColor: {
    name: 'default',
    hex: '#111827',
  },

  contact: {
    email: 'hello@example.com',
    phone: '',
    address: '',
  },
};
```

## 8. Components

Build these reusable components:

```txt id="vnhm0d"
Button
Badge
Card
Container
ContainerNarrow
ContainerWide
Section
SectionHeader
Typography
OptimizedImage
AspectRatio
FormField
ContactForm
Header
MobileMenu
Footer
Breadcrumbs
SEO
AnalyticsPlaceholder
CookiePlaceholder
LanguageSwitcherPlaceholder
```

No UI component library.

Use custom components only.

## 9. Sections

Build reusable, config-driven sections:

```txt id="mk1590"
PremiumMinimalHero
ServicesSection
BenefitsSection
ProcessSection
FAQSection
CTASection
TestimonialsPlaceholder
PricingPlaceholder
LogoCloudPlaceholder
StatsPlaceholder
TrustBadgesPlaceholder
ContactSplitSection
NewsletterPlaceholder
VideoSection
EmbedSection
MapPlaceholder
```

Core pages should use manual composition.

Also include a hybrid `SectionRenderer` for fast AI-generated pages.

## 10. Content Strategy

Content should live mostly in config/content files, not inside components.

Example:

```txt id="7v18tj"
src/content/site/home.ts
src/content/site/about.ts
src/content/site/services.ts
src/content/site/contact.ts
src/content/site/shared.ts
```

Rules:

```txt id="s4w02w"
Reusable components must not hardcode project-specific text.
Pages compose sections.
Sections receive content through props/config.
Brand info comes from brand config.
Navigation comes from navigation config.
Footer comes from footer/navigation/social config.
```

## 11. Forms

Include:

```txt id="xej2th"
Contact form UI
Custom lightweight validation
Required field states
Error messages
Success message
Loading/disabled state
No backend submission
```

No Formspree, no Netlify Forms, no server action by default.

## 12. SEO

Include:

```txt id="1tfk6x"
central SEO config
per-page metadata override
title
description
canonical URL
Open Graph
Twitter/X cards
theme color
robots.txt
sitemap
social preview placeholder
```

Use:

```txt id="709pkp"
/public/og/og-image.png
```

## 13. Accessibility

Include:

```txt id="rndkuw"
semantic HTML
skip link
keyboard-friendly nav
visible focus states
reduced motion support
form labels
error text near fields
ARIA only when needed
contrast-safe defaults
```

## 14. Performance

Use:

```txt id="w6oc12"
Astro image handling
minimal JS
lazy loading
font optimization
CSS-only animations
no animation library
no React by default
```

## 15. Icons

Use **Heroicons-style icons**.

Avoid Lucide as default.

Icon system should be swappable and config-friendly.

## 16. Optional Content

Blog:

```txt id="i01m1i"
disabled by default
Astro content collection
Markdown only
draft flag support
RSS enabled only when blog is enabled
```

Case studies:

```txt id="7hv0wo"
disabled by default
listing page prepared
detail pages only for selected projects
content collection
strong frontmatter
```

Frontmatter:

```yaml id="nv51yt"
title:
description:
date:
draft:
image:
tags:
seo:
```

## 17. Docs to Include

```txt id="y3yklh"
README.md
PROJECT_RULES.md
AI_GUIDE.md
NEW_PROJECT_INTAKE.md
CUSTOMIZATION_CHECKLIST.md
DESIGN_REVIEW_CHECKLIST.md
LAUNCH_CHECKLIST.md
SECURITY_CHECKLIST.md
CHANGELOG.md
```

## 18. AI Guardrails

Include rules like:

```txt id="9jhzw2"
Do not add fake testimonials.
Do not add fake client logos.
Do not use generic AI gradients.
Do not add random icon grids.
Do not hardcode brand content in reusable components.
Do not add unnecessary dependencies.
Do not install React unless the project needs it.
Do not make every card rounded and shadowed.
Do not create bloated sections.
Prefer strong typography and spacing over decoration.
```

## 19. Tooling

Package scripts:

```json id="my68bz"
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build",
    "preview": "astro preview",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "check": "astro check"
  }
}
```

Include:

```txt id="w8de76"
.editorconfig
.prettierrc
.eslintrc
.gitignore
.vscode/extensions.json
.vscode/settings.json
.github/workflows/ci.yml
.env.example
```

CI should run:

```txt id="1chhqd"
pnpm install
pnpm lint
pnpm format:check
pnpm build
```

## 20. Final Build Prompt

Use this as the build-agent prompt:

:::writing{variant="standard" id="48291"}
Build a reusable Astro + Tailwind CSS website starter template based on this specification.

Create a minimal-premium, neutral-first, AI-friendly website foundation for flexible business/service websites. Use Astro, Tailwind CSS, TypeScript, pnpm, Prettier, ESLint, and light TypeScript. Do not install React by default. React should only be documented as optional.

The template should feel polished, calm, modern, and premium without looking like a generic AI-generated SaaS template. Avoid purple/blue gradients, glowing cards, fake testimonials, fake logos, excessive icons, over-rounded UI, stock-looking sections, and decorative clutter. Prioritize typography, spacing, alignment, hierarchy, accessibility, and reusable structure.

Use Manrope as the default font, with Inter/system sans as fallback. Use a neutral-first color palette with one configurable accent color. Implement design tokens using CSS variables plus Tailwind tokens. Light mode should be the default. Dark mode can be prepared for later but should not be fully implemented unless simple and non-invasive.

Use this folder structure:

src/
assets/
components/
ui/
forms/
media/
navigation/
seo/
config/
site.config.ts
brand.ts
features.ts
navigation.ts
seo.ts
social.ts
content/
site/
home.ts
about.ts
services.ts
contact.ts
shared.ts
blog/
case-studies/
layouts/
MarketingLayout.astro
SimplePageLayout.astro
ContactLayout.astro
LegalLayout.astro
pages/
index.astro
about.astro
services/
index.astro
[slug].astro
contact.astro
privacy.astro
terms.astro
404.astro
sections/
hero/
services/
process/
faq/
cta/
testimonials/
pricing/
about/
contact/
media/
styles/
global.css
tokens.css
typography.css
utils/
cn.ts
format.ts
seo.ts
featureFlags.ts
types/
site.ts
content.ts
sections.ts

Core active pages should be Home, About, Services, Contact, Privacy, Terms, and 404. Optional routes should be prepared but disabled by feature flags: Blog, Pricing, FAQ, Case Studies, Service Detail Pages, and Case Study Detail Pages.

Create a central config system:

- src/config/site.config.ts
- src/config/brand.ts
- src/config/features.ts
- src/config/navigation.ts
- src/config/seo.ts
- src/config/social.ts

The brand config should control site name, tagline, description, URL, language, locale, Swedish-ready metadata structure, logo type, logo text/image, accent color, contact email, phone, address, and social links. The feature config should control blog, pricing, FAQ, caseStudies, servicePages, testimonials, newsletter, languageSwitcher, analytics, cookieBanner, and optional transitions.

Navigation and footer links should be config-driven and feature-aware. External links should support newTab true/false.

Create reusable components:

- Button
- Badge
- Card
- Container
- ContainerNarrow
- ContainerWide
- Section
- SectionHeader
- Typography presets
- OptimizedImage
- AspectRatio
- FormField
- ContactForm
- Header
- Full-screen MobileMenu
- Footer
- Breadcrumbs
- SEO
- AnalyticsPlaceholder
- CookiePlaceholder
- LanguageSwitcherPlaceholder

Create reusable sections:

- PremiumMinimalHero
- ServicesSection
- BenefitsSection
- ProcessSection
- FAQSection
- CTASection
- TestimonialsPlaceholder
- PricingPlaceholder
- LogoCloudPlaceholder
- StatsPlaceholder
- TrustBadgesPlaceholder
- ContactSplitSection
- NewsletterPlaceholder
- PrivacyFriendlyVideoSection
- PrivacyFriendlyEmbedSection
- MapPlaceholder

Core pages should use manual section composition for quality. Also include a hybrid SectionRenderer that can render known sections from config for faster AI-generated pages.

Content should live mostly in config/content files, not hardcoded inside reusable components. Use:

- src/content/site/home.ts
- src/content/site/about.ts
- src/content/site/services.ts
- src/content/site/contact.ts
- src/content/site/shared.ts

Use strong reusable TypeScript types for buttons, SEO metadata, sections, services, FAQs, testimonials, CTAs, navigation links, feature flags, and social links. Do not add Zod or schema validation. TypeScript is enough.

Build the contact form with UI-only submission, custom lightweight validation, required fields, error states, success state, loading/disabled state, and inline messages. Do not connect a backend.

Include strong SEO defaults: title, description, canonical URL, Open Graph, Twitter/X cards, theme color, sitemap, robots.txt, and social preview placeholder at /public/og/og-image.png.

Include accessibility defaults: semantic HTML, skip link, keyboard-friendly navigation, visible focus states, prefers-reduced-motion support, labels, inline form errors, ARIA only where needed, and contrast-safe defaults.

Use Astro image handling for normal site UI images. Include practical aspect-ratio helpers for hero, card, thumbnail, logo, avatar, and case-study cover. Blog/case-study inline content images can be handled separately and simply.

Use Heroicons-style icons as the default icon style. Do not use Lucide by default.

Blog should be disabled by default but prepared with Astro content collections, Markdown only, strong frontmatter, draft handling, and RSS enabled only when features.blog is true. Case studies should also use content collections and be disabled by default. Frontmatter should support title, description, date, draft, image, tags, and seo.

Include docs:

- README.md
- PROJECT_RULES.md
- AI_GUIDE.md
- NEW_PROJECT_INTAKE.md
- CUSTOMIZATION_CHECKLIST.md
- DESIGN_REVIEW_CHECKLIST.md
- LAUNCH_CHECKLIST.md
- SECURITY_CHECKLIST.md
- CHANGELOG.md

Include AI-friendly guardrails in PROJECT_RULES.md and AI_GUIDE.md:

- Do not add fake testimonials.
- Do not add fake client logos.
- Do not use generic AI gradients.
- Do not add random icon grids.
- Do not hardcode brand content in reusable components.
- Do not add unnecessary dependencies.
- Do not install React unless the project needs it.
- Do not make every card rounded and shadowed.
- Do not create bloated sections.
- Prefer strong typography and spacing over decoration.
- Keep page files mostly layout composition.
- Keep reusable UI generic.
- Keep project-specific content in config/content files.

Include tooling:

- .editorconfig
- .prettierrc
- ESLint config
- .gitignore
- .vscode/extensions.json
- .vscode/settings.json
- .github/workflows/ci.yml
- .env.example

Use pnpm. Add scripts:

- dev
- build
- preview
- lint
- format
- format:check
- check

CI should run pnpm install, pnpm lint, pnpm format:check, and pnpm build.

Include a private-use note instead of an open-source license. Include credits in README only. Include dependency update notes, security checklist, basic security headers docs, browser QA checklist, launch checklist, and visual design review checklist.

The final result should be a clean, reusable starter repo that can be copied for many new websites and safely customized by AI without creating messy, generic, or bloated output.
:::
