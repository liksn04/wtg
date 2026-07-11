// 좌표는 GeoJSON 표준 순서: [경도(lng), 위도(lat)]
export type Coord = [number, number];

// 단일 폴리곤 외곽 링. flubber는 단순 링(구멍 없는 폴리곤)을 다룸.
export type Ring = Coord[];

export interface StatePolygon {
  /** 스냅샷 간 매칭용 안정 식별자. 절대 바뀌면 안 됨. 예: 'goguryeo' */
  id: string;
  /** 표시명. 예: '고구려' */
  name: string;
  /** 채움색 (hex). 국가별 고정 팔레트 권장 */
  color: string;
  /** 외곽선 (단순화된 경계) */
  ring: Ring;
  /** 경계 신뢰도. 'uncertain'이면 soft edge(흐릿한 선)로 렌더. */
  confidence?: 'solid' | 'uncertain';
}

export interface ControlSnapshot {
  /** 이 경계가 '역사적 사실'로 취급되는 연도 */
  year: number;
  /** 시대 명칭. 예: '고구려 최대 남하' */
  label: string;
  /** 정보 패널에 뜰 2~4문장 맥락 설명 */
  description: string;
  /** 이 시점에 존재하는 국가들 */
  states: StatePolygon[];
}

export type EventType =
  | '전투' // 칼 아이콘
  | '함락' // 불꽃
  | '멸망' // 불꽃(다른 톤)
  | '건국' // 깃발/새싹
  | '천도' // 집/이동
  | '조약'; // 두루마리

export interface HistEvent {
  id: string;
  /** 사건 발생 연도 */
  year: number;
  coord: Coord;
  type: EventType;
  /** 팝업 제목. 예: '살수대첩' */
  title: string;
  /** 한 줄 요약 (핀 hover / 리스트 미리보기) */
  summary: string;
  /** 팝업 본문 (2~4문장) */
  detail: string;
  /** 핀이 지도에 보이는 연도 범위. 미지정 시 [year-δ, year+δ] 기본값 */
  activeRange?: [number, number];
  /** 출처/참고 (선택) */
  source?: string;
}

/** 국가 색상 팔레트 — 스냅샷마다 색이 튀지 않게 국가별 고정 */
export const STATE_COLORS: Record<string, string> = {
  goguryeo: '#C0392B', // 고구려 - 적
  baekje: '#2980B9', // 백제 - 청
  silla: '#27AE60', // 신라 - 녹 (통일신라도 같은 id/색 유지 → 매끄러운 모핑)
  gaya: '#E67E22', // 가야 - 주황
  balhae: '#8E44AD', // 발해 - 보라
  unified_silla: '#27AE60', // 통일신라(신라 계승 색 유지)
  tang: '#7F8C8D', // 당(외부 세력) - 회색
};

/** 타임라인 범위 */
export const YEAR_MIN = 350;
export const YEAR_MAX = 830;

/** 통제 연도 목록 (public/data/snapshots/{year}.json) */
export const CONTROL_YEARS = [375, 475, 555, 660, 676, 820] as const;

/** 이벤트 핀 기본 활성 윈도 (±년) */
export const EVENT_WINDOW = 8;
