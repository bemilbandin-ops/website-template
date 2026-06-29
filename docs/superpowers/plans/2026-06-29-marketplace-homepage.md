# Marketplace Homepage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the public homepage with the approved dark, offer-first game marketplace.

**Architecture:** Keep the Astro server application unchanged and isolate the redesign to a homepage layout, marketplace components, content data, and one scoped stylesheet. A small pure filter utility drives client-side marketplace controls and remains independently testable.

**Tech Stack:** Astro 7, TypeScript, Tailwind 4, scoped CSS, native browser APIs, Node test runner.

---

### Task 1: Marketplace filtering behavior

**Files:**

- Create: `src/utils/marketplaceFilters.ts`
- Create: `src/utils/marketplaceFilters.test.ts`

- [ ] **Step 1: Write a failing test** covering text, category, platform, reward, time, and descending reward sorting against two sample offers.
- [ ] **Step 2: Run** `node --experimental-strip-types --test src/utils/marketplaceFilters.test.ts` and confirm the missing implementation fails.
- [ ] **Step 3: Implement** one `filterAndSortOffers(offers, filters)` pure function using `filter`, `includes`, and `sort`.
- [ ] **Step 4: Re-run the focused test** and confirm it passes.

### Task 2: Marketplace content and generated art

**Files:**

- Create: `public/images/marketplace/game-offers-atlas.png`
- Create: `src/content/site/marketplace.ts`

- [ ] **Step 1: Generate** one coordinated eight-cover game-art atlas matching the accepted dark marketplace concept.
- [ ] **Step 2: Define** eight sample offers with title, milestone, platform, points, days, category, and atlas position; define five quick-win entries reusing those covers.
- [ ] **Step 3: Keep** all listing copy explicitly sample/preview content and route actions to `/account/register`.

### Task 3: Marketplace components

**Files:**

- Create: `src/components/marketplace/MarketplaceHeader.astro`
- Create: `src/components/marketplace/OfferCard.astro`
- Create: `src/sections/marketplace/MarketplaceHome.astro`
- Create: `src/styles/marketplace.css`

- [ ] **Step 1: Build** the compact header and responsive search control with the accepted nav labels.
- [ ] **Step 2: Build** the short promotional banner and three-panel atlas montage.
- [ ] **Step 3: Build** the category toolbar, native filter controls, four-column offer grid, and result status.
- [ ] **Step 4: Build** the trust strip, quick-win rail, four-step process, closing CTA, and footer.
- [ ] **Step 5: Add** native client-side search/filter/sort/clear behavior using `filterAndSortOffers`.
- [ ] **Step 6: Implement** desktop, tablet, and mobile breakpoints in the scoped stylesheet.

### Task 4: Homepage integration

**Files:**

- Create: `src/layouts/MarketplaceLayout.astro`
- Modify: `src/pages/index.astro`
- Modify: `src/utils/launchContent.test.ts`

- [ ] **Step 1: Extend the launch-content test** to require the marketplace heading, filters, sample-offer disclosure, and create-account route.
- [ ] **Step 2: Run the launch test** and confirm it fails before homepage integration.
- [ ] **Step 3: Build** `MarketplaceLayout.astro` with SEO, skip link, global styles, scoped marketplace styles, and conditional cookie notice.
- [ ] **Step 4: Replace** the old homepage section stack with `MarketplaceHome` inside the new layout.
- [ ] **Step 5: Re-run** the launch-content and marketplace-filter tests.

### Task 5: Visual and release verification

**Files:**

- Compare: `docs/superpowers/specs/assets/marketplace-homepage-concept.png`
- Verify: rendered `/`

- [ ] **Step 1: Run** `pnpm test`, `pnpm lint`, `pnpm format:check`, and `pnpm build` under Node 22.
- [ ] **Step 2: Capture** desktop and mobile screenshots with Browser/IAB or Playwright fallback.
- [ ] **Step 3: Exercise** search, category, platform, sorting, and clear controls and confirm visible card changes.
- [ ] **Step 4: Compare** the accepted concept and latest desktop screenshot with `view_image`; fix mismatches in copy, layout, typography, palette, imagery, spacing, and card density.
- [ ] **Step 5: Remove** temporary screenshot and QA artifacts outside the accepted concept reference.
