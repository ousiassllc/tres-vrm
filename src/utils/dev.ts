declare const __TRES_VRM_DEV__: boolean | undefined;

const isDev = (() => {
  try {
    if (typeof __TRES_VRM_DEV__ !== 'undefined') return Boolean(__TRES_VRM_DEV__);
  } catch {
    // ignore
  }
  if (typeof import.meta !== 'undefined') {
    const env = (import.meta as { env?: Record<string, unknown> }).env;
    if (env && typeof env.DEV !== 'undefined') return Boolean(env.DEV);
    if (env && typeof env.PROD !== 'undefined') return !env.PROD;
  }
  if (typeof process !== 'undefined' && process.env && process.env.NODE_ENV) {
    return process.env.NODE_ENV !== 'production';
  }
  return false;
})();

const warned = new Set<string>();

export function devWarn(key: string, message: string): void {
  if (!isDev) return;
  if (warned.has(key)) return;
  warned.add(key);
  // eslint-disable-next-line no-console
  console.warn(`[tres-vrm] ${message}`);
}

export function devLog(message: string): void {
  if (!isDev) return;
  // eslint-disable-next-line no-console
  console.debug(`[tres-vrm] ${message}`);
}

export function isDevBuild(): boolean {
  return isDev;
}
