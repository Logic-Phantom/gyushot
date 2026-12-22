import { formatBytes, formatLabel, type OutputFormat } from '@gyushot/image-core';
import { MAX_INPUT_BYTES, type DecodeError } from '@gyushot/image-core/browser';

export function decodeErrorMessage(e: DecodeError): string {
  switch (e) {
    case 'too-large-file':
      return `${formatBytes(MAX_INPUT_BYTES)}보다 큰 사진은 처리할 수 없어요.`;
    case 'too-many-pixels':
      return '사진 해상도가 너무 커서(4천만 화소 초과) 처리할 수 없어요.';
    case 'heic-unsupported':
      return '현재 HEIC 사진은 지원하지 않아요. JPG로 저장된 사진을 선택해 주세요.';
    case 'unsupported-format':
      return '지원하지 않는 파일 형식이에요. JPG·PNG·WebP 사진을 선택해 주세요.';
    default:
      return '사진을 열지 못했어요. 파일이 손상됐을 수 있어요.';
  }
}

export type ConvertFailure = { reason: 'too-large'; smallestBytes: number } | { reason: 'format-unsupported' | 'render-failed' };

/** 변환 실패 안내. 편집 화면에서 바로 변환해도 어디를 바꾸면 되는지 알 수 있게 쓴다. */
export function convertErrorMessage(r: ConvertFailure, format: OutputFormat, maxBytes?: number): string {
  if (r.reason === 'too-large') {
    const limit = maxBytes != null ? formatBytes(maxBytes) : '정한 용량';
    return format === 'image/png'
      ? `PNG는 무손실이라 ${formatBytes(r.smallestBytes)}보다 줄일 수 없어요. JPG로 바꿔 보세요.`
      : `품질을 최저(40%)까지 낮춰도 ${formatBytes(r.smallestBytes)}라서 ${limit} 이하로 맞출 수 없어요. 단순한 배경의 사진을 쓰거나 용량 상한을 확인해 주세요.`;
  }
  if (r.reason === 'format-unsupported') return `이 기기 브라우저는 ${formatLabel(format)} 파일을 만들 수 없어요. 다른 형식을 골라 주세요.`;
  return '변환하지 못했어요. 사진이 너무 크거나 기기 메모리가 부족할 수 있어요. 원본은 그대로예요.';
}
