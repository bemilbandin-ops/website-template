# Project Rules

## Structure

- Keep page files focused on metadata and section composition.
- Keep reusable UI generic and project-specific content in `src/config/` or `src/content/site/`.
- Reuse existing components and tokens before adding files, variants, or dependencies.
- Keep optional features disabled until their real content and integrations are complete.

## Design guardrails

- Do not add fake testimonials or client logos.
- Do not invent metrics, certifications, awards, customers, or trust claims.
- Do not use generic AI gradients, glowing cards, decorative orbs, or random icon grids.
- Do not make every card rounded and shadowed.
- Do not create bloated sections or repeat the same section formula down a page.
- Prefer strong typography, spacing, alignment, and hierarchy over decoration.
- Keep the neutral palette and use one intentional accent.

## Engineering guardrails

- Do not hardcode brand content in reusable components.
- Do not add unnecessary dependencies.
- Do not install React unless a concrete interaction needs it.
- Prefer Astro, semantic HTML, CSS, and browser APIs before client frameworks.
- Preserve keyboard access, visible focus, contrast, labels, errors, and reduced-motion support.
- Never imply the demo contact form sends data. Connect and test a backend before launch.
