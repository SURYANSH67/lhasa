import { useId } from 'react';
import type { Item } from '@/lib/floorplan/interiors';

export function ReferencePlan({ i, s }: { i: Item; s: number }) {
  const id = useId().replace(/:/g, '');
  const sofa = i.asset === 'studio-cream',
    oak = i.asset === 'studio-glow';
  const box = (x: number, y: number, w: number, h: number, c: string, r = 2, angle = 0) => (
    <g transform={`rotate(${angle} ${x + w / 2} ${y + h / 2})`}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill={c}
        stroke="#523523"
        strokeOpacity=".4"
        strokeWidth=".45"
      />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id})`} />
    </g>
  );
  return (
    <svg
      pointerEvents="none"
      x={(-i.w * s) / 2}
      y={(-i.d * s) / 2}
      width={i.w * s}
      height={i.d * s}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".55" />
          <stop offset=".25" stopColor="white" stopOpacity="0" />
          <stop offset=".82" stopColor="#422" stopOpacity=".03" />
          <stop offset="1" stopColor="#321" stopOpacity=".35" />
        </linearGradient>
        <pattern id={id + 'c'} width="3" height="6" patternUnits="userSpaceOnUse">
          <rect width="3" height="6" fill="#fae7cb" />
          <path d="M0 0H1.5V3H3V6H1.5V3H0Z" fill="#30221a" />
        </pattern>
      </defs>
      {sofa ? (
        <>
          {box(0, 0, 100, 96, '#dfc7ae')}
          {[5, 50].map((x) => (
            <g key={x}>
              {box(x, 18, 45, 78, '#f5e6d6', 5)}
              {box(x, 2, 45, 22, '#efe0ce', 5)}
              {box(x + 10, 20, 15, 25, '#af8559', 3, -7)}
              {box(x + 26, 20, 14, 26, 'url(#' + id + 'c)', 3, 7)}
            </g>
          ))}
          {box(4, 20, 9, 48, '#fff1df', 4, -4)}
          {box(87, 20, 9, 48, '#fff1df', 4, 4)}
          {box(26, 46, 20, 54, '#c19b72', 4, 3)}
        </>
      ) : (
        <>
          {oak ? (
            <>
              {box(0, 0, 100, 6, '#ba8050', 0)}
              {box(4, 5, 92, 1.5, '#ffe196', 0)}
              {box(79, 7, 21, 21, '#c88e59', 0)}
              {box(85, 10, 9, 9, '#ffe2a0')}
              {box(0, 6, 78, 94, '#bc8353', 0)}
            </>
          ) : (
            Array.from({ length: 7 }, (_, k) => (
              <g key={k}>{box((k * 100) / 7, 0, 100 / 7, 100, '#e4ccb3')}</g>
            ))
          )}
          <g transform={oak ? 'scale(.78 1)' : undefined}>
            {box(3, 9, 94, 87, oak ? '#eed7c1' : '#fff9f3', 5)}
            {[8, 52].map((x) => (
              <g key={x}>
                {box(x, 10, 40, 20, oak ? '#ddbea0' : '#fffdfa', 4)}
                {box(x + 5, 20, 30, 14, oak ? '#fff9f3' : '#94936d', 3)}
              </g>
            ))}
            {box(1, oak ? 68 : 56, 98, oak ? 16 : 29, oak ? '#98847a' : '#85835f', 2)}
          </g>
        </>
      )}
      {Array.from({ length: 4 }, (_, k) => (
        <path
          key={k}
          d={
            sofa
              ? `M${29 + k * 4} 50 q5 12 0 27 t-1 22`
              : `M3 ${(oak ? 69 : 57) + k * (oak ? 4 : 7)} q32 -4 50 0 T${oak ? 77 : 98} ${(oak ? 69 : 57) + k * (oak ? 4 : 7)}`
          }
          fill="none"
          stroke="#fff"
          opacity=".27"
          strokeWidth="1.4"
        />
      ))}
    </svg>
  );
}
