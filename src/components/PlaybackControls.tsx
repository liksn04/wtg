import { useTimeline } from '../hooks/useTimeline';

const SPEEDS = [1, 2, 4] as const;

/** ▶/⏸ 재생 + 속도 프리셋 */
export function PlaybackControls() {
  const playing = useTimeline((s) => s.playing);
  const speed = useTimeline((s) => s.speed);
  const togglePlay = useTimeline((s) => s.togglePlay);
  const setSpeed = useTimeline((s) => s.setSpeed);

  return (
    <div className="playback-controls">
      <button
        type="button"
        className="play-btn"
        onClick={togglePlay}
        aria-label={playing ? '일시정지' : '재생'}
      >
        {playing ? '⏸' : '▶'}
      </button>
      <div className="speed-group" role="group" aria-label="재생 속도">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            className={`speed-btn${speed === s ? ' active' : ''}`}
            onClick={() => setSpeed(s)}
          >
            {s}×
          </button>
        ))}
      </div>
    </div>
  );
}
