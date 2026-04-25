import { test, expect } from '@playwright/test';

test.describe('SPA playground smoke', () => {
  test('ホームから 01 にリダイレクトされ、サイドバーに 13 サンプルが並ぶ', async ({ page }) => {
    page.on('pageerror', (err) => console.error('[pageerror]', err.message));
    await page.goto('/');
    await expect(page).toHaveURL(/#\/01$/);
    const buttons = page.locator('aside button');
    await expect(buttons).toHaveCount(13);
  });

  test('カテゴリ別ルートに遷移しても TresCanvas の <canvas> が DOM に存在する', async ({ page }) => {
    page.on('pageerror', (err) => console.error('[pageerror]', err.message));
    await page.goto('/#/03');
    await expect(page.locator('canvas').first()).toBeAttached({ timeout: 15_000 });
  });

  test('Expression サンプル (#04) のスライダ UI が描画される', async ({ page }) => {
    page.on('pageerror', (err) => console.error('[pageerror]', err.message));
    await page.goto('/#/04');
    await expect(page.locator('.panel input[type="range"]').first()).toBeVisible({ timeout: 15_000 });
  });
});
