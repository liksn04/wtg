import { useEffect } from 'react';
import type { HistEvent } from '../data/types';
import { useTimeline } from '../hooks/useTimeline';
import { isEventActive } from './EventPin';

interface Props {
  events: HistEvent[];
}

/** 사건 팝업 카드 — 하단 시트 형태 (모바일 친화) */
export function EventPopup({ events }: Props) {
  const selectedEventId = useTimeline((s) => s.selectedEventId);
  const selectEvent = useTimeline((s) => s.selectEvent);
  const year = useTimeline((s) => s.year);
  const event = events.find((e) => e.id === selectedEventId) ?? null;

  // 스크럽/재생으로 사건의 활성 연도 범위를 벗어나면 (핀이 사라지면) 팝업도 닫는다
  const stale = event !== null && !isEventActive(event, year);
  useEffect(() => {
    if (stale) selectEvent(null);
  }, [stale, selectEvent]);

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') selectEvent(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, selectEvent]);

  if (!event || stale) return null;

  return (
    <div className="event-popup" role="dialog" aria-label={event.title}>
      <div className="event-popup-head">
        <span className={`event-type-badge type-${event.type}`}>{event.type}</span>
        <h3>{event.title}</h3>
        <span className="event-year">{event.year}년</span>
        <button type="button" className="popup-close" onClick={() => selectEvent(null)} aria-label="닫기">
          ×
        </button>
      </div>
      <p className="event-detail">{event.detail}</p>
      {event.source && <p className="event-source">출처: {event.source}</p>}
    </div>
  );
}
