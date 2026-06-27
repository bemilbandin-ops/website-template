# Launch Checklist

## Content and design

- [ ] Final copy, links, contact details, images, metadata, and social preview approved
- [ ] No template notes, demo claims, empty links, or disabled-feature references remain
- [ ] Desktop, tablet, and phone layouts pass `DESIGN_REVIEW_CHECKLIST.md`

## Browser QA

- [ ] Current Chrome, Firefox, Safari, and Edge checked
- [ ] Keyboard-only navigation and visible focus checked
- [ ] Mobile menu, contact validation, success and failure paths checked
- [ ] 404, canonical URLs, robots, sitemap, Open Graph, and X card checked
- [ ] No console errors, broken assets, horizontal overflow, or layout shift

## Release

- [ ] `pnpm lint`, `pnpm format:check`, `pnpm test`, and `pnpm build` pass
- [ ] Production URL, redirects, DNS, HTTPS, monitoring, and rollback owner confirmed
- [ ] Privacy policy, terms, consent behavior, and form data handling approved
