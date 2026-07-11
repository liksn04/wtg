# 한국사 영토 타임라인 지도 🗺️

연도 슬라이더를 드래그하면 삼국시대~남북국시대(350~830년)의 영토 변화가 부드럽게 모핑되고,
주요 전투·천도·건국·멸망 사건 핀을 클릭하면 스토리 팝업이 뜨는 역사 학습용 웹 앱.

상세 설계는 [SPEC.md](./SPEC.md) 참고.

## 실행

```bash
npm install
npm run dev        # http://localhost:5173
```

프로덕션 빌드:

```bash
npm run build
npm run preview
```

## 지형 음영 (선택)

[MapTiler](https://cloud.maptiler.com)에서 무료 API 키를 받아 `.env.local`에 넣으면
hillshade 지형 음영이 켜진다. 키가 없어도 Natural Earth 해안선 + 세피아 배경으로 동작한다.

```
# .env.local (git 커밋 금지)
VITE_MAPTILER_KEY=발급받은키
```

## 주요 기능

- **연도 슬라이더 + ▶ 재생** (1×/2×/4×): 국경 폴리곤이 flubber로 부드럽게 형태 보간
- **통제 연도 눈금** (375·475·555·660·676·820): 클릭하면 통설 기반 확정 경계로 스냅
- **국가 등장/소멸**: 모핑이 아닌 페이드+스케일 연출 (가야 소멸, 발해 건국 등)
- **사건 핀 13개**: 활성 연도 범위에서만 표시, 사건 연도 도달 시 pulse, 클릭 시 팝업 카드
- **정직성 원칙**: 통제 연도 사이 프레임에는 "전환 애니메이션(추정)" 배지, 학계 이견이
  있는 북방 경계는 흐릿한 soft edge로 렌더

## 데이터

- `public/data/snapshots/*.json` — 통제 연도별 국가 경계 (학습용 단순화 폴리곤, 통설 기반 추정)
- `public/data/events.json` — 사건 핀 데이터
- `public/data/basemap/land.json` — Natural Earth 50m 해안선 (재생성: `npm run prepare-basemap`)

> ⚠️ 본 지도의 경계는 학습용으로 단순화·시각화한 것이며, 통제 연도 사이의 변형은
> 실제 역사가 아닌 애니메이션 연출입니다.

## 스택

React 18 · TypeScript · Vite · MapLibre GL JS · flubber · zustand
