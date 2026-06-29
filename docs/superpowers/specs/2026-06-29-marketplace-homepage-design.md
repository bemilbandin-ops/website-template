# Marketplace Homepage Design

**Approved reference:** `docs/superpowers/specs/assets/marketplace-homepage-concept.png`

## Goal

Replace the generic marketing homepage with a dark, offer-first game marketplace that makes the product understandable in one viewport.

## Structure

1. Compact header with PlayRewards, Games, Surveys, How it works, search, login, and create-account action.
2. Short promotional banner with one CTA and a three-panel game-art montage.
3. Game-offer marketplace above the fold: categories, sorting, desktop filters, and a dense four-column offer grid.
4. Trust strip for verified tracking, reward status, and manual payout review.
5. Compact quick-wins rail.
6. Four-step rewards process.
7. Closing CTA and minimal footer.

## Design system

- Canvas: near-black midnight navy `#030d16`.
- Surface: `#0a1825`; raised surface: `#101f2d`; border: `#294052`.
- Text: warm white `#f4f6f3`; muted: `#a9b4bd`.
- Accent: electric chartreuse `#d8ff3e`; accent text: `#061008`.
- Typography: Manrope, with compact UI labels and large but restrained marketplace headings.
- Corners: 10-14px; thin borders; almost no shadows; no gradients except subtle image-edge blending.
- Card anatomy: 4:3 image, title, milestone, platform/progress row, reward value, action.
- Icons: simple consistent outline SVGs; no decorative icon clutter.

## Content and honesty

The page keeps the approved marketplace density and reward labels, but pre-login listings are explicitly identified as sample offers. Availability and final reward values are shown after sign-in through the configured provider. No fake member counts, guaranteed earnings, or live-provider claims.

## Interaction

- Search filters cards by title and milestone.
- Category tabs filter the offer grid.
- Platform, reward, and completion-time controls filter locally.
- Sorting changes card order.
- Clear filters restores the default view.
- Offer actions route guests to account creation.
- Controls remain keyboard accessible and announce the result count.

## Responsive behavior

- Desktop: filter sidebar plus four-column grid.
- Tablet: filters become a horizontal panel and cards use two columns.
- Mobile: header wraps, banner artwork moves below copy, controls stack, and cards use one column.

## Scope

This pass replaces the public homepage only. Authenticated dashboard/admin layouts and provider behavior remain unchanged.

## Verification

- Compare desktop and mobile screenshots to the approved reference.
- Check first-viewport marketplace identity, card density, typography, palette, image treatment, and spacing.
- Exercise search, category, filter, sort, and clear interactions.
- Run tests, lint, format check, Astro check, and build.
