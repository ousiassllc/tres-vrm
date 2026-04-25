import type { VRM } from '@pixiv/three-vrm';
import type { VRMMetaUnified, AllowFlags } from '../types';

const EMPTY_FLAGS: AllowFlags = {
  allowedUserName: '',
  violentUsage: false,
  sexualUsage: false,
  commercialUsage: false,
  licenseUrl: '',
};

function asString(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function asBoolFromAllowDeny(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return v.toLowerCase() === 'allow';
  return false;
}

export function unifyMeta(vrm: VRM | null | undefined): VRMMetaUnified | null {
  if (!vrm) return null;
  const raw = (vrm.meta ?? {}) as unknown as Record<string, unknown>;

  const v1 = raw as {
    name?: string;
    authors?: string[];
    version?: string;
    thumbnailImage?: { src?: string } | string;
    metaVersion?: string;
    avatarPermission?: string;
    allowExcessivelyViolentUsage?: boolean;
    allowExcessivelySexualUsage?: boolean;
    commercialUsage?: string;
    licenseUrl?: string;
  };

  const v0 = raw as {
    title?: string;
    author?: string;
    contactInformation?: string;
    texture?: { source?: { src?: string } } | string;
    allowedUserName?: string;
    violentUssageName?: string;
    sexualUssageName?: string;
    commercialUssageName?: string;
    licenseName?: string;
    otherLicenseUrl?: string;
  };

  const isV1 = typeof raw.metaVersion === 'string' || Array.isArray(v1.authors);

  const title = asString(isV1 ? v1.name : v0.title);
  const author = isV1 ? (Array.isArray(v1.authors) ? v1.authors.join(', ') : '') : asString(v0.author);
  const version = asString(isV1 ? v1.version : (v0 as { version?: string }).version);
  const thumbnail = (() => {
    if (isV1) {
      const t = v1.thumbnailImage;
      if (!t) return '';
      if (typeof t === 'string') return t;
      return asString((t as { src?: string }).src);
    }
    const t = v0.texture;
    if (!t) return '';
    if (typeof t === 'string') return t;
    return asString(((t as { source?: { src?: string } }).source ?? {}).src);
  })();

  const allowFlags: AllowFlags = isV1
    ? {
        allowedUserName: asString(v1.avatarPermission),
        violentUsage: asBoolFromAllowDeny(v1.allowExcessivelyViolentUsage),
        sexualUsage: asBoolFromAllowDeny(v1.allowExcessivelySexualUsage),
        commercialUsage: ['allow', 'personalNonProfit', 'personalProfit', 'corporation'].includes(
          asString(v1.commercialUsage),
        )
          ? asString(v1.commercialUsage) !== ''
          : false,
        licenseUrl: asString(v1.licenseUrl),
      }
    : {
        allowedUserName: asString(v0.allowedUserName),
        violentUsage: asBoolFromAllowDeny(v0.violentUssageName),
        sexualUsage: asBoolFromAllowDeny(v0.sexualUssageName),
        commercialUsage: asBoolFromAllowDeny(v0.commercialUssageName),
        licenseUrl: asString(v0.otherLicenseUrl),
      };

  return {
    title,
    author,
    version,
    thumbnail,
    allowFlags: { ...EMPTY_FLAGS, ...allowFlags },
  };
}
