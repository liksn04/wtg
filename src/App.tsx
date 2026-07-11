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

  usePlaybackLoop();

  useEffect(() => {
    Promise.all([loadSnapshots(), loadEvents()])
      .then(([snaps, evts]) => {
        setSnapshots(snaps);
        setEvents(evts);
      })
      .catch((err: Error) => setError(err.message));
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
        <TimelineSlider />
      </div>

      {!snapshots && <div className="loading">지도 데이터를 불러오는 중…</div>}
    </div>
  );
}
