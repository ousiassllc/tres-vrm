import { test, expect, type Page } from '@playwright/test';

// Vue 3.5 + TresJS の互換限界で render 深部に出る warning。
// 機能には影響しないため smoke では許容するが、それ以外の pageerror は fail させる。
const KNOWN_BENIGN_ERRORS = [
  'Object.defineProperty called on non-object',
];

function captureCriticalErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => {
    if (KNOWN_BENIGN_ERRORS.some((m) => err.message.includes(m))) return;
    errors.push(err.message);
  });
  return errors;
}

test.describe('SPA playground smoke', () => {
  test('ホームから 01 にリダイレクトされ、サイドバーに 13 サンプルが並ぶ', async ({ page }) => {
    const errors = captureCriticalErrors(page);
    await page.goto('/');
    await expect(page).toHaveURL(/#\/01$/);
    const buttons = page.locator('aside button');
    await expect(buttons).toHaveCount(13);
    expect(errors).toEqual([]);
  });

  test('canvas が描画され、サイズが 0x0 ではなくなる', async ({ page }) => {
    const errors = captureCriticalErrors(page);
    await page.goto('/#/01');
    await expect(page.locator('canvas').first()).toBeVisible({ timeout: 15_000 });
    const size = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      return { w: c?.width ?? 0, h: c?.height ?? 0 };
    });
    expect(size.w).toBeGreaterThan(0);
    expect(size.h).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('Expression サンプル (#04) のスライダ UI が描画される', async ({ page }) => {
    const errors = captureCriticalErrors(page);
    await page.goto('/#/04');
    await expect(page.locator('.panel input[type="range"]').first()).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test('Inspector ページ (#03) で dev パネルが描画される', async ({ page }) => {
    const errors = captureCriticalErrors(page);
    await page.goto('/#/03');
    await expect(page.locator('.tres-vrm-inspector')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.tres-vrm-inspector h4', { hasText: 'Meta' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('実 VRM (sample.vrm) ロード後、Inspector に Meta と Bones が反映される', async ({ page }) => {
    const errors = captureCriticalErrors(page);
    await page.goto('/#/03');
    // Bones セクション (実 VRM をロードしないと出ない) が出るのを待つ
    await expect(page.locator('.tres-vrm-inspector h4', { hasText: 'Bones' })).toBeVisible({
      timeout: 30_000,
    });
    // hips を含むボーンノードが少なくとも 1 つ生える
    const boneNames = await page.locator('.bone-tree-node .name').allTextContents();
    expect(boneNames.length).toBeGreaterThan(0);
    expect(boneNames.some((n) => n.toLowerCase().includes('hips'))).toBe(true);
    expect(errors).toEqual([]);
  });

  test('全 13 サンプルが致命的な pageerror なくロードできる', async ({ page }) => {
    const errors = captureCriticalErrors(page);
    for (const id of ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13']) {
      await page.goto(`/#/${id}`);
      await page.waitForTimeout(500);
    }
    expect(errors).toEqual([]);
  });
});
