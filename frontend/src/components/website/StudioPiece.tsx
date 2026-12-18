import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import * as T from 'three';
import type { Item } from '@/lib/floorplan/interiors';
import { bedConcept } from '@/lib/floorplan/studio';
import Furnishing from './Furnishing';

const ivory = '#f2e5d2',
  oak = '#c1956e',
  walnut = '#634734',
  light = '#ffe1a0';
function Block({
  x,
  y,
  z,
  w,
  h,
  d,
  color,
  round = 0,
  lit = false,
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  round?: number;
  lit?: boolean;
}) {
  const material = lit ? (
    <meshBasicMaterial color={light} toneMapped={false} />
  ) : (
    <meshStandardMaterial color={color} roughness={0.62} />
  );
  return round ? (
    <RoundedBox args={[w, h, d]} radius={round} smoothness={2} position={[x, y, z]} castShadow>
      {material}
    </RoundedBox>
  ) : (
    <mesh position={[x, y, z]} castShadow={!lit} receiveShadow>
      <boxGeometry args={[w, h, d]} />
      {material}
    </mesh>
  );
}
function Contour({
  points,
  z,
  color,
  ceiling = false,
  depth = 0.009,
}: {
  points: number[][];
  z: number;
  color: string;
  ceiling?: boolean;
  depth?: number;
}) {
  const { shape, line } = useMemo(() => {
    const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, z + depth)));
    const path = new T.Shape();
    curve.getPoints(60).forEach(({ x, y }, n) => (n ? path.lineTo(x, y) : path.moveTo(x, y)));
    if (ceiling) {
      path.lineTo(1, 1);
      path.lineTo(0, 1);
    } else {
      path.lineTo(1, 0);
      path.lineTo(0, 0);
    }
    path.closePath();
    return { shape: path, line: curve };
  }, [points, z, depth, ceiling]);
  return (
    <>
      <mesh visible={points !== arc} position={[0, 0, z]} castShadow receiveShadow>
        <extrudeGeometry args={[shape, { depth, bevelEnabled: false }]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh>
        <tubeGeometry args={[line, 60, 0.0036, 6, false]} />
        <meshBasicMaterial color={light} toneMapped={false} />
      </mesh>
    </>
  );
}
const sage = [
  [0, 0.89],
  [0.13, 0.74],
  [0.28, 0.72],
  [0.39, 0.57],
  [0.53, 0.575],
  [0.76, 0.41],
  [0.94, 0.35],
  [1, 0.37],
];
const arc = [
  [0.4, 0.15],
  [0.4, 0.42],
  [0.44, 0.65],
  [0.56, 0.8],
  [0.67, 0.87],
  [0.8, 0.9],
];
const waves = Array.from({ length: 8 }, (_, k) =>
  Array.from({ length: 14 }, (_, j) => {
    const x = j / 13;
    return [x, 0.035 + k * 0.092 + 0.245 * x + 0.038 * Math.sin(7 * x + k * 0.6) + 0.018 * Math.sin(14 * x)];
  }),
);
function Desk({ latte, color }: { latte: boolean; color: string }) {
  const width = latte ? 0.46 : 0.37;
  return (
    <>
      <Block x={width / 2} y={0.301} z={0.52} w={width} h={0.027} d={0.94} color={color} round={0.009} />
      <Block x={0.016} y={0.148} z={0.5} w={0.028} h={0.296} d={0.89} color={color} />
      <Block x={width * 0.45} y={0.35} z={0.36} w={0.014} h={0.09} d={0.05} color={walnut} />
      <Block
        x={width * 0.45}
        y={0.428}
        z={0.39}
        w={0.194}
        h={0.128}
        d={0.047}
        color="#272327"
        round={0.006}
      />
      <Block x={width * 0.45} y={0.428} z={0.416} w={0.185} h={0.115} d={0.009} color="#263e53" />
      <Block x={width * 0.45} y={0.319} z={0.77} w={0.138} h={0.006} d={0.18} color={ivory} />
      {[0.56, 0.69, 0.82].map((y, k) => (
        <group key={y}>
          <Block x={width / 2} y={y} z={0.25} w={width} h={0.014} d={0.43} color={oak} />
          <Block x={width / 2} y={y - 0.01} z={0.42} w={width * 0.96} h={0.005} d={0.025} color={light} lit />
          {[0, 1, 2].map((n) => (
            <Block
              key={n}
              x={(k === 1 ? 0.62 : 0.18) * width + 0.024 * n}
              y={y + 0.042}
              z={0.26}
              w={0.021}
              h={0.065 + n * 0.008}
              d={0.18}
              color={[walnut, ivory, '#768373'][n]}
            />
          ))}
        </group>
      ))}
    </>
  );
}
export default function StudioPiece({ i, night }: { i: Item; night: boolean }) {
  if (['studio-cream', 'studio-channel', 'studio-glow'].includes(i.asset))
    return <ReferenceFurniture i={i} />;
  const dune = i.asset === 'studio-dune',
    latte = i.asset === 'studio-latte',
    bed = bedConcept(i.asset);
  return (
    <group scale={[i.w, i.h, i.d]}>
      <group position={[-0.5, 0, -0.5]}>
        <Block
          x={0.5}
          y={0.5}
          z={0.009}
          w={1}
          h={1}
          d={0.018}
          color={dune ? ivory : latte ? oak : '#b99f86'}
        />
        {bed ? (
          <>
            {dune ? (
              waves.map((points, k) => (
                <Contour
                  key={k}
                  points={points}
                  z={0.018 + (7 - k) * 0.004}
                  depth={0.004}
                  color={k % 2 ? '#ead6bb' : '#f8ebdb'}
                />
              ))
            ) : (
              <>
                {Array.from({ length: 38 }, (_, k) => (
                  <Block
                    key={k}
                    x={(k + 0.5) / 38}
                    y={0.5}
                    z={0.023}
                    w={0.023}
                    d={0.01}
                    h={1}
                    color="#e4c6a1"
                  />
                ))}
                <Contour points={sage} z={0.03} color={i.color} ceiling />
              </>
            )}
            <group position={[0.5, 0, 0.527]}>
              <Furnishing i={{ ...i, asset: 'bed', w: 0.98, h: 0.4, d: 0.94 }} map={null} night={night} />
            </group>
            {Array.from({ length: dune ? 2 : 8 }, (_, k) => {
              const count = dune ? 2 : 8;
              const h = dune ? 0.46 : 0.51 - 0.02 * Math.abs(k - 3.5);
              return (
                <Block
                  key={k}
                  x={0.02 + (0.96 * (k + 0.5)) / count}
                  y={h / 2}
                  z={0.109}
                  w={0.95 / count}
                  h={h}
                  d={0.077}
                  color={dune ? '#c3a387' : '#e8d8c1'}
                  round={0.016}
                />
              );
            })}
          </>
        ) : latte ? (
          <>
            <Desk latte color={oak} />
            <Block x={0.73} y={0.5} z={0.46} w={0.54} h={1} d={0.9} color={walnut} />
            {[0, 1, 2, 3].map((k) =>
              [0, 1].map((row) => (
                <Block
                  key={k + '-' + row}
                  x={0.46 + (k + 0.5) * 0.135}
                  y={0.25 + 0.5 * row}
                  z={0.94}
                  w={0.13}
                  h={0.488}
                  d={0.07}
                  round={0.03}
                  color={(row + k) % 2 ? ivory : i.color}
                />
              )),
            )}
          </>
        ) : (
          <>
            <Desk latte={false} color={i.color} />
            {Array.from({ length: 42 }, (_, k) => (
              <Block
                key={k}
                x={0.38 + ((k + 0.5) * 0.62) / 42}
                y={0.5}
                z={0.036}
                w={0.013}
                h={1}
                d={0.035}
                color="#e5cbae"
              />
            ))}
            <Contour points={arc} z={0.064} color="#dfc6aa" />
            <Block x={0.605} y={0.57} z={0.13} w={0.36} h={0.24} d={0.08} color="#181618" round={0.006} />
            <Block x={0.605} y={0.57} z={0.174} w={0.342} h={0.223} d={0.009} color="#2b2829" />
            <Block x={0.685} y={0.114} z={0.39} w={0.63} h={0.228} d={0.76} color={ivory} />
            <Block x={0.685} y={0.239} z={0.4} w={0.63} h={0.022} d={0.8} color={i.color} />
            {[0.54, 0.67, 0.8].map((y) => (
              <Block key={y} x={0.9} y={y} z={0.23} w={0.16} h={0.012} d={0.34} color={i.color} />
            ))}
          </>
        )}
      </group>
    </group>
  );
}

function Cushion({
  x,
  y,
  z,
  w,
  h,
  c,
  tilt = 0,
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  c: string;
  tilt?: number;
}) {
  const pattern = useMemo(() => {
    if (c !== 'check') return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f8e6cb';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#261912';
    for (const [u, v] of [
      [0, 0],
      [32, 32],
    ]) {
      ctx.fillRect(u, v, 32, 32);
      ctx.fillRect(u + 28, v + 6, 9, 10);
      ctx.fillRect(u + 4, v + 28, 10, 9);
    }
    const tex = new T.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(10, 10);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }, [c]);
  return (
    <group position={[x, y, z]} rotation={[-0.28, tilt, tilt / 3]}>
      <RoundedBox args={[w, h, 0.17]} radius={0.08} smoothness={3} castShadow>
        <meshStandardMaterial map={pattern} color={pattern ? 'white' : c} roughness={1} />
      </RoundedBox>
    </group>
  );
}
function Drape({ sofa, oak, color }: { sofa: boolean; oak: boolean; color: string }) {
  const geo = useMemo(() => {
    const g = new T.PlaneGeometry(1, 1, 48, 64),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j),
        v = 0.5 - p.getY(j);
      const fold = 0.019 * Math.sin(31 * u + v * 3) + 0.009 * Math.sin(55 * u - v * 6);
      const a = Math.abs(u),
        edge = Math.min(1, Math.max(0, (v - 0.49) * 6));
      const angle = (edge * Math.PI) / 2;
      if (sofa)
        p.setXYZ(
          j,
          -0.32 + u * 0.47,
          0.466 + fold * Math.cos(angle) - 0.08 * (1 - Math.cos(angle)) - Math.max(0, v - 0.657) * 1.05,
          -0.015 + Math.min(v, 0.49) * 0.86 + (0.08 + fold) * Math.sin(angle),
        );
      else
        p.setXYZ(
          j,
          Math.sign(u) *
            (Math.min(a, 0.42) * 2 + 0.046 * Math.sin(Math.min(1, Math.max(0, (a - 0.42) * 24)) * 1.57)),
          0.59 + fold - Math.max(0, a - 0.42) * (oak ? 1.8 : 4.4),
          (oak ? 0.45 : 0.18) + v * (oak ? 0.33 : 0.58),
        );
    }
    g.computeVertexNormals();
    return g;
  }, [sofa, oak]);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial color={color} side={T.DoubleSide} roughness={1} />
    </mesh>
  );
}
function ReferenceFurniture({ i }: { i: Item }) {
  const sofa = i.asset === 'studio-cream',
    oakBed = i.asset === 'studio-glow';
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    round = 0,
    lit = false,
  ) => <Block {...{ x, y, z, w, h, d, color, round, lit }} />;
  const cream = '#efdfcf',
    wood = oakBed ? i.color : '#c59061',
    linen = oakBed ? '#eedbc7' : '#fff9f4';
  if (sofa)
    return (
      <group scale={[i.w / 2.34, i.h / 0.94, i.d]}>
        {block(0, 0.155, 0, 2.32, 0.25, 0.97, i.color, 0.035)}
        {block(0, 0.49, -0.42, 2.29, 0.68, 0.15, i.color, 0.045)}
        {[-1, 1].map((k) => (
          <group key={k}>
            {[-0.39, 0.39].map((z) => (
              <group key={z}>{block(k * 1.07, 0.025, z, 0.09, 0.05, 0.1, '#382a24')}</group>
            ))}
            {block(k * 1.115, 0.34, 0, 0.11, 0.62, 0.99, i.color, 0.035)}
            {block(k * 0.527, 0.36, 0.066, 1.05, 0.18, 0.86, i.color, 0.078)}
            <group position={[k * 0.519, 0.68, -0.285]} rotation={[-0.13, 0, 0]}>
              {block(0, 0, 0, 1.03, 0.49, 0.23, i.color, 0.095)}
            </group>
            <group position={[k * 0.93, 0.61, 0]} rotation={[0, 0, k * -0.28]}>
              {block(0, 0, 0, 0.19, 0.4, 0.51, cream, 0.085)}
            </group>
            <Cushion x={k * 0.45 - 0.195} y={0.62} z={-0.08} w={0.405} h={0.41} c="#b48c61" tilt={-0.18} />
            <Cushion x={k * 0.45 + 0.195} y={0.62} z={-0.05} w={0.395} h={0.41} c="check" tilt={0.22} />
          </group>
        ))}
        <Drape sofa oak={false} color="#c6a177" />
      </group>
    );
  return (
    <group scale={[i.w / (oakBed ? 2.32 : 1.85), i.h / (oakBed ? 2.1 : 1.55), i.d / 2.2]}>
      {oakBed ? (
        <>
          {block(0, 1.05, -1.05, 2.32, 2.1, 0.1, wood)}
          {block(0, 1.48, -0.99, 1.99, 0.98, 0.024, '#a58b74')}
          {[-1, 1].map((k) => (
            <group key={k}>
              {block(k * 0.99, 1.48, -0.97, 0.019, 0.98, 0.02, light, 0, true)}
              {block(0, 1.48 + k * 0.485, -0.97, 1.99, 0.018, 0.02, light, 0, true)}
              {block(k * 0.61, 1.48, -0.968, 0.007, 0.96, 0.008, ivory)}
            </group>
          ))}
          {block(-0.27, 1.31, -0.966, 0.68, 0.008, 0.009, ivory)}
          {block(0.07, 1.53, -0.966, 0.008, 0.45, 0.009, ivory)}
          {block(0.53, 1.75, -0.966, 0.93, 0.008, 0.009, ivory)}
          {block(-0.06, 1.64, -0.966, 0.008, 0.65, 0.009, ivory)}
          {block(0.9, 0.22, -0.755, 0.48, 0.44, 0.48, wood)}
          {[0.12, 0.32].map((y) => (
            <group key={y}>{block(0.9, y, -0.51, 0.43, 0.18, 0.02, '#43362e')}</group>
          ))}
          {block(0.9, 0.49, -0.76, 0.14, 0.1, 0.14, walnut)}
          {block(0.9, 0.68, -0.76, 0.16, 0.29, 0.16, light, 0, true)}
          <pointLight position={[0.9, 0.72, -0.57]} intensity={0.35} distance={1.25} color="#ffbd72" />
        </>
      ) : (
        Array.from({ length: 7 }, (_, k) => {
          const h = 1.55 - Math.abs(k - 3) * 0.055;
          return <group key={k}>{block((k - 3) * 0.264, h / 2, -1.04, 0.263, h, 0.12, cream, 0.023)}</group>;
        })
      )}
      <group position={[oakBed ? -0.255 : 0, 0, 0]}>
        {oakBed ? (
          <>
            {block(0, 0.46, -0.936, 1.8, 0.92, 0.12, wood, 0.015)}
            {block(0, 0.075, 0.1, 1.73, 0.15, 1.93, walnut)}
            {block(0, 0.2, 0.085, 1.81, 0.2, 2.03, wood, 0.009)}
          </>
        ) : (
          Array.from({ length: 8 }, (_, k) => (
            <group key={k}>{block((k - 3.5) * 0.23, 0.158, 0.055, 0.229, 0.316, 2.086, cream, 0.018)}</group>
          ))
        )}
        {block(0, 0.425, 0.09, 1.73, 0.28, 1.96, linen, 0.078)}
        {[-1, 1].map((k) => (
          <group key={k}>
            <Cushion
              x={k * 0.41}
              y={0.688}
              z={-0.732}
              w={0.79}
              h={oakBed ? 0.31 : 0.4}
              c={oakBed ? '#cda98d' : '#fffbf7'}
            />
            <Cushion
              x={k * 0.392}
              y={0.654}
              z={-0.55}
              w={oakBed ? 0.46 : 0.56}
              h={0.266}
              c={oakBed ? '#fff8f0' : i.color}
            />
          </group>
        ))}
        {oakBed && <Cushion x={0} y={0.68} z={-0.65} w={0.32} h={0.32} c="#fffaf5" tilt={0.3} />}
        <Drape sofa={false} oak={oakBed} color={oakBed ? '#938078' : i.color} />
      </group>
    </group>
  );
}
