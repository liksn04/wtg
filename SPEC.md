# 한국사 영토 변화 & 사건 타임라인 지도 — 기획서 (SPEC)

> 연도 슬라이더를 드래그하면 지도 위 국경선이 부드럽게 변하고, 주요 전투·사건 핀을 클릭하면 미니 팝업으로 스토리가 뜨는 역사 웹 앱.
>
> **문서 목적:** 이 문서 하나만 리포에 넣으면 곧바로 코딩을 시작할 수 있는 수준의 상세 명세.
> **상태:** MVP 설계 확정본 (v1)

---

## 0. 한눈에 보는 확정 사항

| 항목 | 결정 | 이유 |
|---|---|---|
| **MVP 범위** | 삼국시대 ~ 남북국시대 (약 4C~9C) | 국경이 가장 역동적이라 슬라이더 메커니즘 증명에 최적 |
| **비주얼** | 실제 지형 기반 (MapLibre GL + terrain) | 산·강·해안선 위에 역사 국경을 얹어 몰입감 |
| **슬라이더 동작** | 부드러운 모핑 (flubber) | 시각적 재미 우선. 단, 정직성 원칙과 병행 |
| **프론트 스택** | React + Vite + TypeScript | 기존 워크플로우와 동일 |
| **빌드 순서** | 슬라이더+이벤트 핀 먼저 → 국경 모핑 → 지형 타일 | 쉬운 재미부터, 리스크 큰 국경은 뒤로 |

**핵심 설계 철학 (반드시 지킬 것):**
통제 연도(control year)의 경계선만 "역사적 사실"이고, **그 사이 프레임은 시각적으로 만들어낸 전환(연출)**이다. 앱은 이 사실을 사용자에게 솔직하게 표시한다. (§13 참고)

---

## 1. 프로젝트 개요

### 1.1 한 줄 정의
하단 연도 슬라이더로 삼국~남북국시대의 영토 변화를 애니메이션으로 보여주고, 주요 사건을 인터랙티브 핀 + 팝업으로 탐험하는 역사 학습용 웹 앱.

### 1.2 목표 사용자
- 한국사에 관심 있는 일반 사용자 / 학생
- "지도 위에서 시간이 흐르는" 감각으로 역사를 직관적으로 이해하고 싶은 사람

### 1.3 핵심 사용자 경험
1. 화면 대부분 = 지형이 보이는 지도
2. 하단 = 연도 슬라이더 (드래그 또는 ▶ 재생)
3. 슬라이더를 움직이면 국가별 색칠 영역이 부드럽게 변형
4. 특정 연도에 다다르면 칼/불꽃/두루마리 핀이 활성화(pulse)
5. 핀 클릭 → 미니 팝업 카드로 사건 스토리
6. 측면/하단 패널 = 현재 시대의 맥락 설명이 스크럽에 따라 갱신

---

## 2. 확정된 핵심 결정 (상세 근거)

### 2.1 왜 삼국~남북국시대부터인가
- 이 구간은 고구려·백제·신라 3자 + 가야가 병존하다가 → 통일신라 + 발해(남북국)로 재편되는, **국경이 가장 극적으로 요동치는** 시기.
- 엔진은 데이터만 추가하면 다른 시대로 확장 가능하므로, 가장 임팩트 큰 구간에서 먼저 완성한다.
- 확장 계획(고려/조선/현대)은 §16 백로그.

### 2.2 왜 MapLibre GL인가 (실제 지형 기반)
- "실제 지형 기반"을 선택했으므로 D3 순수 SVG보다 **MapLibre GL**이 적합.
- 지형(hillshade / terrain-DEM)을 배경으로 깔되, **현대 도로·현재 도시명 라벨 레이어는 끈다** (시대착오 방지 = 몰입 유지).
- 산맥·강·해안선처럼 **시대 불변 지형** 위에 역사 국경 폴리곤(GeoJSON)을 반투명으로 얹는다.
- ⚠️ 제대로 된 terrain/위성 타일은 **MapTiler 등 provider의 API 키**가 필요하다. 이 부분은 아티팩트가 아니라 로컬 Vite 리포에서 환경변수로 붙인다(§6.4).

### 2.3 왜 flubber 모핑인가 (그리고 정직성)
- "부드러운 모핑"을 선택했으므로 폴리곤 간 형태 보간에 **flubber**를 쓴다.
- `interpolate(A, B)`가 t(0~1)로 두 폴리곤 사이를 채워주고, 꼭짓점 수가 달라도 자동 정렬.
- **주의:** 실제 국경은 연속적으로 변하지 않는다(전투로 확 바뀜). 모핑 중간 프레임은 사실이 아니므로, 통제 연도 사이일 때는 지도에 **"전환 애니메이션 (추정)"** 배지를 띄운다.
- 국가의 **건국/멸망**은 모핑이 아니라 **페이드 + 스케일**로 처리한다(없던 게 스르륵 나타나거나 사라짐). 형태 보간 대상은 "양쪽 스냅샷에 모두 존재하는 국가"뿐.

---

## 3. 기술 스택 & 의존성

### 3.1 스택
- **런타임/프레임워크:** React 18 + TypeScript
- **번들러:** Vite
- **지도:** MapLibre GL JS
- **형태 보간:** flubber
- **지오메트리 유틸(선택):** @turf/turf (단순화, 중심점 계산, 면적 등)
- **상태관리(선택):** zustand (가볍고 슬라이더-지도 동기화에 적합)

### 3.2 package.json 의존성 (초안)
```jsonc
{
  "dependencies": {
    "react": "^18",
    "react-dom": "^18",
    "maplibre-gl": "^4",     // 설치 시점 최신 확인
    "flubber": "^0.4",
    "zustand": "^4",         // 선택
    "@turf/turf": "^7"       // 선택
  },
  "devDependencies": {
    "typescript": "^5",
    "vite": "^5",
    "@vitejs/plugin-react": "^4",
    "@types/react": "^18",
    "@types/react-dom": "^18"
    // flubber는 타입 정의가 빈약할 수 있음 → src/types/flubber.d.ts로 보강(§15.4)
  }
}
```
> ⚠️ 버전은 착수 시점에 npm 최신을 확인할 것. MapLibre terrain API와 flubber 시그니처는 아래 예시가 개념 수준이며, **실제 구현 전 각 라이브러리 최신 docs 확인** 필요.

---

## 4. 폴더 구조 (제안)

```
history-map/                      # 리포명은 자유 (예: gojoseon-timeline)
├─ public/
│  └─ data/
│     ├─ snapshots/               # 통제 연도별 경계 데이터
│     │  ├─ 375.json
│     │  ├─ 475.json
│     │  ├─ 555.json
│     │  ├─ 660.json
│     │  ├─ 676.json
│     │  └─ 820.json
│     └─ events.json              # 사건 핀 데이터 (단일 파일)
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx
│  ├─ components/
│  │  ├─ MapCanvas.tsx            # MapLibre 초기화 + 레이어 관리
│  │  ├─ TimelineSlider.tsx       # 연도 슬라이더 + 통제연도 눈금
│  │  ├─ PlaybackControls.tsx     # ▶/⏸ 재생, 속도
│  │  ├─ EventPin.tsx             # 개별 핀 (아이콘 + pulse)
│  │  ├─ EventPopup.tsx           # 사건 팝업 카드
│  │  ├─ PeriodPanel.tsx          # 현재 시대 맥락 패널
│  │  └─ EstimateBadge.tsx        # "전환 애니메이션(추정)" 배지
│  ├─ engine/
│  │  ├─ timeline.ts              # 연도 → (이전/다음 스냅샷, t) 계산
│  │  ├─ morph.ts                 # flubber tween 생성/캐싱
│  │  └─ lifecycle.ts             # 국가 등장/소멸 페이드·스케일
│  ├─ hooks/
│  │  ├─ useTimeline.ts           # 슬라이더 상태 + 재생 루프
│  │  └─ useMorphedGeometry.ts    # t에 따른 현재 프레임 지오메트리
│  ├─ data/
│  │  ├─ types.ts                 # 아래 §5 인터페이스
│  │  └─ loaders.ts               # 스냅샷/이벤트 로딩·검증
│  ├─ styles/
│  │  └─ map-style.json           # MapLibre 미니멀 스타일 (라벨 제거)
│  └─ types/
│     └─ flubber.d.ts             # 타입 보강
├─ .env.local                     # VITE_MAPTILER_KEY 등 (git 제외)
├─ package.json
└─ SPEC.md                        # 이 문서
```

---

## 5. 데이터 모델 (TypeScript)

`src/data/types.ts`:

```typescript
// 좌표는 GeoJSON 표준 순서: [경도(lng), 위도(lat)]
export type Coord = [number, number];

// 단일 폴리곤 외곽 링. flubber는 단순 링(구멍 없는 폴리곤)을 다룸.
// 첫 점과 끝 점은 같게(닫힌 링) 두는 것을 권장.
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
  /**
   * 경계 신뢰도. 'uncertain'이면 soft edge(흐릿한 선)로 렌더.
   * 예: 고구려·발해 북방 경계
   */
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
  | '전투'    // 칼 아이콘
  | '함락'    // 불꽃
  | '멸망'    // 불꽃(다른 톤)
  | '건국'    // 깃발/새싹
  | '천도'    // 집/이동
  | '조약';   // 두루마리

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
  /**
   * 핀이 지도에 보이는 연도 범위. 미지정 시 [year-δ, year+δ] 기본값 사용.
   * 사건 연도에 정확히 도달하면 pulse 강조.
   */
  activeRange?: [number, number];
  /** 출처/참고 (선택) */
  source?: string;
}
```

### 5.1 국가 색상 팔레트 (고정)
스냅샷마다 색이 튀지 않게 국가별로 고정한다.

```typescript
export const STATE_COLORS: Record<string, string> = {
  goguryeo:   '#C0392B', // 고구려 - 적
  baekje:     '#2980B9', // 백제 - 청
  silla:      '#27AE60', // 신라 - 녹
  gaya:       '#E67E22', // 가야 - 주황
  balhae:     '#8E44AD', // 발해 - 보라
  unified_silla: '#27AE60', // 통일신라(신라 계승 색 유지)
  tang:       '#7F8C8D', // 당(외부 세력) - 회색
};
```

---

## 6. 지도 렌더링 상세 (MapLibre GL)

### 6.1 초기 설정
- `center`: 한반도 중심 부근 (예: `[127.5, 38.0]`)
- `zoom`: 5 전후 (만주~한반도 남부가 한 화면에)
- `maxBounds`: 동북아로 제한해 사용자가 엉뚱한 곳으로 못 가게
- 지도 회전/기울기(pitch)는 기본 잠금(역사 지도라 top-down이 읽기 좋음)

### 6.2 "역사 지도" 룩 만들기 (중요)
- 상용 스타일을 그대로 쓰지 말 것 → 현대 도로/도시/국경 라벨이 시대착오적.
- `src/styles/map-style.json`에서:
  - 도로, POI, 현재 행정경계, 라벨 레이어 **제거 또는 visibility: none**
  - 남기는 것: 지형(hillshade), 물(강/바다), 대략적 해안선
  - 배경은 세피아/양피지 톤으로 살짝 조정하면 역사 느낌 ↑ (지형 위 반투명 오버레이 레이어)

### 6.3 영역(국경) 레이어 구조
프레임마다 갱신되는 단일 GeoJSON source 하나로 관리:
```
source: 'territories' (FeatureCollection)
 ├─ layer 'territory-fill'   : fill, fill-opacity ~0.45, fill-color = feature.properties.color
 ├─ layer 'territory-line'   : line, 경계선
 └─ layer 'territory-line-soft': line-blur 크게 → confidence==='uncertain'인 경계용
```
- confidence에 따라 line filter를 나눠 solid/soft를 다르게 렌더.
- 매 애니메이션 프레임에서 `map.getSource('territories').setData(currentFC)` 호출(§7).

### 6.4 지형 타일 & API 키
```typescript
// terrain (개념 예시 — 최신 MapLibre docs 확인)
map.addSource('terrain', {
  type: 'raster-dem',
  url: `https://api.maptiler.com/tiles/terrain-rgb/tiles.json?key=${import.meta.env.VITE_MAPTILER_KEY}`,
});
map.setTerrain({ source: 'terrain', exaggeration: 1.2 });
// hillshade 레이어도 함께 추가하면 산맥이 살아남
```
- 키는 `.env.local`의 `VITE_MAPTILER_KEY`로. **커밋 금지** (`.gitignore`).
- 키 없이도 개발할 수 있게: 키 미설정 시 **단색/세피아 배경 fallback**으로 동작하도록 방어 코드.

### 6.5 핀 렌더 방식
- **HTML Marker(React 컴포넌트) 방식 권장** (symbol layer보다 pulse 애니메이션·클릭·팝업 제어가 쉬움).
- 각 핀 = `maplibregl.Marker`에 React로 만든 `<EventPin/>` 엘리먼트를 붙임.
- 활성 핀만 DOM에 추가/제거해 성능 관리.

---

## 7. 모핑 엔진 상세 (flubber + lifecycle)

### 7.1 타임라인 → 보간 파라미터
`src/engine/timeline.ts`:
```typescript
import type { ControlSnapshot } from '../data/types';

export interface MorphResolution {
  from: ControlSnapshot;
  to: ControlSnapshot;
  t: number; // 0=from, 1=to
  isExact: boolean; // 통제 연도에 정확히 있으면 true → 배지 숨김
}

// snapshots는 year 오름차순 정렬 가정
export function resolveMorph(year: number, snapshots: ControlSnapshot[]): MorphResolution {
  const first = snapshots[0];
  const last = snapshots[snapshots.length - 1];
  if (year <= first.year) return { from: first, to: first, t: 0, isExact: true };
  if (year >= last.year)  return { from: last,  to: last,  t: 1, isExact: true };

  for (let i = 0; i < snapshots.length - 1; i++) {
    const a = snapshots[i], b = snapshots[i + 1];
    if (year >= a.year && year <= b.year) {
      const t = (year - a.year) / (b.year - a.year);
      const isExact = year === a.year || year === b.year;
      return { from: a, to: b, t, isExact };
    }
  }
  return { from: last, to: last, t: 1, isExact: true };
}
```

### 7.2 국가 매칭 & tween 생성
`src/engine/morph.ts`:
```typescript
import { interpolate } from 'flubber';
import type { ControlSnapshot, StatePolygon } from '../data/types';

type TweenFn = (t: number) => Ring; // t → 현재 프레임 링

interface MorphPlan {
  id: string;
  name: string;
  color: string;
  kind: 'morph' | 'appear' | 'disappear';
  tween?: TweenFn;      // kind==='morph'
  ring?: Ring;          // appear/disappear는 고정 형태 + opacity/scale로 처리
}

// from/to 스냅샷을 비교해 국가별 계획 수립.
// - 양쪽 존재: interpolate로 형태 보간
// - to에만: 'appear' (페이드+스케일 인)
// - from에만: 'disappear' (페이드+스케일 아웃)
export function buildMorphPlan(from: ControlSnapshot, to: ControlSnapshot): MorphPlan[] {
  const fromMap = new Map(from.states.map(s => [s.id, s]));
  const toMap   = new Map(to.states.map(s => [s.id, s]));
  const ids = new Set([...fromMap.keys(), ...toMap.keys()]);
  const plans: MorphPlan[] = [];

  for (const id of ids) {
    const a = fromMap.get(id);
    const b = toMap.get(id);
    if (a && b) {
      plans.push({
        id, name: b.name, color: b.color, kind: 'morph',
        // flubber: 링 배열 또는 SVG path 문자열 허용. 좌표는 지리좌표 그대로 사용.
        tween: interpolate(a.ring, b.ring, { maxSegmentLength: 2 }) as TweenFn,
      });
    } else if (b && !a) {
      plans.push({ id, name: b.name, color: b.color, kind: 'appear', ring: b.ring });
    } else if (a && !b) {
      plans.push({ id, name: a.name, color: a.color, kind: 'disappear', ring: a.ring });
    }
  }
  return plans;
}
```
> **성능 규칙:** `buildMorphPlan`은 from/to가 바뀔 때만 1회 실행(캐싱). 매 프레임에는 이미 만든 `tween(t)`만 호출한다. 국가가 5개 안팎이라 프레임마다 setData 해도 충분히 가볍다.

### 7.3 프레임 조립 (등장/소멸 연출)
`src/hooks/useMorphedGeometry.ts` 개념:
```typescript
// t를 받아 GeoJSON FeatureCollection을 반환.
// - morph: tween(t) 링 그대로, opacity 1
// - appear: ring 고정, opacity = ease(t), 중심 기준 scale 0.9→1.0
// - disappear: ring 고정, opacity = ease(1 - t), scale 1.0→0.9
// scale은 turf.transformScale 또는 중심점 기준 수동 스케일.
```
등장/소멸은 형태 보간이 아니라 **투명도/크기**로 다뤄야 자연스럽다(예: 562 대가야 소멸, 698 발해 등장).

---

## 8. 타임라인 / 슬라이더 UX

### 8.1 슬라이더
- 연속 값(정수 연도). MVP 범위 예: **min 350 ~ max 830**.
- **통제 연도 눈금:** 375/475/555/660/676/820 위치에 tick 마커. 클릭하면 그 "확정" 연도로 스냅 이동.
- 현재 연도를 큼직하게 표시(예: `553년`). BC/AD 표기 규칙 정해두기(MVP는 전부 AD).

### 8.2 재생(타임랩스)
- `PlaybackControls`: ▶ 누르면 `requestAnimationFrame` 루프로 연도를 초당 N년씩 증가.
- 속도 프리셋(1×/2×/4×). 사용자가 슬라이더를 잡으면 자동 일시정지.
- 끝(830)에 도달하면 정지 또는 처음으로.

### 8.3 "추정" 배지
- `resolveMorph().isExact === false`일 때만 `EstimateBadge` 노출:
  - 문구 예: `약 ${year}년 · 경계는 전환 애니메이션(추정)`
- 통제 연도에 정확히 있으면 대신 `${year}년 · 통설 기반 경계` 같은 확정 표시.

---

## 9. 이벤트 핀 & 팝업

### 9.1 활성화 로직
- 현재 연도가 `event.activeRange`(기본 `[year-8, year+8]` 정도) 안이면 핀을 지도에 렌더.
- `year`에 정확히(또는 ±1) 도달하면 **pulse 강조 애니메이션**.
- 겹치는 핀이 많으면 근접 핀은 살짝 오프셋 또는 클러스터링(MVP는 단순 오프셋으로 충분).

### 9.2 아이콘 매핑
| type | 아이콘 컨셉 |
|---|---|
| 전투 | 교차된 칼 ⚔ |
| 함락 / 멸망 | 불꽃 🔥 (멸망은 더 어두운 톤) |
| 건국 | 깃발/새싹 |
| 천도 | 집 + 화살표(이동) |
| 조약 | 두루마리 📜 |

- SVG 인라인 아이콘 권장(색·크기 제어). 색은 사건 국가/성격에 맞춰.

### 9.3 팝업 카드 (`EventPopup`)
- 구성: 제목 · 연도 · 유형 뱃지 · 본문(detail) · (있으면) 출처.
- 지도 위 앵커드 팝업 또는 화면 하단 시트(모바일 친화). **모바일에서는 하단 시트 권장.**
- 닫기: 바깥 탭 / X 버튼 / Esc.

---

## 10. 정보 패널 (`PeriodPanel`)

- 현재 연도가 속한 스냅샷의 `label` + `description`을 표시.
- 통제 연도 사이면 "○○ → ○○ 전환기"처럼 두 시대를 함께 보여줄 수 있음.
- 스크럽에 따라 부드럽게 크로스페이드되는 텍스트 전환.
- 데스크톱: 좌측 사이드바 / 모바일: 접이식 상단 or 하단.

---

## 11. MVP 콘텐츠 데이터셋

> **이 절이 콘텐츠의 핵심.** 아래 통제 연도와 사건 목록을 그대로 데이터 파일로 옮기면 된다.
> 경계 좌표(ring)는 §12 워크플로우로 직접 그린다. 여기서는 **각 국가의 영역 범위를 말로 기술**해 작도 가이드를 제공한다.

### 11.1 통제 연도(Control Snapshots) 6개

**① 375년 — 백제 전성 (근초고왕)**
- 백제: 한강 유역 + 경기·충청·전라 대부분, 북으로 황해도 일부까지 진출.
- 고구려: 만주(요동~국내성 일대) + 한반도 북부.
- 신라: 경상도 동남부의 소국(비교적 작게).
- 가야: 낙동강 하류 연맹(김해 금관가야 중심).
- *label:* "백제의 전성기" / *desc:* 근초고왕이 마한을 통합하고 고구려를 압박, 371년 평양성에서 고국원왕을 전사시킴.

**② 475년 — 고구려 최대 남하 (장수왕)**
- 고구려: 만주 + 한반도 중부까지. 남계는 대략 아산만~죽령 선(한강 이북 장악).
- 백제: 한성 함락으로 웅진(공주) 천도, 충청·전라로 축소.
- 신라: 경상 내륙으로 확장.
- 가야: 낙동강 서안에 잔존.
- *label:* "고구려 남진의 절정" / *desc:* 장수왕이 평양 천도(427) 후 남진, 475년 한성을 함락하고 백제 개로왕을 죽임.

**③ 555년경 — 신라의 급팽창 (진흥왕)**
- 신라: 한강 유역 전체 장악 + 동해안 따라 함경도 남부(황초령·마운령 순수비)까지.
- 고구려: 한강을 잃고 북으로 후퇴.
- 백제: 전라·충청(사비 도읍기). 554년 관산성에서 성왕 전사로 약화.
- 가야: 잔존하나 562년 대가야 멸망 예정.
- *confidence:* 신라 동북 경계는 `uncertain` 처리 권장.
- *label:* "신라의 도약" / *desc:* 진흥왕이 나제동맹을 깨고 한강 하류를 차지, 영토를 사방으로 확장.

**④ 660년 — 백제 멸망**
- 고구려: 북부(만주+한반도 북부).
- 신라: 한강 + 경상 전역, 옛 백제로 진격.
- 백제: 사비성 함락으로 소멸(부흥운동 별도 표기 가능).
- 가야: 이미 없음.
- *label:* "백제의 최후" / *desc:* 나당연합군이 황산벌(계백)을 돌파하고 사비성을 함락, 백제가 멸망.

**⑤ 676년 — 신라의 삼국통일**
- 통일신라: 대동강~원산만 이남 전역.
- 옛 고구려 북부: 당·말갈 세력권(회색).
- *label:* "삼국통일" / *desc:* 매소성·기벌포에서 당군을 몰아내고 신라가 대동강 이남을 통일.

**⑥ 820년경 — 남북국시대 (해동성국)**
- 통일신라: 대동강 이남.
- 발해: 만주·연해주 + 한반도 북부(5경 15부 62주). 북방 경계는 `uncertain`.
- *label:* "남북국의 전성" / *desc:* 발해가 선왕 대에 '해동성국'으로 불릴 만큼 융성, 남의 통일신라와 병립.

### 11.2 사건 핀(events.json)

→ 실제 데이터는 `public/data/events.json` 참고 (13개 사건: 평양성 전투 371, 평양 천도 427, 한성 함락 475, 사비 천도 538, 관산성 전투 554, 대가야 멸망 562, 살수대첩 612, 안시성 전투 645, 황산벌·백제 멸망 660, 평양성 함락·고구려 멸망 668, 기벌포·삼국통일 676, 발해 건국 698, 등주 공격 732)

> 좌표는 사건 지점의 **근사값**이다(작도 편의용). 필요 시 정밀 조정.
> `activeRange` 미기입 항목은 코드에서 기본 윈도(±8년)를 적용.

---

## 12. 데이터 제작 워크플로우 (경계 폴리곤 직접 만들기)

1. **밑그림 준비:** [geojson.io](https://geojson.io) 또는 QGIS에서 한반도 지도를 띄우고, 각 통제 연도의 국가 영역을 대략적인 폴리곤으로 그린다.
2. **단순화:** [mapshaper](https://mapshaper.org)로 꼭짓점을 줄인다(Visvalingam 등). 좌표 소수점은 **3~4자리면 충분**(단순화된 역사 경계이므로 과한 정밀도 불필요). 파일 크기·모핑 성능에 유리.
3. **flubber 요구사항에 맞추기:**
   - 각 국가는 **단일 외곽 링**으로(구멍 없이). 섬·분리 영역이 꼭 필요하면 `combine`/`separate` 사용(§15).
   - 링의 **회전 방향(winding)을 스냅샷 간 일관**되게. 방향이 뒤집히면 모핑이 꼬인다.
   - 자기교차(self-intersecting) 폴리곤 금지 → 단순하게.
4. **id 일관성(가장 중요):** 같은 나라는 모든 스냅샷에서 **동일한 `id`**를 써야 tween이 매칭된다. (예: 375·475·555의 백제는 전부 `id: 'baekje'`)
5. **좌표계:** WGS84 경위도 `[lng, lat]` 그대로. MapLibre가 투영을 담당하므로 화면좌표 변환 불필요.
6. **검증:** `src/data/loaders.ts`에서 로딩 시 (a) 링이 닫혀 있는지 (b) 좌표 범위가 동북아 내인지 (c) 국가 id가 팔레트에 있는지 가볍게 assert.

---

## 13. 정직성 · 학술적 태도 원칙 (프로젝트 정체성)

이 앱은 "역사를 정확히 안다"고 과장하지 않는다. 이는 UX이자 학문적 신뢰의 문제다.

- **통제 연도 = 통설 기반 단순화**, 그 사이 프레임 = **시각적 보간(사실 아님)**. 배지로 항상 구분(§8.3).
- **북방 경계의 불확실성:** 고구려·발해의 북쪽 경계는 학계에서도 이견이 있다. 이런 경계는 `confidence: 'uncertain'`으로 두고 **흐릿한 선(soft edge)**으로 렌더해 "없는 정확도"를 꾸며내지 않는다.
- **출처 표기:** 사건 detail이나 About 페이지에 참고 자료를 밝힌다.
- **면책 문구(About/첫 진입):** "본 지도의 경계는 학습용으로 단순화·시각화한 것이며, 특정 연도 사이의 변형은 실제 역사가 아닌 애니메이션 연출입니다."

---

## 14. 개발 로드맵 (단계별 + 완료 기준)

### Phase 0 — 모핑 POC (리스크 검증) ✅
- 슬라이더로 통제 연도 간 모핑이 드래그로 동작.

### Phase 1 — 슬라이더 + 이벤트 핀 ✅
- `events.json` 로드 → 연도별 핀 활성화 + pulse + 팝업. 정보 패널, ▶ 재생 컨트롤.

### Phase 2 — 국경 데이터 완성 + 등장/소멸 ✅
- 통제 연도 6개 전부 작도 → 등장/소멸(가야 562→소멸 표현, 발해 등장) 페이드·스케일.
- confidence soft edge, "추정" 배지 연동.

### Phase 3 — 실제 지형 타일 ✅ (키 연동 구현, fallback 포함)
- MapTiler 키 연동 시 hillshade, 키 없을 때 Natural Earth 해안선 + 세피아 fallback.

### Phase 4 — 확장 & 다듬기 (진행 중)
- 반응형(모바일 하단 시트), 접근성, About/면책 페이지, 배포(Vercel).
- (선택) 고려/조선/현대 시대 데이터 추가 → §16.

---

## 15. 에지 케이스 & 성능 & 주의사항

### 15.1 성능
- `buildMorphPlan`은 from/to 전환 시에만 실행하고 tween 함수 캐싱. 매 프레임엔 `tween(t)`만.
- 프레임마다 `source.setData` 호출은 폴리곤 소수(≤~6)라 문제없음. 그래도 60fps 안 나오면 슬라이더 값에 rAF 스로틀.

### 15.2 flubber 세부
- `interpolate`는 **단일 링**(또는 SVG path 문자열)만. 구멍/멀티폴리곤은 미지원.
- **기본 반환값은 SVG path 문자열** → GeoJSON에 쓰려면 `{ string: false }` 옵션 필수.
- 분리 영역이 필요하면 `combine(fromRings, toRing)` / `separate(fromRing, toRings)` 사용.
- 형태 차이가 극단적이면 중간에 찌그러질 수 있음 → `maxSegmentLength` 옵션으로 점 밀도를 맞추면 개선.

### 15.3 등장/소멸은 모핑 아님
- 없던 국가를 "점에서 확대"하면 부자연스럽다 → **opacity + 중심 기준 scale**로. flubber에 억지로 태우지 말 것.

### 15.4 타입 보강
- flubber는 `@types`가 부실 → `src/types/flubber.d.ts`에 최소 선언.

### 15.5 모바일
- 슬라이더 터치 타깃 충분히 크게, 핀 팝업은 하단 시트.
- 지형 타일 로딩 비용 → 저해상 fallback 고려.

---

## 16. 확장 백로그 (MVP 이후)

- **시대 확장:** 고려(거란·여진·몽골 관계, 국경 변화), 조선(4군 6진, 8도 행정구역 레이어), 대한제국·일제강점기·분단·현대.
- **행정구역 레이어 토글:** 조선 8도처럼 시대별 내부 경계 on/off.
- **레이어 토글:** 무역로/교류, 주요 도시, 인구 추정 등.
- **비교 모드:** 두 연도를 좌우로 나눠 동시 비교.
- **사건 필터:** 유형별(전투/조약/천도) 필터, 타임라인 상 사건 리스트 뷰.
- **딥링크:** `?year=676` 같은 URL로 특정 순간 공유.
- **다국어:** 한/영 토글.

---

## 17. 참고 자료 후보 (경계·사건 고증용)

- 국사편찬위원회 **한국사데이터베이스** (사건·연표 고증)
- **동북아역사재단** 역사지도 자료 (경계 참고)
- 국립중앙박물관 / 국사편찬위 교과서용 시대별 지도
- **OpenHistoricalMap** (openhistoricalmap.org) — 시대별 피처, 참고용
- GitHub **historical-basemaps** 류 프로젝트 — 세계 단위, 큰 틀 참고
- 해안선 데이터: **Natural Earth** 50m land (public domain)

---

*문서 버전 v1 · MVP: 삼국~남북국시대 · 스택: React + Vite + MapLibre GL + flubber*
