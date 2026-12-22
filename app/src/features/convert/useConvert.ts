// 변환 실행: 지금 세션의 사진·편집·설정으로 변환하고 결과 화면으로 간다. 설정이 없으면 규격 기본값을 쓴다.
import { extensionOf, formatLabel } from '@gyushot/image-core';
import { convert, type Stage } from '@gyushot/image-core/browser';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { hasContentRules, outputFileName, specOf } from '../../data/catalog';
import { logEvent } from '../../platform/diagnostics';
import { logMetric } from '../../platform/toss';
import { defaultSettings, useApp } from '../../state/AppState';
import { convertErrorMessage } from '../messages';

export function useConvert() {
  const navigate = useNavigate();
  const { session, preset, setResult, addRecent } = useApp();
  const [stage, setStage] = useState<Stage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  const run = async () => {
    const source = session.source;
    if (running.current || !preset || !source) return;
    running.current = true;
    const settings = session.settings ?? defaultSettings(preset);
    const spec = specOf(preset, settings.dpi);
    setError(null);
    const started = performance.now();
    setStage('render');
    try {
      const r = await convert(source.decoded, {
        output: { width: spec.widthPx, height: spec.heightPx },
        mode: settings.cropMode,
        edit: session.edit,
        background: settings.format === 'image/jpeg' || settings.cropMode === 'contain' ? settings.background : null,
        format: settings.format,
        quality: settings.quality,
        maxBytes: settings.maxBytes,
        dpi: settings.writeDpi ? settings.dpi : undefined,
        spec: { ...spec, maxBytes: settings.maxBytes ?? spec.maxBytes },
        hasContentRules: hasContentRules(preset),
        onStage: setStage,
      });
      // 단계 표시가 너무 빨리 지나가지 않게 최소 0.9초 유지
      const wait = 900 - (performance.now() - started);
      if (wait > 0) await new Promise((res) => setTimeout(res, wait));
      logEvent('convert', r.ok
        ? `${r.inspected.width}×${r.inspected.height} ${r.inspected.format} ${r.inspected.bytes} bytes · 품질 ${r.quality ?? '-'} · ${r.attempts}회 · ${r.elapsedMs}ms · ${r.report.status}`
        : `실패 ${r.reason}`);
      if (!r.ok) {
        setError(convertErrorMessage(r, settings.format, settings.maxBytes));
        return;
      }
      const fileName = outputFileName(preset, r.inspected.width, r.inspected.height, extensionOf(settings.format));
      setResult({ blob: r.blob, inspected: r.inspected, report: r.report, quality: r.quality, attempts: r.attempts, elapsedMs: r.elapsedMs, fileName });
      // 예시 사진 체험은 통계에 넣지 않는다
      if (source.via !== 'sample') void logMetric('photo_converted');
      void addRecent({
        presetKey: preset.key,
        presetName: preset.name,
        width: r.inspected.width,
        height: r.inspected.height,
        bytes: r.inspected.bytes,
        format: formatLabel(settings.format),
        at: new Date().toISOString(),
      });
      navigate('/result');
    } finally {
      running.current = false;
      setStage(null);
    }
  };

  return { run, stage, error, clearError: () => setError(null) };
}
