import { describe, expect, it } from 'vitest';
import { CATALOG_PRESETS, specOf } from '../src/data/catalog';
import { convertErrorMessage } from '../src/features/messages';
import { defaultSettings } from '../src/state/AppState';

describe('이대로 변환하기(기본 설정)', () => {
  it('쓸 수 있는 모든 규격에서 기본 설정이 규격 조건 안에 있다', () => {
    for (const p of CATALOG_PRESETS.filter((x) => x.enabled)) {
      const spec = specOf(p);
      const s = defaultSettings(p);
      expect(spec.acceptedFormats, p.name).toContain(s.format);
      expect(s.maxBytes, p.name).toBe(spec.maxBytes);
      expect(s.cropMode, p.name).toBe(spec.cropMode);
    }
  });
});

describe('변환 실패 안내', () => {
  it('JPG는 상한을, PNG는 형식 변경을 안내한다', () => {
    expect(convertErrorMessage({ reason: 'too-large', smallestBytes: 300_000 }, 'image/jpeg', 200_000)).toContain('200 KB 이하로 맞출 수 없어요');
    expect(convertErrorMessage({ reason: 'too-large', smallestBytes: 300_000 }, 'image/png', 200_000)).toContain('JPG로 바꿔 보세요');
  });
  it('형식 미지원과 그 밖의 실패를 구분한다', () => {
    expect(convertErrorMessage({ reason: 'format-unsupported' }, 'image/webp')).toContain('WebP');
    expect(convertErrorMessage({ reason: 'render-failed' }, 'image/jpeg')).toContain('원본은 그대로');
  });
});
