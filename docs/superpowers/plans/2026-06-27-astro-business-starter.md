# Astro Business Starter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a launch-ready, rebrandable Astro and Tailwind business-site starter with typed content, accessible interactions, SEO defaults, optional content routes, and AI-safe documentation.

**Architecture:** Static Astro pages manually compose small reusable components and sections. Typed config/content modules provide project data, while Astro dynamic route generation omits disabled features. Plain browser JavaScript handles the only two interactive surfaces: navigation and the UI-only contact form.

**Tech Stack:** Astro, Tailwind CSS 4 through `@tailwindcss/vite`, TypeScript, pnpm, ESLint flat config, Prettier, Node's built-in test runner, and `@astrojs/sitemap`.

---

### Task 1: Project foundation

**Files:**

- Create: `package.json`, `pnpm-lock.yaml`, `astro.config.ts`, `tsconfig.json`, `eslint.config.js`
- Create: `.editorconfig`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.env.example`
- Create: `.vscode/extensions.json`, `.vscode/settings.json`, `.github/workflows/ci.yml`

- [ ] **Step 1: Define the minimal dependency surface**

Use Astro, its check and sitemap packages, Tailwind's Vite plugin, and only the lint/format packages needed by the requested scripts. Do not install React, an icon package, a component library, an animation package, or a test framework.

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build",
    "preview": "astro preview",
    "test": "node --experimental-strip-types --test src/utils/contactValidation.test.ts",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "check": "astro check"
  }
}
```

- [ ] **Step 2: Configure Astro and Tailwind**

Set `site` to `https://example.com`, add `sitemap()`, and register `tailwindcss()` through Vite. Keep static output.

```ts
export default defineConfig({
  site: 'https://example.com',
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
});
```

- [ ] **Step 3: Configure tooling and CI**

Use ESLint's current flat configuration with `eslint-plugin-astro` and `typescript-eslint`. CI uses Node 22 and pnpm, then runs install, lint, format check, test, and build.

- [ ] **Step 4: Install and verify the toolchain**

Run: `pnpm install`

Expected: a lockfile is created with no React dependency.

### Task 2: Types, configuration, and content

**Files:**

- Create: `src/types/site.ts`, `src/types/content.ts`, `src/types/sections.ts`
- Create: `src/config/brand.ts`, `src/config/features.ts`, `src/config/navigation.ts`, `src/config/seo.ts`, `src/config/social.ts`, `src/config/site.config.ts`
- Create: `src/content/site/home.ts`, `src/content/site/about.ts`, `src/content/site/services.ts`, `src/content/site/contact.ts`, `src/content/site/shared.ts`
- Create: `src/utils/cn.ts`, `src/utils/format.ts`, `src/utils/seo.ts`, `src/utils/featureFlags.ts`

- [ ] **Step 1: Define concrete shared types**

Create types for links, buttons, metadata, feature flags, social links, services, FAQs, testimonials, calls to action, and the supported renderer sections. Use discriminated unions for renderer input.

```ts
export type SectionConfig =
  | { type: 'services'; content: ServicesSectionContent }
  | { type: 'benefits'; content: BenefitsSectionContent }
  | { type: 'process'; content: ProcessSectionContent }
  | { type: 'faq'; content: FAQSectionContent }
  | { type: 'cta'; content: CTA };
```

- [ ] **Step 2: Add neutral rebrandable config**

Set the default brand to `Project Name`, centralize language/locale, logo mode, contact fields, accent, social links, flags, navigation, footer links, and SEO. All optional feature flags default to `false`.

- [ ] **Step 3: Add feature-aware navigation**

Implement one filter that removes any link whose optional feature is disabled and preserves `newTab` metadata.

```ts
export const enabledLinks = (links: NavigationLink[], flags: FeatureFlags) =>
  links.filter((link) => !link.feature || flags[link.feature]);
```

- [ ] **Step 4: Add page content modules**

Provide useful neutral copy for Home, About, Services, Contact, legal/shared content. Do not include invented testimonials, clients, metrics, certifications, or claims.

### Task 3: Design tokens and UI primitives

**Files:**

- Create: `src/styles/tokens.css`, `src/styles/typography.css`, `src/styles/global.css`
- Create: `src/components/ui/Button.astro`, `Badge.astro`, `Card.astro`, `Container.astro`, `ContainerNarrow.astro`, `ContainerWide.astro`, `Section.astro`, `SectionHeader.astro`, `Typography.astro`
- Create: `src/components/media/AspectRatio.astro`, `OptimizedImage.astro`

- [ ] **Step 1: Establish the editorial-neutral token set**

Define CSS variables for neutral canvas/surfaces/text/borders, one accent, three container widths, focus ring, modest radii, and section spacing. Expose them to Tailwind using `@theme inline`.

```css
@import 'tailwindcss';

@theme inline {
  --color-accent: var(--accent);
  --font-sans: var(--font-sans);
}
```

- [ ] **Step 2: Add global accessibility behavior**

Add focus-visible styles, skip-link behavior, selection colors, readable defaults, and a reduced-motion media query. Import Manrope from Google Fonts with system fallbacks and document that self-hosting is preferred for strict privacy deployments.

- [ ] **Step 3: Build primitives**

Keep props small and variants finite. Use plain SVG only for directional icons. Implement aspect ratios for hero, card, thumbnail, logo, avatar, and case-study cover; use Astro's `Image` component for imported image metadata and plain lazy `<img>` for remote URLs.

### Task 4: Navigation, footer, SEO, and layouts

**Files:**

- Create: `src/components/navigation/Header.astro`, `MobileMenu.astro`, `Footer.astro`, `Breadcrumbs.astro`
- Create: `src/components/seo/SEO.astro`, `AnalyticsPlaceholder.astro`, `CookiePlaceholder.astro`, `LanguageSwitcherPlaceholder.astro`
- Create: `src/layouts/MarketingLayout.astro`, `SimplePageLayout.astro`, `ContactLayout.astro`, `LegalLayout.astro`

- [ ] **Step 1: Build accessible navigation**

Use one desktop nav and one full-screen mobile panel sourced from filtered config links. The native button exposes `aria-expanded` and `aria-controls`; a short script toggles state, locks body scroll, handles Escape, and returns focus.

- [ ] **Step 2: Build the config-driven footer and breadcrumbs**

Render only supplied contact/social values. Apply safe external-link attributes when `newTab` is true.

- [ ] **Step 3: Build SEO metadata merging**

Merge global and per-page title/description/image/canonical values. Output canonical, robots, Open Graph, X card, locale, theme-color, and sitemap discovery tags.

- [ ] **Step 4: Build layouts**

All layouts provide skip navigation, Header, semantic main content, Footer, and optional placeholders controlled by flags. Specialized layouts change only content width/composition.

### Task 5: Contact validation and form

**Files:**

- Create: `src/utils/contactValidation.test.ts`
- Create: `src/utils/contactValidation.ts`
- Create: `src/components/forms/FormField.astro`, `ContactForm.astro`

- [ ] **Step 1: Write the failing validation test**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateContact } from './contactValidation.ts';

test('requires a name, valid email, and message', () => {
  assert.deepEqual(validateContact({ name: '', email: 'bad', message: '' }), {
    name: 'Enter your name.',
    email: 'Enter a valid email address.',
    message: 'Enter a message.',
  });
  assert.deepEqual(
    validateContact({
      name: 'Ada',
      email: 'ada@example.com',
      message: 'Hello',
    }),
    {},
  );
});
```

- [ ] **Step 2: Run the test and confirm red**

Run: `pnpm test`

Expected: failure because `contactValidation.ts` does not exist.

- [ ] **Step 3: Implement the minimal validator**

Return a keyed error object for blank name/message and an invalid email. Trim values before checking.

- [ ] **Step 4: Run the test and confirm green**

Run: `pnpm test`

Expected: one passing test.

- [ ] **Step 5: Build the UI-only form**

Use labeled fields, inline errors, an `aria-live` status, loading/disabled state, and a short simulated delay before success. Clearly state that production projects must connect an approved backend before launch.

### Task 6: Reusable sections and renderer

**Files:**

- Create section components under `src/sections/{hero,services,process,faq,cta,testimonials,pricing,about,contact,media}/`
- Create: `src/sections/SectionRenderer.astro`

- [ ] **Step 1: Build active content sections**

Implement `PremiumMinimalHero`, `ServicesSection`, `BenefitsSection`, `ProcessSection`, `FAQSection`, `CTASection`, and `ContactSplitSection` from passed content only.

- [ ] **Step 2: Build honest placeholders**

Implement testimonials, pricing, logos, stats, trust badges, newsletter, map, privacy-friendly video, and privacy-friendly embed placeholders. Each component accepts props and either renders supplied approved data or a clearly labeled development placeholder; no fake proof is shipped.

- [ ] **Step 3: Build the renderer**

Switch over the five known section types. Exhaustiveness is enforced with `never`; unsupported dynamic component registries are intentionally omitted.

### Task 7: Routes, optional content, and public files

**Files:**

- Create: `src/pages/index.astro`, `about.astro`, `contact.astro`, `privacy.astro`, `terms.astro`, `404.astro`
- Create: `src/pages/services/index.astro`, `src/pages/services/[slug].astro`, `src/pages/[...optional].astro`, `src/pages/blog/[...slug].astro`, `src/pages/work/[...slug].astro`, `src/pages/robots.txt.ts`
- Create: `src/content.config.ts`, `src/content/blog/.gitkeep`, `src/content/case-studies/.gitkeep`
- Create: `public/og/og-image.png`

- [ ] **Step 1: Compose core pages manually**

Build Home, About, Services, Contact, Privacy, Terms, and 404 from the approved layouts, sections, and content modules. Keep route files limited to metadata and composition.

- [ ] **Step 2: Gate optional routes at build time**

The optional catch-all returns paths only for enabled pricing and FAQ pages. Service, blog, and work dynamic routes return empty path arrays while their flags are false.

```ts
export function getStaticPaths() {
  return features.servicePages
    ? services.map(({ slug }) => ({ params: { slug } }))
    : [];
}
```

- [ ] **Step 3: Prepare Markdown collections**

Use Astro's built-in `glob` loader for `src/content/blog/**/*.md` and `src/content/case-studies/**/*.md`. Do not add Zod. Route loaders filter drafts and run only when the matching feature is enabled.

- [ ] **Step 4: Add crawl assets**

Generate robots text from Astro's configured site URL and include the sitemap index. Add a valid neutral 1200x630 PNG social-preview placeholder.

### Task 8: Documentation and release verification

**Files:**

- Create: `README.md`, `PROJECT_RULES.md`, `AI_GUIDE.md`, `NEW_PROJECT_INTAKE.md`, `CUSTOMIZATION_CHECKLIST.md`, `DESIGN_REVIEW_CHECKLIST.md`, `LAUNCH_CHECKLIST.md`, `SECURITY_CHECKLIST.md`, `CHANGELOG.md`, `PRIVATE_USE.md`

- [ ] **Step 1: Write concise operating docs**

Document setup, rebranding order, optional React installation, feature activation, dependency updates, content collections, form-backend requirement, privacy, browser QA, basic security headers, launch review, design review, and credits. State private use instead of adding an open-source license.

- [ ] **Step 2: Add AI guardrails**

Copy every guardrail from the approved brief into `PROJECT_RULES.md` and `AI_GUIDE.md`, plus the directory ownership rules that keep page files compositional and reusable UI generic.

- [ ] **Step 3: Run automated verification**

Run in order:

```powershell
pnpm format
pnpm lint
pnpm test
pnpm check
pnpm build
```

Expected: every command exits 0 and the production build contains all core routes but no disabled optional route pages.

- [ ] **Step 4: Run browser QA**

Verify desktop and mobile Home, About, Services, Contact, Privacy, Terms, and 404; full-screen navigation; contact-form invalid and success states; keyboard focus; overflow; metadata; and console errors. Capture the final Home page at desktop and mobile widths for visual inspection.

## Plan Self-Review

- Every requested active page, component family, section, config module, content module, optional feature, document, and tool is assigned to a task.
- The only deliberate modernization is `eslint.config.js` instead of legacy `.eslintrc`, because current ESLint uses flat config.
- No unrequested runtime framework, UI kit, icon package, form provider, animation library, or schema dependency is introduced.
- The workspace is not currently a Git repository, so commit steps are omitted rather than initializing source control without authorization.
