import { useEffect, useState } from 'react';
import type { ControlSnapshot, HistEvent } from './data/types';
import { loadEvents, loadSnapshots } from './data/loaders';
import { useTimeline, usePlaybackLoop } from './hooks/useTimeline';
import { useMorphedGeometry } from './hooks/useMorphedGeometry';
import { MapCanvas } from './components/MapCanvas';
import { TimelineSlider } from './components/TimelineSlider';
import { PlaybackControls } from './components/PlaybackControls';
import { PeriodPanel } from './components/PeriodPanel';
import { EstimateBadge } from './components/EstimateBadge';
import { EventPopup } from './components/EventPopup';

export default function App() {
  const [snapshots, setSnapshots] = useState<ControlSnapshot[] | null>(null);
  const [events, setEvents] = useState<HistEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const year = useTimeline((s) => s.year);
  const playing = useTimeline((s) => s.playing);

  usePlaybackLoop();

  useEffect(() => {
    Promise.all([loadSnapshots(), loadEvents()])
      .then(([snaps, evts]) => {
        setSnapshots(snaps);
        setEvents(evts);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  // 딥링크: ?year=676 로 진입하면 해당 연도에서 시작
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('year');
    if (param) {
      const y = Number(param);
      if (Number.isFinite(y)) useTimeline.getState().setYear(y);
    }
  }, []);

  // 멈춰 있을 때만 URL에 현재 연도 반영 (공유용)
  const roundedYear = Math.round(year);
  useEffect(() => {
    if (playing) return;
    const url = new URL(window.location.href);
    url.searchParams.set('year', String(roundedYear));
    window.history.replaceState(null, '', url);
  }, [roundedYear, playing]);

  // Space = 재생/일시정지
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
      e.preventDefault();
      useTimeline.getState().togglePlay();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const frame = useMorphedGeometry(year, snapshots);

  if (error) {
    return (
      <div className="app-error">
        <h1>데이터 로딩 실패</h1>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="app">
      <MapCanvas territories={frame?.fc ?? null} events={events} year={year} />

      {frame && (
        <>
          <EstimateBadge year={year} isExact={frame.resolution.isExact} />
          <PeriodPanel resolution={frame.resolution} />
        </>
      )}

      <EventPopup events={events} />

      <div className="bottom-bar">
        <PlaybackControls />
        <TimelineSlider events={events} />
      </div>

      {!snapshots && <div className="loading">지도 데이터를 불러오는 중…</div>}
    </div>
  );
}
