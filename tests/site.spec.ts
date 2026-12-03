import { expect, test } from '@playwright/test';

const base = '/s235038-gta6-tw-guide/';
const release = `${base}guides/release-platforms/`;
const spoiler = `${base}guides/chapter-1-plumbing/`;

test('homepage, article and 404 fit the viewport with their production assets', async ({ page }, testInfo) => {
  const failedAssets: string[] = [];
  const scriptErrors: string[] = [];
  const assetTypes = new Set<string>();

  page.on('pageerror', (error) => scriptErrors.push(error.message));
  page.on('requestfailed', (request) => {
    if (['script', 'stylesheet', 'image'].includes(request.resourceType())) {
      failedAssets.push(`${request.url()} (${request.failure()?.errorText})`);
    }
  });
  page.on('response', (response) => {
    const type = response.request().resourceType();
    if (['script', 'stylesheet', 'image'].includes(type)) {
      if (!response.ok()) failedAssets.push(`${response.url()} (HTTP ${response.status()})`);
      else assetTypes.add(type);
    }
  });

  for (const route of [base, release, `${base}missing-guide/`]) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(route.endsWith('missing-guide/') ? 404 : 200);
    await expect(page.locator('main h1')).toBeVisible();

    const size = await page.evaluate(() => ({ width: window.innerWidth, content: document.documentElement.scrollWidth }));
    expect(size.width).toBe(testInfo.project.use.viewport?.width);
    expect(size.content).toBeLessThanOrEqual(size.width + 1);
  }

  await expect(page.locator('main').getByRole('link', { name: /首頁/ }).first()).toBeVisible();
  await page.locator('main').getByRole('link', { name: /首頁/ }).first().click();
  await expect(page).toHaveURL(new RegExp(`${base}$`));
  expect([...assetTypes]).toEqual(expect.arrayContaining(['script', 'stylesheet']));
  expect(failedAssets).toEqual([]);
  expect(scriptErrors).toEqual([]);
});

test('instant query, category and tag filters update the cards and empty state', async ({ page }) => {
  await page.goto(base);
  const cards = page.locator('[data-guide-card]');
  const visibleCards = page.locator('[data-guide-card]:visible');
  const releaseCard = cards.filter({ has: page.locator(`a[href="${release}"]`) });
  const query = page.locator('#guide-query');
  const category = page.locator('#guide-category');
  const tag = page.locator('#guide-tag');
  const baseline = await visibleCards.count();
  expect(baseline).toBeGreaterThanOrEqual(4);

  await query.fill('GTA6');
  await expect(releaseCard).toBeVisible();
  await expect(releaseCard.locator('mark').first()).toHaveText(/GTA\s*6/i);
  await expect(page).toHaveURL(/\?q=GTA6/);
  await page.reload();
  await expect(query).toHaveValue('GTA6');
  await expect(releaseCard.locator('mark').first()).toHaveText(/GTA\s*6/i);
  await query.fill('UTC+8');
  await expect(releaseCard.locator('[data-match-preview] mark').first()).toHaveText('UTC+8');
  await query.fill('完全找不到的測試關鍵字xyz');
  await expect(visibleCards).toHaveCount(0);
  await expect(page.locator('[data-no-results]')).toBeVisible();
  await query.fill('');
  await expect(visibleCards).toHaveCount(baseline);
  await expect(releaseCard.locator('mark')).toHaveCount(0);

  const categoryValue = await releaseCard.getAttribute('data-category');
  expect(categoryValue).toBeTruthy();
  await category.selectOption(categoryValue!);
  await expect(releaseCard).toBeVisible();
  expect(await visibleCards.count()).toBeLessThan(baseline);
  expect(await visibleCards.evaluateAll((nodes) => nodes.every((node) => node.getAttribute('data-category') === document.querySelector<HTMLSelectElement>('#guide-category')?.value))).toBe(true);
  await category.selectOption({ index: 0 });

  const tagValues = await tag.locator('option').evaluateAll((options) => options.slice(1).map((option) => (option as HTMLOptionElement).value));
  expect(tagValues.length).toBeGreaterThan(0);
  const selectedTag = tagValues.find((value) => value === '平台') ?? tagValues[0];
  await tag.selectOption(selectedTag);
  const tagged = await visibleCards.count();
  expect(tagged).toBeGreaterThan(0);
  expect(tagged).toBeLessThan(baseline);
  await expect(page.locator('[data-search-status]')).toContainText(String(tagged));
  await page.locator('[data-clear-filters]').click();
  await expect(visibleCards).toHaveCount(baseline);
  await expect(tag).toHaveValue('');
});

test('favorites and reading progress stay in sync after refresh and navigation', async ({ page }) => {
  await page.goto(base);
  const bookmark = page.locator('[data-guide-card] [data-save="release-platforms"]');
  const filter = page.locator('[data-saved-filter]');
  await expect(bookmark).toHaveAttribute('aria-pressed', 'false');
  await bookmark.click();
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await filter.click();
  await expect(page.locator('[data-guide-card]:visible')).toHaveCount(1);
  await page.reload();
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');

  await page.locator(`[data-guide-card] a[href="${release}"]`).click();
  await expect(page).toHaveURL(new RegExp(`${release}$`));
  const articleBookmark = page.locator('main [data-save="release-platforms"]');
  const progress = page.locator('[data-progress="release-platforms"]');
  await expect(articleBookmark).toHaveAttribute('aria-pressed', 'true');
  await progress.click();
  await page.reload();
  await expect(progress).toHaveAttribute('aria-pressed', 'true');
  await articleBookmark.click();
  await page.goto(base);
  await expect(bookmark).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-progress-count]')).toContainText('已讀 1 篇');
  await expect(page.locator('[data-player-library]')).toBeVisible();
  await expect(page.locator('[data-player-read]')).toHaveText('1');
  await expect(page.locator('[data-player-saved]')).toHaveText('0');
  const progressFilter = page.locator('#guide-progress');
  await progressFilter.selectOption('read');
  await expect(page.locator('[data-guide-card]:visible')).toHaveCount(1);
  await expect(page.locator('[data-guide-card][data-id="release-platforms"] [data-guide-read]')).toBeVisible();
  await page.reload();
  await expect(progressFilter).toHaveValue('read');
  await expect(page.locator('[data-guide-card]:visible')).toHaveCount(1);
  await progressFilter.selectOption('unread');
  await expect(bookmark).toBeHidden();
  await progressFilter.selectOption('');
  await filter.click();
  await expect(page.locator('[data-no-results]')).toBeVisible();
});

test('spoiler preferences persist and article spoilers can be revealed intentionally', async ({ page }) => {
  await page.goto(base);
  await page.getByRole('link', { name: '無劇透入口' }).click();
  await expect(page).toHaveURL(/#start$/);
  await expect(page.getByRole('heading', { name: '新手必讀' })).toBeVisible();
  const toggle = page.locator('[data-spoiler-toggle]');
  const spoilerCard = page.locator('[data-guide-card][data-id="chapter-1-plumbing"]');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(spoilerCard).toBeHidden();
  await toggle.click();
  await expect(spoilerCard).toBeVisible();
  const safeFilter = page.locator('[data-spoiler-filter]');
  await safeFilter.click();
  await expect(safeFilter).toHaveAttribute('aria-pressed', 'true');
  await expect(spoilerCard).toBeHidden();
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(safeFilter).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-clear-filters]').click();
  await expect(spoilerCard).toBeVisible();
  await page.goto(spoiler);
  const body = page.locator('[data-spoiler-body]');
  await expect(body).toBeVisible();
  await toggle.click();
  await expect(body).toBeHidden();
  await expect(page.locator('[data-spoiler-gate]')).toBeVisible();
  await page.locator('[data-spoiler-reveal]').click();
  await expect(body).toBeVisible();
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(body).toBeHidden();
});


test('PS5 install guide has a working route and source-backed troubleshooting', async ({ page }) => {
  const route = `${base}guides/ps5-install-help/`;
  const response = await page.goto(route);
  expect(response?.status()).toBe(200);
  await expect(page.locator('main h1')).toContainText('PS5');
  await expect(page.locator('main article')).toContainText('下載');
  await expect(page.locator('main article')).toContainText('暫停');
  await expect(page.locator('main article')).toContainText('212 GB');
  await expect(page.locator('#sources a[href="https://www.playstation.com/zh-hant-tw/support/games/gta-vi-game/"]')).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://s235038.github.io${route}`);
  const size = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
  expect(size.content).toBeLessThanOrEqual(size.viewport + 1);
});


test('source references open separately without navigating away from the guide', async ({ page }) => {
  await page.goto(release);
  const references = page.locator('#sources a');
  expect(await references.count()).toBeGreaterThan(0);
  for (const reference of await references.all()) {
    await expect(reference).toHaveAttribute('target', '_blank');
    await expect(reference).toHaveAttribute('rel', /noopener/);
    await expect(reference).toHaveAttribute('aria-label', /另開新分頁/);
  }
  await expect(page.locator('.source-note')).toContainText('攻略重點已整理在本站');
});

test('feedback entry explains public account requirements on home and article', async ({ page }) => {
  for (const route of [base, release]) {
    await page.goto(route);
    const entry = page.getByRole('link', { name: '攻略回饋（GitHub，公開）' });
    await entry.scrollIntoViewIfNeeded();
    await expect(entry).toBeVisible();
    await expect(entry).toHaveAttribute('href', 'https://github.com/s235038/s235038-gta6-tw-guide/issues/new?template=player-feedback.yml');
    await expect(entry).toHaveAttribute('aria-describedby', 'feedback-notice');
    await expect(page.locator('#feedback-notice')).toContainText('需 GitHub 帳號');
    await expect(page.locator('#feedback-notice')).toContainText('會公開');
    const size = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
    expect(size.content).toBeLessThanOrEqual(size.viewport + 1);
  }
});


test('article feedback preserves context and requires an intentional public submission', async ({ page }) => {
  await page.goto(release);
  const panel = page.getByRole('region', { name: '還沒解決你的問題？' });
  await panel.scrollIntoViewIfNeeded();
  await expect(panel).toBeVisible();
  const links = panel.locator('[data-article-feedback]');
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    const url = new URL((await link.getAttribute('href'))!);
    expect(url.origin).toBe('https://github.com');
    expect(url.searchParams.get('template')).toBe('player-feedback.yml');
    expect(url.searchParams.get('page')).toBe(`https://s235038.github.io${release}`);
    expect(url.searchParams.get('kind')).toBeTruthy();
    await expect(link).toHaveAttribute('aria-describedby', 'article-feedback-notice');
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await expect(panel).toContainText('並非匿名回報');
  await expect(panel).toContainText('不會立即送出');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await panel.getByRole('link', { name: '先搜尋其他攻略' }).click();
  await expect(page.locator('#guide-query')).toBeVisible();
});

test('feedback draft previews escaped context locally and invalidates stale links', async ({ page }) => {
  await page.goto(release);
  const draft = page.locator('[data-feedback-draft]');
  const form = page.getByRole('form', { name: '整理回報草稿' });
  const outgoing: string[] = [];
  page.on('request', request => outgoing.push(request.url()));
  const steps = '按下收藏後沒有變化\n預期保留收藏 <script>alert(1)</script>';
  await form.getByLabel('回報類型').selectOption('網站搜尋、收藏或閱讀問題');
  await form.getByLabel('遊戲平台或瀏覽裝置').fill('iPhone Safari');
  await form.getByLabel('發生情境與重現步驟').fill(steps);
  await form.getByLabel('是否含劇透').selectOption('沒有');
  await form.getByRole('button', { name: '預覽公開內容' }).click();
  const link = draft.getByRole('link', { name: '前往 GitHub 確認公開回報' });
  await expect(link).toBeFocused();
  const url = new URL((await link.getAttribute('href'))!);
  expect(url.origin + url.pathname).toBe('https://github.com/s235038/s235038-gta6-tw-guide/issues/new');
  expect(Object.fromEntries(url.searchParams)).toEqual({ template: 'player-feedback.yml', page: `https://s235038.github.io${release}`, kind: '網站搜尋、收藏或閱讀問題', platform: 'iPhone Safari', steps, spoiler: '沒有' });
  await expect(draft.locator('[data-preview="steps"]')).toHaveText(steps);
  await expect(draft.locator('[data-preview] script')).toHaveCount(0);
  expect(outgoing).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await form.getByLabel('發生情境與重現步驟').fill('修正後的新描述');
  await expect(link).toBeHidden();
  await expect(link).not.toHaveAttribute('href');
  await form.getByRole('button', { name: '預覽公開內容' }).click();
  expect(new URL((await link.getAttribute('href'))!).searchParams.get('steps')).toBe('修正後的新描述');
  await form.getByRole('button', { name: '清除草稿' }).click();
  await expect(form.getByLabel('發生情境與重現步驟')).toHaveValue('');
  await expect(link).toBeHidden();
  await expect(draft.getByRole('status')).toContainText('沒有送出任何回報');
});

test('feedback draft rejects blank text and does not retain text after reload', async ({ page }) => {
  await page.goto(release);
  const form = page.getByRole('form', { name: '整理回報草稿' });
  await form.getByLabel('發生情境與重現步驟').fill('   ');
  await form.getByRole('button', { name: '預覽公開內容' }).click();
  await expect(page.locator('[data-draft-status]')).toContainText('請填寫');
  await expect(page.locator('[data-draft-link]')).toBeHidden();
  await form.getByLabel('發生情境與重現步驟').fill('重新整理不保留的測試草稿');
  await page.reload();
  await expect(form.getByLabel('發生情境與重現步驟')).toHaveValue('');
  await expect(page.locator('[data-draft-link]')).toBeHidden();
});

test('feedback has working direct links when JavaScript is disabled', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  try {
    await page.goto(release);
    await expect(page.locator('[data-feedback-draft]')).toBeHidden();
    const links = page.locator('[data-article-feedback]');
    await expect(links).toHaveCount(3);
    await expect(links.first()).toBeVisible();
    expect(new URL((await links.first().getAttribute('href'))!).searchParams.get('page')).toBe(`https://s235038.github.io${release}`);
  } finally { await context.close(); }
});
