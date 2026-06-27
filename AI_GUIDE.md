# AI Customization Guide

Read `PROJECT_RULES.md`, `src/config/`, and the target page before editing.

1. Replace brand and content data first.
2. Compose with existing layouts, sections, and primitives.
3. Add a component only when the existing system cannot express a repeated need.
4. Run `pnpm format`, `pnpm lint`, `pnpm test`, and `pnpm build` after changes.
5. Review desktop and mobile output in a real browser.

Never add fake testimonials, fake logos, invented proof, generic AI gradients, random icon grids, unnecessary dependencies, or React by default. Do not hardcode project copy into reusable UI, over-round every surface, add shadows everywhere, or inflate a page with low-value sections. Keep page files compositional, reusable UI generic, and project content in config/content modules.

When information is missing, leave an honest editor-facing placeholder or omit the section. Do not manufacture plausible business facts.
