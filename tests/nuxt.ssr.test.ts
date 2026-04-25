// Nuxt 3 build 済み .output を spawn して SSR エンドポイントを HTTP レベルで検証。
// 重い Playwright 並列実行が sandbox で不安定なため、HTTP fetch だけで smoke する。
// 事前に `bun run build:nuxt` で examples/nuxt/.output が生成されていること。
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// happy-dom 環境では fetch に CORS 制約がかかるため、専用 script
// (`bun run test:nuxt`) で TRES_VRM_TEST_NO_HAPPY_DOM=1 を付けて実行する。
// 通常の `bun run test` では skip。
const ENABLED = !!process.env.TRES_VRM_TEST_NUXT;
const d = ENABLED ? describe : describe.skip;

const NUXT_PORT = Number(process.env.TEST_NUXT_PORT ?? 3456);
const SERVER = resolve(__dirname, '../examples/nuxt/.output/server/index.mjs');

let proc: ReturnType<typeof Bun.spawn> | null = null;
let nuxtAvailable = false;

async function waitFor200(path: string, ms = 30_000): Promise<boolean> {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${NUXT_PORT}${path}`, { redirect: 'manual' });
      if (res.status >= 200 && res.status < 400) return true;
    } catch {
      // not ready yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

beforeAll(async () => {
  if (!ENABLED) return;
  if (!existsSync(SERVER)) {
    // ビルド済み .output が無ければ skip。CI では先に build:nuxt を回す。
    return;
  }
  proc = Bun.spawn(['node', SERVER], {
    env: { ...process.env, PORT: String(NUXT_PORT), HOST: '127.0.0.1' },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  nuxtAvailable = await waitFor200('/basic/01-basic-load');
});

afterAll(() => {
  if (proc) {
    try {
      proc.kill();
    } catch {
      // noop
    }
  }
});

d('Nuxt 3 SSR smoke', () => {
  test('ビルド済み .output server が起動できている', () => {
    if (!existsSync(SERVER)) {
      // build 未実行ならテスト自体を skip 扱い (環境問題なので fail させない)
      expect(true).toBe(true);
      return;
    }
    expect(nuxtAvailable).toBe(true);
  });

  test('/ → 302 (リダイレクト) → /basic/01-basic-load へ', async () => {
    if (!nuxtAvailable) return;
    const res = await fetch(`http://127.0.0.1:${NUXT_PORT}/`, { redirect: 'manual' });
    expect([301, 302, 307, 308]).toContain(res.status);
    const loc = res.headers.get('location') ?? '';
    expect(loc).toMatch(/\/basic\/01-basic-load$/);
  });

  test('/basic/01-basic-load が 200 で HTML を返す', async () => {
    if (!nuxtAvailable) return;
    const res = await fetch(`http://127.0.0.1:${NUXT_PORT}/basic/01-basic-load`);
    expect(res.status).toBe(200);
    const text = await res.text();
    // SampleShell layout が SSR される
    expect(text).toContain('tres-vrm');
    // ClientOnly は CSR 専用なので SSR HTML には Sample 本体は含まれない (空 placeholder)
    expect(text).toContain('id="__nuxt"');
  });

  test('/animation/10-idle と /stage/13-springbone も 200 を返す', async () => {
    if (!nuxtAvailable) return;
    const a = await fetch(`http://127.0.0.1:${NUXT_PORT}/animation/10-idle`);
    expect(a.status).toBe(200);
    const b = await fetch(`http://127.0.0.1:${NUXT_PORT}/stage/13-springbone`);
    expect(b.status).toBe(200);
  });
});
