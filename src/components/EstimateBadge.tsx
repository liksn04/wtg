interface Props {
  year: number;
  isExact: boolean;
}

/**
 * 정직성 원칙: 통제 연도의 경계만 '통설 기반'이고,
 * 그 사이 프레임은 시각적 전환(연출)임을 항상 표시한다.
 */
export function EstimateBadge({ year, isExact }: Props) {
  const y = Math.round(year);
  return (
    <div className={`estimate-badge ${isExact ? 'exact' : 'estimated'}`}>
      {isExact ? `${y}년 · 통설 기반 경계` : `약 ${y}년 · 경계는 전환 애니메이션(추정)`}
    </div>
  );
}
