import { describe, expect, test } from 'bun:test';
import type { VRM } from '@pixiv/three-vrm';
import { unifyMeta } from '../src/compat/meta';

describe('unifyMeta', () => {
  test('returns null for null vrm', () => {
    expect(unifyMeta(null)).toBeNull();
  });

  test('extracts VRM 1.0 fields', () => {
    const vrm = {
      meta: {
        metaVersion: '1.0',
        name: 'Avatar A',
        authors: ['Alice', 'Bob'],
        version: '1',
        thumbnailImage: { src: 'thumb.png' },
        avatarPermission: 'everyone',
        commercialUsage: 'allow',
        licenseUrl: 'https://example.com/license',
      },
    } as unknown as VRM;
    const meta = unifyMeta(vrm);
    expect(meta?.title).toBe('Avatar A');
    expect(meta?.author).toBe('Alice, Bob');
    expect(meta?.thumbnail).toBe('thumb.png');
    expect(meta?.allowFlags.allowedUserName).toBe('everyone');
    expect(meta?.allowFlags.licenseUrl).toBe('https://example.com/license');
  });

  test('extracts VRM 0.x fields', () => {
    const vrm = {
      meta: {
        title: 'Old Avatar',
        author: 'Charlie',
        allowedUserName: 'OnlyAuthor',
        violentUssageName: 'Disallow',
        sexualUssageName: 'Disallow',
        commercialUssageName: 'Allow',
        otherLicenseUrl: 'https://example.com/0.x',
      },
    } as unknown as VRM;
    const meta = unifyMeta(vrm);
    expect(meta?.title).toBe('Old Avatar');
    expect(meta?.author).toBe('Charlie');
    expect(meta?.allowFlags.commercialUsage).toBe(true);
    expect(meta?.allowFlags.violentUsage).toBe(false);
  });
});
