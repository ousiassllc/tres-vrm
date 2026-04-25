import { TresVrmError } from './error';

const FORBIDDEN_SCHEMES = new Set(['javascript:', 'vbscript:', 'data:text/html', 'file:']);

export function safeNormalizeUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input, typeof location !== 'undefined' ? location.href : 'http://localhost/');
  } catch {
    throw new TresVrmError('E_VRM_LOAD', `Invalid URL: ${input}`);
  }
  const proto = url.protocol.toLowerCase();
  if (FORBIDDEN_SCHEMES.has(proto)) {
    throw new TresVrmError('E_VRM_LOAD', `Forbidden URL scheme: ${proto}`);
  }
  if (proto === 'data:' && url.pathname.startsWith('text/html')) {
    throw new TresVrmError('E_VRM_LOAD', 'Forbidden URL scheme: data:text/html');
  }
  return url.toString();
}

export function isAbsoluteHttpUrl(input: string): boolean {
  return /^https?:\/\//i.test(input);
}
