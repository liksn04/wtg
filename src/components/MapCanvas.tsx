import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { buildBaseStyle } from '../styles/map-style';
import type { TerritoryFC } from '../hooks/useMorphedGeometry';
import type { HistEvent } from '../data/types';
import { EventMarkers } from './EventPin';
import { TerritoryLabels } from './TerritoryLabels';
import { useTimeline } from '../hooks/useTimeline';

const EMPTY_FC: TerritoryFC = { type: 'FeatureCollection', features: [] };

interface Props {
  territories: TerritoryFC | null;
  events: HistEvent[];
  year: number;
}

export function MapCanvas({ territories, events, year }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);

  // 지도 초기화 (1회)
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildBaseStyle(),
      center: [127.5, 38.5],
      zoom: 5,
      minZoom: 3.5,
      maxZoom: 9,
      maxBounds: [
        [110, 24],
        [145, 52],
      ],
      dragRotate: false, // 역사 지도는 top-down이 읽기 좋다
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(
      new maplibregl.AttributionControl({
        compact: false,
        customAttribution: '해안선: Natural Earth · 경계: 학습용 단순화(추정 포함)',
      }),
      'bottom-left'
    );
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      // 지형 음영 (MapTiler 키가 있을 때만 — 없으면 세피아 배경 fallback으로 동작)
      const key = import.meta.env.VITE_MAPTILER_KEY as string | undefined;
      if (key) {
        try {
          map.addSource('terrain', {
            type: 'raster-dem',
            url: `https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=${key}`,
          });
          map.addLayer({
            id: 'hillshade',
            type: 'hillshade',
            source: 'terrain',
            paint: {
              'hillshade-exaggeration': 0.35,
              'hillshade-shadow-color': '#8a7a5c',
              'hillshade-highlight-color': '#fffbf0',
            },
          });
        } catch (err) {
          console.warn('지형 타일 로딩 실패 — 세피아 배경으로 동작', err);
        }
      }

      // 영역(국경) 레이어: 프레임마다 갱신되는 단일 GeoJSON source
      map.addSource('territories', { type: 'geojson', data: EMPTY_FC });
      map.addLayer({
        id: 'territory-fill',
        type: 'fill',
        source: 'territories',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['*', 0.45, ['get', 'opacity']],
        },
      });
      map.addLayer({
        id: 'territory-line',
        type: 'line',
        source: 'territories',
        filter: ['==', ['get', 'confidence'], 'solid'],
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 1.6,
          'line-opacity': ['*', 0.9, ['get', 'opacity']],
        },
      });
      // 불확실한 경계(고구려·발해 북방 등)는 흐릿한 soft edge로
      map.addLayer({
        id: 'territory-line-soft',
        type: 'line',
        source: 'territories',
        filter: ['==', ['get', 'confidence'], 'uncertain'],
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 5,
          'line-blur': 6,
          'line-opacity': ['*', 0.55, ['get', 'opacity']],
        },
      });
      setReady(true);
    });

    // 지도 빈 곳 클릭 → 열려 있는 팝업 닫기 (핀 클릭은 stopPropagation으로 여기 안 옴)
    map.on('click', () => useTimeline.getState().selectEvent(null));

    mapRef.current = map;
    return () => {
      mapRef.current = null;
      setReady(false);
      map.remove();
    };
  }, []);

  // 매 프레임 영역 갱신 — 폴리곤이 소수(≤6)라 setData로 충분히 가볍다
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !territories) return;
    const src = map.getSource('territories') as maplibregl.GeoJSONSource | undefined;
    src?.setData(territories);
  }, [territories, ready]);

  return (
    <div ref={containerRef} className="map-canvas">
      {/* 종이 그레인 + 비네트 — 지도 위, UI 아래 */}
      <div className="map-texture" aria-hidden />
      {ready && mapRef.current && territories && (
        <TerritoryLabels map={mapRef.current} territories={territories} />
      )}
      {ready && mapRef.current && (
        <EventMarkers map={mapRef.current} events={events} year={year} />
      )}
    </div>
  );
}
