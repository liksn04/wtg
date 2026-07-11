import { useEffect } from 'react';
import { create } from 'zustand';
import { YEAR_MIN, YEAR_MAX } from '../data/types';

/** 재생 속도 1×일 때 초당 흐르는 연도 수 */
export const BASE_YEARS_PER_SEC = 8;

interface TimelineState {
  year: number;
  playing: boolean;
  speed: 1 | 2 | 4;
  selectedEventId: string | null;
  setYear: (year: number) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  setSpeed: (speed: 1 | 2 | 4) => void;
  selectEvent: (id: string | null) => void;
}

export const useTimeline = create<TimelineState>((set, get) => ({
  year: YEAR_MIN,
  playing: false,
  speed: 1,
  selectedEventId: null,
  setYear: (year) => set({ year: Math.min(YEAR_MAX, Math.max(YEAR_MIN, year)) }),
  play: () => {
    // 끝에서 ▶ 누르면 처음부터 다시
    if (get().year >= YEAR_MAX) set({ year: YEAR_MIN });
    set({ playing: true });
  },
  pause: () => set({ playing: false }),
  togglePlay: () => (get().playing ? get().pause() : get().play()),
  setSpeed: (speed) => set({ speed }),
  selectEvent: (selectedEventId) => set({ selectedEventId }),
}));

/** App에서 한 번만 마운트하는 재생 루프 (requestAnimationFrame) */
export function usePlaybackLoop() {
  const playing = useTimeline((s) => s.playing);
  const speed = useTimeline((s) => s.speed);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    // 연도는 소수로 누적하되 표시는 정수 — 프레임마다 부드럽게
    let acc = useTimeline.getState().year;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      acc += dt * BASE_YEARS_PER_SEC * speed;
      if (acc >= YEAR_MAX) {
        useTimeline.setState({ year: YEAR_MAX, playing: false });
        return;
      }
      useTimeline.setState({ year: acc });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);
}
