import { CONTROL_YEARS, YEAR_MAX, YEAR_MIN } from '../data/types';
import { useTimeline } from '../hooks/useTimeline';

const pct = (year: number) => ((year - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * 100;

/** 연도 슬라이더 + 통제 연도 눈금 (클릭하면 '확정' 연도로 스냅) */
export function TimelineSlider() {
  const year = useTimeline((s) => s.year);
  const setYear = useTimeline((s) => s.setYear);
  const pause = useTimeline((s) => s.pause);

  return (
    <div className="timeline-slider">
      <div className="slider-track-wrap">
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
      <div className="year-display">{Math.round(year)}년</div>
    </div>
  );
}
