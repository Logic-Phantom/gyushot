// 변환 중 화면(시안 6번). 편집 화면과 세부 설정 화면이 함께 쓴다.
import type { Stage } from '@gyushot/image-core/browser';
import { Icon } from '../../components/Icon';

const STEPS: { stage: Stage; label: string }[] = [
  { stage: 'render', label: '규격 적용 중' },
  { stage: 'compress', label: '용량 압축 중' },
  { stage: 'verify', label: '최종 확인 중' },
];

export function ConvertingOverlay({ stage }: { stage: Stage }) {
  const idx = STEPS.findIndex((s) => s.stage === stage);
  return (
    <div className="overlay" role="alertdialog" aria-modal aria-label="사진 변환 중">
      <div className="overlay__card">
        <div className="spinner-ring" aria-hidden>
          <Icon name="sparkle" size={30} />
        </div>
        <h2>사진을 변환하고 있어요!</h2>
        <p>잠시만 기다려주세요</p>
        <ul className="steps">
          {STEPS.map((s, i) => (
            <li key={s.stage} className={i < idx ? 'is-done' : i === idx ? 'is-active' : ''}>
              <span className="steps__dot"><Icon name="check" size={14} strokeWidth={3} /></span>
              {s.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
