import {
  CONTROL_YEARS,
  STATE_COLORS,
  type ControlSnapshot,
  type HistEvent,
  type Ring,
} from './types';

// 좌표가 이 범위(동북아)를 벗어나면 데이터 입력 실수로 간주
const BBOX = { west: 110, south: 24, east: 145, north: 52 };

function assertRing(ring: Ring, ctx: string): Ring {
  if (!Array.isArray(ring) || ring.length < 4) {
    throw new Error(`[data] ${ctx}: 링 꼭짓점이 너무 적습니다`);
  }
  for (const [lng, lat] of ring) {
    if (lng < BBOX.west || lng > BBOX.east || lat < BBOX.south || lat > BBOX.north) {
      throw new Error(`[data] ${ctx}: 좌표 [${lng}, ${lat}]가 동북아 범위를 벗어남`);
    }
  }
  // 닫힌 링 보장 (첫 점 == 끝 점)
  const [fx, fy] = ring[0];
  const [lx, ly] = ring[ring.length - 1];
  if (fx !== lx || fy !== ly) return [...ring, [fx, fy]];
  return ring;
}

export async function loadSnapshots(): Promise<ControlSnapshot[]> {
  const snapshots = await Promise.all(
    CONTROL_YEARS.map(async (year) => {
      const res = await fetch(`${import.meta.env.BASE_URL}data/snapshots/${year}.json`);
      if (!res.ok) throw new Error(`snapshot ${year} 로딩 실패 (${res.status})`);
      const snap = (await res.json()) as ControlSnapshot;
      for (const s of snap.states) {
        if (!STATE_COLORS[s.id]) {
          throw new Error(`[data] ${year}: 알 수 없는 국가 id '${s.id}' (팔레트에 없음)`);
        }
        s.color = s.color || STATE_COLORS[s.id];
        s.ring = assertRing(s.ring, `${year}/${s.id}`);
      }
      return snap;
    })
  );
  return snapshots.sort((a, b) => a.year - b.year);
}

export async function loadEvents(): Promise<HistEvent[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/events.json`);
  if (!res.ok) throw new Error(`events.json 로딩 실패 (${res.status})`);
  const events = (await res.json()) as HistEvent[];
  for (const e of events) {
    const [lng, lat] = e.coord;
    if (lng < BBOX.west || lng > BBOX.east || lat < BBOX.south || lat > BBOX.north) {
      throw new Error(`[data] event ${e.id}: 좌표가 동북아 범위를 벗어남`);
    }
  }
  return events.sort((a, b) => a.year - b.year);
}
