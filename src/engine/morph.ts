import { interpolate } from 'flubber';
import type { ControlSnapshot, Ring } from '../data/types';

export type TweenFn = (t: number) => Ring;

export interface MorphPlan {
  id: string;
  name: string;
  color: string;
  kind: 'morph' | 'appear' | 'disappear';
  /** kind==='morph'일 때 t → 현재 프레임 링 */
  tween?: TweenFn;
  /** appear/disappear는 고정 형태 + opacity/scale로 처리 */
  ring?: Ring;
  confidenceFrom?: 'solid' | 'uncertain';
  confidenceTo?: 'solid' | 'uncertain';
}

// from/to 스냅샷을 비교해 국가별 계획 수립.
// - 양쪽 존재: interpolate로 형태 보간
// - to에만: 'appear' (페이드+스케일 인)
// - from에만: 'disappear' (페이드+스케일 아웃)
export function buildMorphPlan(from: ControlSnapshot, to: ControlSnapshot): MorphPlan[] {
  const fromMap = new Map(from.states.map((s) => [s.id, s]));
  const toMap = new Map(to.states.map((s) => [s.id, s]));
  const ids = new Set([...fromMap.keys(), ...toMap.keys()]);
  const plans: MorphPlan[] = [];

  for (const id of ids) {
    const a = fromMap.get(id);
    const b = toMap.get(id);
    if (a && b) {
      plans.push({
        id,
        name: b.name,
        color: b.color,
        kind: 'morph',
        // flubber: 링 배열 허용. 지리좌표(도 단위) 그대로 사용 → 점 밀도 0.5도 간격
        // string:false 필수 — 기본값은 SVG path 문자열 반환이라 GeoJSON에 못 쓴다
        tween: interpolate(a.ring, b.ring, { maxSegmentLength: 0.5, string: false }) as TweenFn,
        confidenceFrom: a.confidence ?? 'solid',
        confidenceTo: b.confidence ?? 'solid',
      });
    } else if (b && !a) {
      plans.push({
        id,
        name: b.name,
        color: b.color,
        kind: 'appear',
        ring: b.ring,
        confidenceTo: b.confidence ?? 'solid',
      });
    } else if (a && !b) {
      plans.push({
        id,
        name: a.name,
        color: a.color,
        kind: 'disappear',
        ring: a.ring,
        confidenceFrom: a.confidence ?? 'solid',
      });
    }
  }
  return plans;
}

// 성능 규칙: buildMorphPlan은 from/to가 바뀔 때만 1회 실행하고 캐싱.
// 매 프레임에는 이미 만들어 둔 tween(t)만 호출한다.
const planCache = new Map<string, MorphPlan[]>();

export function getMorphPlan(from: ControlSnapshot, to: ControlSnapshot): MorphPlan[] {
  const key = `${from.year}->${to.year}`;
  let plans = planCache.get(key);
  if (!plans) {
    plans = buildMorphPlan(from, to);
    planCache.set(key, plans);
  }
  return plans;
}
