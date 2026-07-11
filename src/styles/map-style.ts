import type { StyleSpecification } from 'maplibre-gl';

/**
 * "역사 지도" 룩: 현대 도로·도시명·행정경계 라벨이 전혀 없는 미니멀 스타일.
 * 상용 스타일을 쓰지 않고 처음부터 조립한다.
 * - 배경: 세피아 톤 바다
 * - land: Natural Earth 해안선 (번들, 키 불필요)
 * - MapTiler 키가 있으면 hillshade(지형 음영)를 land 위에 얹음 (MapCanvas에서 추가)
 */
export const OCEAN_COLOR = '#a9bcbd';
export const LAND_COLOR = '#ece3cb';
export const COAST_COLOR = '#b3a888';

export function buildBaseStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      land: {
        type: 'geojson',
        data: `${import.meta.env.BASE_URL}data/basemap/land.json`,
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': OCEAN_COLOR },
      },
      {
        id: 'land-fill',
        type: 'fill',
        source: 'land',
        paint: { 'fill-color': LAND_COLOR },
      },
      {
        id: 'coastline',
        type: 'line',
        source: 'land',
        paint: { 'line-color': COAST_COLOR, 'line-width': 1 },
      },
    ],
  };
}
