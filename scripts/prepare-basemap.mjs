// Natural Earth 50m land를 받아 동북아 bbox로 클리핑해
// public/data/basemap/land.json 으로 저장한다.
// MapTiler 키 없이도 해안선이 보이는 fallback 배경을 만들기 위한 1회성 스크립트.
import { writeFileSync, mkdirSync } from 'node:fs';
import * as turf from '@turf/turf';

const SRC =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson';
const BBOX = [110, 24, 145, 52]; // [west, south, east, north]

const res = await fetch(SRC);
if (!res.ok) throw new Error(`download failed: ${res.status}`);
const land = await res.json();

// bboxClip은 빈 폴리곤/짧은 링을 남길 수 있어 정리 필요 (maplibre 워커가 죽는다)
function cleanPolys(geom) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  return polys
    .map((rings) => rings.filter((r) => Array.isArray(r) && r.length >= 4))
    .filter((rings) => rings.length > 0);
}

const clipped = [];
for (const f of land.features) {
  try {
    const c = turf.bboxClip(f, BBOX);
    if (c.geometry.coordinates.length === 0) continue;
    turf.truncate(c, { precision: 3, mutate: true });
    const polys = cleanPolys(c.geometry);
    if (polys.length === 0) continue;
    clipped.push({
      type: 'Feature',
      properties: {},
      geometry:
        polys.length === 1
          ? { type: 'Polygon', coordinates: polys[0] }
          : { type: 'MultiPolygon', coordinates: polys },
    });
  } catch {
    // 일부 지오메트리는 클리핑 실패 가능 — 무시
  }
}

const fc = { type: 'FeatureCollection', features: clipped };
mkdirSync('public/data/basemap', { recursive: true });
writeFileSync('public/data/basemap/land.json', JSON.stringify(fc));
console.log(`wrote ${clipped.length} features`);
