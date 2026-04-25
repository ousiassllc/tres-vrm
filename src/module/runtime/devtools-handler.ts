// Nitro server route. Loaded via addServerHandler in module/index.ts.
// Returns a tiny standalone HTML for the Nuxt Devtools iframe tab.
import { defineEventHandler, setHeader } from 'h3';

export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/html; charset=utf-8');
  return `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="utf-8" />
    <title>tres-vrm devtools</title>
    <style>
      :root { color-scheme: light dark; font-family: ui-sans-serif, system-ui, sans-serif; }
      body { margin: 0; padding: 16px; }
      h1 { font-size: 14px; margin: 0 0 12px; }
      p { margin: 0 0 8px; opacity: 0.85; }
      code { background: rgba(127,127,127,0.15); padding: 2px 4px; border-radius: 3px; }
    </style>
  </head>
  <body>
    <h1>tres-vrm devtools</h1>
    <p>Vue Devtools の Custom Inspector に接続するには <code>useVrmDevtools(vrm)</code> を呼んでください。</p>
    <p>このタブは module の dev 時のみ有効です。本番ビルドでは無効化されます。</p>
  </body>
</html>`;
});
