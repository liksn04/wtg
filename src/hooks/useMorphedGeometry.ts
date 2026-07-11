import { useMemo } from 'react';
import type { ControlSnapshot, Ring } from '../data/types';
import { resolveMorph, type MorphResolution } from '../engine/timeline';
import { getMorphPlan } from '../engine/morph';
import { appearFrame, disappearFrame } from '../engine/lifecycle';

export interface TerritoryProps {
  id: string;
  name: string;
  color: string;
  opacity: number;
  confidence: 'solid' | 'uncertain';
}

export type TerritoryFC = GeoJSON.FeatureCollection<GeoJSON.Polygon, TerritoryProps>;

function closeRing(ring: Ring): Ring {
  const [fx, fy] = ring[0];
  const [lx, ly] = ring[ring.length - 1];
  if (fx !== lx || fy !== ly) return [...ring, [fx, fy]];
  return ring;
}

function feature(ring: Ring, props: TerritoryProps): GeoJSON.Feature<GeoJSON.Polygon, TerritoryProps> {
  return {
    type: 'Feature',
    properties: props,
    geometry: { type: 'Polygon', coordinates: [closeRing(ring)] },
  };
}

/** 연도 t에 해당하는 현재 프레임의 GeoJSON FeatureCollection을 조립 */
export function buildFrame(resolution: MorphResolution): TerritoryFC {
  const { from, to, t } = resolution;
  const features: GeoJSON.Feature<GeoJSON.Polygon, TerritoryProps>[] = [];

  if (from.year === to.year) {
    // 통제 연도 정지 상태 — 보간 불필요
    for (const s of from.states) {
      features.push(
        feature(s.ring, {
          id: s.id,
          name: s.name,
          color: s.color,
          opacity: 1,
          confidence: s.confidence ?? 'solid',
        })
      );
    }
    return { type: 'FeatureCollection', features };
  }

  const plans = getMorphPlan(from, to);
  for (const plan of plans) {
    if (plan.kind === 'morph' && plan.tween) {
      features.push(
        feature(plan.tween(t), {
          id: plan.id,
          name: plan.name,
          color: plan.color,
          opacity: 1,
          confidence: (t < 0.5 ? plan.confidenceFrom : plan.confidenceTo) ?? 'solid',
        })
      );
    } else if (plan.kind === 'appear' && plan.ring) {
      const f = appearFrame(plan.ring, t);
      if (f.opacity <= 0.01) continue;
      features.push(
        feature(f.ring, {
          id: plan.id,
          name: plan.name,
          color: plan.color,
          opacity: f.opacity,
          confidence: plan.confidenceTo ?? 'solid',
        })
      );
    } else if (plan.kind === 'disappear' && plan.ring) {
      const f = disappearFrame(plan.ring, t);
      if (f.opacity <= 0.01) continue;
      features.push(
        feature(f.ring, {
          id: plan.id,
          name: plan.name,
          color: plan.color,
          opacity: f.opacity,
          confidence: plan.confidenceFrom ?? 'solid',
        })
      );
    }
  }
  return { type: 'FeatureCollection', features };
}

export function useMorphedGeometry(year: number, snapshots: ControlSnapshot[] | null) {
  return useMemo(() => {
    if (!snapshots || snapshots.length === 0) return null;
    const resolution = resolveMorph(year, snapshots);
    return { resolution, fc: buildFrame(resolution) };
  }, [year, snapshots]);
}
