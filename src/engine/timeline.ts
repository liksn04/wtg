import type { ControlSnapshot } from '../data/types';

export interface MorphResolution {
  from: ControlSnapshot;
  to: ControlSnapshot;
  t: number; // 0=from, 1=to
  isExact: boolean; // 통제 연도에 정확히 있으면 true → '추정' 배지 숨김
}

// snapshots는 year 오름차순 정렬 가정
export function resolveMorph(year: number, snapshots: ControlSnapshot[]): MorphResolution {
  const first = snapshots[0];
  const last = snapshots[snapshots.length - 1];
  if (year <= first.year) return { from: first, to: first, t: 0, isExact: true };
  if (year >= last.year) return { from: last, to: last, t: 1, isExact: true };

  for (let i = 0; i < snapshots.length - 1; i++) {
    const a = snapshots[i];
    const b = snapshots[i + 1];
    if (year >= a.year && year <= b.year) {
      const t = (year - a.year) / (b.year - a.year);
      const isExact = year === a.year || year === b.year;
      return { from: a, to: b, t, isExact };
    }
  }
  return { from: last, to: last, t: 1, isExact: true };
}
