// @vitest-environment jsdom
// 핵심 행동을 화면에서 끝냈을 때 통계 이벤트가 정확한 이름·모양으로 한 번만 나가는지 확인한다(토스 SDK는 흉내).
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const { log, kv, share } = vi.hoisted(() => {
  window.ReactNativeWebView = {};
  window.scrollTo = () => {};
  return { log: vi.fn<(v: unknown) => Promise<void>>(async () => {}), kv: new Map<string, string>(), share: { createLink: vi.fn<(v: unknown) => Promise<string>>(async () => 'https://toss.test/x'), sendMessage: vi.fn<(v: unknown) => Promise<void>>(async () => {}) } };
});
vi.mock('@apps-in-toss/web-framework', () => ({
  Analytics: { log },
  Storage: { getItem: async (k: string) => kv.get(k) ?? null, setItem: async (k: string, v: string) => void kv.set(k, v), removeItem: async (k: string) => void kv.delete(k) },
  Environment: { initialURL: '' },
  Review: { request: Object.assign(async () => {}, { isSupported: () => false }) },
  Share: share,
  File: { saveBase64: Object.assign(async () => {}, { isSupported: () => true }) },
  FetchAlbumPhotosPermissionError: class extends Error {},
  Device: { getAlbumItems: Object.assign(async () => [{ id: '1', dataUri: 'data:image/jpeg;base64,/9j/4AAQ' }], { isSupported: () => true }) },
}));
// jsdom에는 그림 처리(canvas·ImageBitmap)가 없어 사진 읽기·변환만 흉내 낸다. 실제 변환은 image-core 테스트가 본다.
vi.mock('@gyushot/image-core/browser', async (orig) => ({
  ...(await orig<object>()),
  decodeSource: async (blob: Blob) => ({ ok: true, source: { format: 'jpeg', size: { width: 1000, height: 1300 }, bytes: blob.size, exifOrientation: 1, bitmap: { width: 1000, height: 1300, close() {} } } }),
  convert: async () => ({
    ok: true, blob: new Blob(['x'], { type: 'image/jpeg' }), quality: 0.8, attempts: 1, elapsedMs: 1,
    inspected: { width: 413, height: 531, bytes: 1, format: 'jpeg', dpi: null },
    report: { status: 'pass', items: [{ id: 'size', label: '크기', status: 'pass', expected: '', actual: '' }] },
  }),
}));
vi.mock('../src/features/crop-editor/CropStage', () => ({ CropStage: () => null }));

import { App } from '../src/app/App';
import { go, mount, tap, until } from './ui';

const event = (name: string) => ({ log_name: name, log_type: 'event', params: {} });
/** 지금까지 나간 행동 이벤트(화면 이벤트 제외) */
const events = () => log.mock.calls.map((c) => c[0] as { log_type: string }).filter((e) => e.log_type === 'event');

let unmount = () => {};
// 여러 곳에서 동시에 처음 부르면 흉내 대신 진짜 SDK가 섞이는 일이 있어 먼저 한 번 불러 둔다.
await import('@apps-in-toss/web-framework');
const PRESET = `/preset/${encodeURIComponent('catalog:passport-online-kr')}`;

beforeEach(async () => {
  log.mockClear();
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => {};
  unmount = await mount(App);
});
afterEach(() => {
  unmount();
  vi.unstubAllGlobals();
});

it('앨범 사진: 선택·변환·저장 순서로 photo_loaded·photo_converted·photo_saved', async () => {
  await go(PRESET);
  await tap('앨범에서 사진 선택');
  await tap('이대로 변환하기');
  await tap('저장하기');
  await until(() => events().length >= 3, '저장 이벤트');
  expect(events()).toEqual([event('photo_loaded'), event('photo_converted'), event('photo_saved')]);
});

it('예시 사진 체험은 선택·변환 이벤트를 보내지 않는다', async () => {
  vi.stubGlobal('fetch', async () => new Response(new Blob(['x'], { type: 'image/jpeg' })));
  await go('/');
  await go(PRESET);
  await tap('해보기');
  await tap('이대로 변환하기');
  await until(() => document.body.textContent?.includes('저장하기'), '결과 화면');
  expect(events()).toEqual([]);
});
