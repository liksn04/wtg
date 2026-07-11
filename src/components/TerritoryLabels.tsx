import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import type { TerritoryFC } from '../hooks/useMorphedGeometry';
import { ringArea, ringCentroid } from '../engine/geometry';

/** 국가색을 어둡게 — 양피지 배경 위 라벨 가독성 확보 */
function darken(hex: string, factor = 0.55): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r}, ${g}, ${b})`;
}

interface Props {
  map: maplibregl.Map;
  territories: TerritoryFC;
}

/**
 * 국가 이름 라벨 — 폴리곤 면적가중 중심에 비인터랙티브 마커로 표시.
 * 모핑 프레임마다 위치가 따라 움직이고, 등장/소멸 opacity를 그대로 이어받는다.
 * (symbol layer 대신 HTML 마커: 글리프 서버 없이 웹폰트를 그대로 쓰기 위함)
 */
export function TerritoryLabels({ map, territories }: Props) {
  const markersRef = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>());
  const [, forceRender] = useState(0);

  useEffect(() => {
    const markers = markersRef.current;
    const ids = new Set(territories.features.map((f) => f.properties.id));
    let changed = false;

    for (const f of territories.features) {
      const ring = f.geometry.coordinates[0] as [number, number][];
      const [lng, lat] = ringCentroid(ring);
      let entry = markers.get(f.properties.id);
      if (!entry) {
        const el = document.createElement('div');
        el.className = 'territory-label';
        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([lng, lat])
          .addTo(map);
        entry = { marker, el };
        markers.set(f.properties.id, entry);
        changed = true;
      } else {
        entry.marker.setLngLat([lng, lat]);
      }
      // 면적에 따라 글자 크기 (가야처럼 작은 나라는 작게)
      const area = ringArea(ring);
      const size = Math.max(11, Math.min(19, 9 + Math.sqrt(area) * 1.9));
      entry.el.textContent = f.properties.name;
      entry.el.style.fontSize = `${size.toFixed(1)}px`;
      entry.el.style.color = darken(f.properties.color);
      entry.el.style.opacity = String(f.properties.opacity);
    }
    for (const [id, { marker }] of markers) {
      if (!ids.has(id)) {
        marker.remove();
        markers.delete(id);
        changed = true;
      }
    }
    if (changed) forceRender((n) => n + 1);
  }, [map, territories]);

  useEffect(() => {
    const markers = markersRef.current;
    return () => {
      for (const { marker } of markers.values()) marker.remove();
      markers.clear();
    };
  }, []);

  return null;
}
