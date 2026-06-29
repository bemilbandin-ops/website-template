import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path: string) => readFileSync(path, 'utf8');

test('launch surfaces contain real legal, support, consent, and empty-state copy', () => {
  const customerCopy = [
    'src/pages/terms.astro',
    'src/pages/privacy.astro',
    'src/content/site/contact.ts',
    'src/content/site/shared.ts',
    'src/sections/contact/ContactSplitSection.astro',
    'src/config/app.config.ts',
    'src/config/brand.ts',
  ]
    .map(read)
    .join('\n');

  assert.doesNotMatch(
    customerCopy,
    /starter|template notice|replace this|support@example\.com|https:\/\/example\.com/i,
  );
  assert.match(read('src/pages/terms.astro'), /Rewards are not\s+guaranteed/i);
  assert.match(read('src/pages/privacy.astro'), /Your privacy rights/i);

  const cookieNotice = read('src/components/seo/CookieNotice.astro');
  assert.match(cookieNotice, /data-cookie-choice="accepted"/);
  assert.match(cookieNotice, /data-cookie-choice="declined"/);
  assert.match(cookieNotice, /\/privacy/);

  const appLayout = read('src/layouts/AppLayout.astro');
  assert.match(appLayout, /href="\/terms"/);
  assert.match(appLayout, /href="\/privacy"/);
  assert.match(appLayout, /href="\/contact"/);

  assert.match(read('src/components/admin/UserTable.astro'), /No users found/);
  assert.match(
    read('src/pages/admin/transactions.astro'),
    /No transactions found/,
  );
});

test('homepage is an offer-first game marketplace', () => {
  const homepage = read('src/pages/index.astro');

  assert.match(homepage, /MarketplaceHome/);
  assert.match(homepage, /MarketplaceLayout/);
  assert.match(
    read('src/sections/marketplace/MarketplaceHome.astro'),
    /Game offers/,
  );
  assert.match(
    read('src/sections/marketplace/MarketplaceHome.astro'),
    /data-marketplace-search/,
  );
  assert.match(
    read('src/sections/marketplace/MarketplaceHome.astro'),
    /Sample offers/i,
  );
});

test('public and authenticated pages share the marketplace design system', () => {
  const layouts = [
    read('src/layouts/MarketingLayout.astro'),
    read('src/layouts/AppLayout.astro'),
  ];

  for (const layout of layouts) {
    assert.match(layout, /styles\/marketplace\.css/);
    assert.match(layout, /class="marketplace-body"/);
  }

  const tokens = read('src/styles/tokens.css');
  assert.match(tokens, /--canvas:\s*#030d16/);
  assert.match(tokens, /--accent:\s*#d8ff3e/);
});
