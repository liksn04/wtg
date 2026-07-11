import { CONTROL_YEARS, YEAR_MAX, YEAR_MIN, type HistEvent } from '../data/types';
import { useTimeline } from '../hooks/useTimeline';

const pct = (year: number) => ((year - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * 100;

interface Props {
  events: HistEvent[];
}

/** 연도 슬라이더 — 진행 채움 + 사건 도트 + 통제 연도 눈금(클릭 시 확정 연도로 스냅) */
export function TimelineSlider({ events }: Props) {
  const year = useTimeline((s) => s.year);
  const setYear = useTimeline((s) => s.setYear);
  const pause = useTimeline((s) => s.pause);
  const progress = pct(year);

  return (
    <div className="timeline-slider">
      <div className="slider-track-wrap" style={{ '--progress': `${progress}%` } as React.CSSProperties}>
        <div className="slider-events" aria-hidden>
          {events.map((e) => (
            <span
              key={e.id}
              className={`event-dot type-${e.type}${Math.abs(year - e.year) <= 1 ? ' near' : ''}`}
              style={{ left: `${pct(e.year)}%` }}
              title={`${e.year} ${e.title}`}
            />
          ))}
        </div>
        <input
          type="range"
          min={YEAR_MIN}
          max={YEAR_MAX}
          step={1}
          value={Math.round(year)}
          aria-label="연도"
          onPointerDown={pause}
          onChange={(e) => setYear(Number(e.target.value))}
        />
        <div className="slider-ticks" aria-hidden>
          {CONTROL_YEARS.map((y) => (
            <button
              key={y}
              type="button"
              className={`tick${Math.round(year) === y ? ' current' : ''}`}
              style={{ left: `${pct(y)}%` }}
              onClick={() => {
                pause();
                setYear(y);
              }}
              tabIndex={-1}
            >
              <span className="tick-mark" />
              <span className="tick-label">{y}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="year-display">
        <span className="year-num">{Math.round(year)}</span>
        <span className="year-suffix">년</span>
      </div>
    </div>
  );
}
