import type { Ring } from '../data/types';

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function centroid(ring: Ring): [number, number] {
  // 마지막 점(=첫 점 중복)은 제외하고 평균 — 단순화된 링이라 충분
  const pts = ring.length > 1 ? ring.slice(0, -1) : ring;
  let x = 0;
  let y = 0;
  for (const [lng, lat] of pts) {
    x += lng;
    y += lat;
  }
  return [x / pts.length, y / pts.length];
}

/** 중심점 기준으로 링을 균일 스케일 */
export function scaleRing(ring: Ring, factor: number): Ring {
  const [cx, cy] = centroid(ring);
  return ring.map(([lng, lat]) => [cx + (lng - cx) * factor, cy + (lat - cy) * factor]);
}

export interface LifecycleFrame {
  ring: Ring;
  opacity: number; // 0~1
}

/**
 * 등장/소멸은 형태 보간이 아니라 투명도 + 중심 기준 스케일로 처리.
 * (예: 562 대가야 소멸, 698 발해 등장)
 */
export function appearFrame(ring: Ring, t: number): LifecycleFrame {
  const e = easeInOutCubic(t);
  return { ring: scaleRing(ring, 0.9 + 0.1 * e), opacity: e };
}

export function disappearFrame(ring: Ring, t: number): LifecycleFrame {
  const e = easeInOutCubic(1 - t);
  return { ring: scaleRing(ring, 0.9 + 0.1 * e), opacity: e };
}
