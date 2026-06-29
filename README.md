# Astro Business Starter

A minimal-premium Astro and Tailwind starter for service and business websites. It ships with neutral content, typed configuration, accessible components, SEO defaults, feature-gated optional routes, and no React.

## Start

Node.js 22 is required. Run `nvm use` before installing dependencies.

```powershell
pnpm install
pnpm dev
```

Before editing components, work through `NEW_PROJECT_INTAKE.md` and `CUSTOMIZATION_CHECKLIST.md`. Most project content belongs in `src/config/` and `src/content/site/`.

## Commands

- `pnpm dev` — local development
- `pnpm build` — type-check and build
- `pnpm preview` — preview the production build
- `pnpm lint` — ESLint
- `pnpm format` / `pnpm format:check` — Prettier
- `pnpm test` — lightweight contact-validation test
- `pnpm check` — Astro type checking

## Optional features

Flags live in `src/config/features.ts`. Disabled dynamic features generate no pages. Add real content before enabling blog, case studies, service details, testimonials, pricing, FAQ, newsletter, analytics, or cookie UI.

Blog and case-study Markdown support these frontmatter fields:

```yaml
title: A useful title
description: A concise description
date: 2026-01-01
draft: true
image: /images/example.jpg
tags: [example]
seo:
  title: Optional search title
  description: Optional search description
```

The project intentionally uses TypeScript rather than an added schema dependency. Content authors must follow this shape.

## React

React is not installed. Add `@astrojs/react`, `react`, and `react-dom` only when a component genuinely needs persistent client state that plain Astro and browser APIs cannot cover.

## Fonts and images

Manrope loads from Google Fonts for a copy-ready default. Self-host it when privacy, resilience, or performance requirements justify that work. Use Astro image imports for local UI images; Markdown body images can stay simple.

## Private use

No open-source license is included. See `PRIVATE_USE.md`.

## Credits

Built with [Astro](https://astro.build/) and [Tailwind CSS](https://tailwindcss.com/). The small inline SVG icons follow the visual conventions of Heroicons without installing an icon package.
