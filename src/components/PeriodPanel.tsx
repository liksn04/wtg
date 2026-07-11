import { useState } from 'react';
import type { MorphResolution } from '../engine/timeline';

interface Props {
  resolution: MorphResolution;
}

/** 현재 시대의 맥락 패널 — 스크럽에 따라 갱신 */
export function PeriodPanel({ resolution }: Props) {
  const { from, to, t, isExact } = resolution;
  // 모바일은 지도가 좁아 기본 접힘
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 640);
  const transitional = !isExact && from.year !== to.year;
  // 전환기에는 가까운 쪽 스냅샷의 설명을 보여준다 (key 변경으로 크로스페이드)
  const nearer = t < 0.5 ? from : to;
  const legendStates = nearer.states;

  return (
    <aside className={`period-panel${collapsed ? ' collapsed' : ''}`}>
      <button
        type="button"
        className="panel-toggle"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
      >
        {collapsed ? (
          <span className="panel-toggle-label">{nearer.label} ▾</span>
        ) : (
          '접기 ▴'
        )}
      </button>
      {!collapsed && (
        <div className="panel-body" key={`${nearer.year}-${transitional}`}>
          {transitional ? (
            <>
              <h2 className="panel-title">
                {from.label} <span className="arrow">→</span> {to.label}
              </h2>
              <p className="panel-sub">
                {from.year}년 ~ {to.year}년 전환기
              </p>
            </>
          ) : (
            <>
              <h2 className="panel-title">{nearer.label}</h2>
              <p className="panel-sub">{nearer.year}년</p>
            </>
          )}
          <p className="panel-desc">{nearer.description}</p>
          <ul className="panel-legend">
            {legendStates.map((s) => (
              <li key={s.id}>
                <span className="legend-chip" style={{ background: s.color }} />
                {s.name}
                {s.confidence === 'uncertain' && <span className="legend-uncertain"> (경계 불확실)</span>}
              </li>
            ))}
          </ul>
          <p className="panel-disclaimer">
            본 지도의 경계는 학습용으로 단순화·시각화한 것이며, 통제 연도 사이의 변형은 실제
            역사가 아닌 애니메이션 연출입니다. 흐릿한 경계선은 학계 이견이 있는 불확실한
            경계를 뜻합니다.
          </p>
        </div>
      )}
    </aside>
  );
}
