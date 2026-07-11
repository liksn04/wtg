import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import maplibregl from 'maplibre-gl';
import { EVENT_WINDOW, type EventType, type HistEvent } from '../data/types';
import { useTimeline } from '../hooks/useTimeline';

const TYPE_COLORS: Record<EventType, string> = {
  전투: '#8e2f22',
  함락: '#c75b12',
  멸망: '#6e3410',
  건국: '#1e7a4c',
  천도: '#25617e',
  조약: '#6b5b95',
};

function Icon({ type }: { type: EventType }) {
  switch (type) {
    case '전투': // 교차된 칼
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5.5 18.5 18 6M18 6h-4.2M18 6v4.2" />
          <path d="M18.5 18.5 6 6M6 6h4.2M6 6v4.2" />
        </svg>
      );
    case '함락':
    case '멸망': // 불꽃
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.5c.9 3.8-3.4 5.4-3.4 9.2a3.4 3.4 0 0 0 6.8 0c0-1.5-.8-2.6-.8-2.6 2.6 1 3.9 3.4 3.9 5.6a6.5 6.5 0 1 1-13 0c0-5.3 5.3-7.6 6.5-12.2z" />
        </svg>
      );
    case '건국': // 깃발
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 21V4" fill="none" />
          <path d="M6 4.5h11.5l-3.2 3.2 3.2 3.2H6z" strokeWidth="0" />
        </svg>
      );
    case '천도': // 집 + 이동
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 11 11 4.5l7.5 6.5" />
          <path d="M6 10.5V19h10v-8.5" />
          <path d="M17 14.5h4.5m0 0-2-2m2 2-2 2" />
        </svg>
      );
    case '조약': // 두루마리
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <rect x="5" y="4" width="14" height="16" rx="2" />
          <path d="M9 9h6M9 13h6M9 17h3.5" />
        </svg>
      );
  }
}

interface PinProps {
  event: HistEvent;
  pulsing: boolean;
  selected: boolean;
  onClick: () => void;
}

export function EventPin({ event, pulsing, selected, onClick }: PinProps) {
  return (
    <button
      type="button"
      className={`event-pin${pulsing ? ' pulsing' : ''}${selected ? ' selected' : ''}`}
      style={{ '--pin-color': TYPE_COLORS[event.type] } as React.CSSProperties}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={`${event.title} (${event.year}) — ${event.summary}`}
      aria-label={`${event.title}, ${event.year}년`}
    >
      {pulsing && <span className="pin-pulse" aria-hidden />}
      <span className="pin-icon">
        <Icon type={event.type} />
      </span>
    </button>
  );
}

export function isEventActive(event: HistEvent, year: number): boolean {
  const [start, end] = event.activeRange ?? [event.year - EVENT_WINDOW, event.year + EVENT_WINDOW];
  return year >= start && year <= end;
}

interface MarkersProps {
  map: maplibregl.Map;
  events: HistEvent[];
  year: number;
}

/**
 * HTML Marker(React 컴포넌트) 방식: 각 핀 = maplibregl.Marker에
 * React 포털로 <EventPin/>을 붙인다. 활성 핀만 DOM에 유지해 성능 관리.
 */
export function EventMarkers({ map, events, year }: MarkersProps) {
  const markersRef = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>());
  const [, forceRender] = useState(0);
  const selectedEventId = useTimeline((s) => s.selectedEventId);
  const selectEvent = useTimeline((s) => s.selectEvent);

  const active = events.filter((e) => isEventActive(e, year));

  useEffect(() => {
    const markers = markersRef.current;
    const activeIds = new Set(active.map((e) => e.id));
    let changed = false;

    for (const e of active) {
      if (!markers.has(e.id)) {
        const el = document.createElement('div');
        el.className = 'event-marker';
        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat(e.coord)
          .addTo(map);
        markers.set(e.id, { marker, el });
        changed = true;
      }
    }
    for (const [id, { marker }] of markers) {
      if (!activeIds.has(id)) {
        marker.remove();
        markers.delete(id);
        changed = true;
      }
    }
    if (changed) forceRender((n) => n + 1);
  }, [map, active]);

  useEffect(() => {
    const markers = markersRef.current;
    return () => {
      for (const { marker } of markers.values()) marker.remove();
      markers.clear();
    };
  }, []);

  return (
    <>
      {active.map((e) => {
        const entry = markersRef.current.get(e.id);
        if (!entry) return null;
        return createPortal(
          <EventPin
            event={e}
            pulsing={Math.abs(year - e.year) <= 1}
            selected={selectedEventId === e.id}
            onClick={() => selectEvent(selectedEventId === e.id ? null : e.id)}
          />,
          entry.el,
          e.id
        );
      })}
    </>
  );
}
