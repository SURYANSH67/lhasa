import { RoundedBox } from '@react-three/drei';
import { type Texture } from 'three';
import type { Item } from '@/lib/floorplan/interiors';

type XYZ = [number, number, number];
const ivory = '#fff7e8',
  linen = '#e6daca',
  brass = '#b38b4e';
function Cushion({
  size,
  pos,
  color,
  r = 0.06,
  tilt = 0,
  map,
}: {
  size: XYZ;
  pos: XYZ;
  color: string;
  r?: number;
  tilt?: number;
  map?: Texture | null;
}) {
  return (
    <RoundedBox
      args={size}
      position={pos}
      rotation={[tilt, 0, 0]}
      radius={r}
      smoothness={3}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color={color} map={map} roughness={0.83} />
    </RoundedBox>
  );
}
function Disk({ pos, r, h, color }: { pos: XYZ; r: number; h: number; color: string }) {
  return (
    <mesh position={pos} castShadow receiveShadow>
      <cylinderGeometry args={[r, r, h, 36]} />
      <meshStandardMaterial color={color} roughness={0.45} />
    </mesh>
  );
}
export default function Furnishing({ i, map, night }: { i: Item; map: Texture | null; night: boolean }) {
  const { w, d, h, color } = i;
  const timber = i.woodColor || '#70472f';
  const artDeco = i.themeStyle === 'Art Deco';
  const midCentury = i.themeStyle === 'Mid-Century Modern';
  const classicPanel = ['Modern Luxury', 'Neo-Classical', 'Traditional Indian'].includes(i.themeStyle || '');
  return (
    <group scale={[w, h, d]}>
      {i.asset === 'wardrobe' && (
        <>
          <Cushion size={[0.98, 0.96, 0.92]} pos={[0, 0.5, -0.035]} color={timber} r={0.005} />
          {[0, 1, 2, 3].map((n) => (
            <group key={n} position={[(n - 1.5) * 0.247, 0, 0]}>
              <Cushion size={[0.244, 0.954, 0.055]} pos={[0, 0.5, 0.45]} color={color} map={map} r={0.003} />
              {(artDeco || classicPanel) && [-1, 1].map((side) => (
                <Cushion key={side} size={[0.009, 0.78, 0.01]} pos={[side * 0.103, 0.5, 0.485]} color={artDeco ? brass : timber} r={0.003} />
              ))}
              <Cushion
                size={[0.008, 0.29, 0.026]}
                pos={[n % 2 ? -0.098 : 0.098, 0.48, 0.489]}
                color={brass}
                r={0.003}
              />
            </group>
          ))}
        </>
      )}
      {i.asset === 'coffee-table' && (
        <>
          <Cushion size={[1, 0.105, 1]} pos={[0, 0.933, 0]} color={color} map={map} r={0.04} />
          <Cushion size={[0.89, 0.07, 0.86]} pos={[0, 0.22, 0]} color={timber} r={0.015} />
          {[-1, 1].flatMap((x) =>
            [-1, 1].map((z) => (
              <Disk key={x + ':' + z} pos={[x * 0.409, 0.445, z * 0.39]} r={0.022} h={0.89} color={brass} />
            )),
          )}
        </>
      )}
      {i.asset === 'cooktop' && (
        <>
          <Cushion size={[0.97, 0.88, 0.92]} pos={[0, 0.47, 0]} color={timber} r={0.01} />
          {[-1, 1].map((k) => (
            <group key={k}>
              <Cushion
                size={[0.47, 0.78, 0.04]}
                pos={[k * 0.242, 0.49, 0.467]}
                color={color}
                r={0.008}
                map={map}
              />
              <Cushion size={[0.14, 0.025, 0.04]} pos={[k * 0.242, 0.8, 0.49]} color={brass} r={0.008} />
            </group>
          ))}
          <Cushion size={[1, 0.065, 1]} pos={[0, 0.94, 0]} color={ivory} r={0.012} />
          <Cushion size={[0.78, 0.02, 0.8]} pos={[0, 0.979, 0]} color="#232421" r={0.009} />
          {[-1, 1].flatMap((x) =>
            [-1, 1].map((z) => (
              <Disk key={x + '-' + z} pos={[x * 0.19, 0.996, z * 0.2]} r={0.112} h={0.011} color="#5c5956" />
            )),
          )}
        </>
      )}
      {i.asset === 'bed' && (
        <>
          <Cushion size={[0.96, 0.26, 0.95]} pos={[0, 0.23, 0]} color={timber} r={0.023} />
          <Cushion size={[1, 0.94, 0.067]} pos={[0, 0.53, -0.466]} color={timber} r={0.015} />
          {artDeco && [-0.36, -0.18, 0, 0.18, 0.36].map((x) => (
            <Cushion key={x} size={[0.018, 0.72, 0.014]} pos={[x, 0.53, -0.382]} color={brass} r={0.006} />
          ))}
          {classicPanel && [-0.31, -0.1, 0.1, 0.31].map((x) => (
            <Cushion key={x} size={[0.014, 0.62, 0.012]} pos={[x, 0.53, -0.382]} color={i.themeStyle === 'Traditional Indian' ? brass : '#d6bd9b'} r={0.004} />
          ))}
          <Cushion size={[0.94, 0.56, 0.06]} pos={[0, 0.69, -0.427]} color="#b8a48b" r={0.025} />
          <Cushion size={[0.95, 0.23, 0.93]} pos={[0, 0.45, 0.02]} color={ivory} />
          <Cushion size={[0.995, 0.14, 0.654]} pos={[0, 0.57, 0.17]} color={linen} />
          <Cushion size={[0.995, 0.082, 0.11]} pos={[0, 0.65, -0.11]} color={ivory} r={0.035} />
          <Cushion size={[1, 0.065, 0.29]} pos={[0, 0.646, 0.32]} color={color} map={map} r={0.026} />
          {[0.22, 0.24, 0.405, 0.425].map((z) => (
            <Cushion key={z} size={[0.974, 0.005, 0.006]} pos={[0, 0.68, z]} color={ivory} r={0.002} />
          ))}
          {[-1, 1].map((k) => (
            <group key={k}>
              <Cushion
                size={[0.435, 0.155, 0.218]}
                pos={[k * 0.229, 0.656, -0.291]}
                color={ivory}
                tilt={0.32}
              />
              <Cushion
                size={[0.288, 0.155, 0.123]}
                pos={[k * 0.18, 0.71, -0.206]}
                color={color}
                tilt={0.48}
                map={map}
              />
            </group>
          ))}
          {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
            <mesh key={`${x}-${z}`} position={[x * 0.39, 0.055, z * 0.39]} castShadow>
              <cylinderGeometry args={midCentury ? [0.025, 0.045, 0.11, 8] : [0.034, 0.034, 0.11, 10]} />
              <meshStandardMaterial color={timber} roughness={0.56} />
            </mesh>
          )))}
        </>
      )}
      {i.asset === 'side-table' && (
        <>
          <Cushion size={[0.93, 0.81, 0.93]} pos={[0, 0.48, 0]} color={color} map={map} r={0.02} />
          <Cushion size={[1, 0.09, 1]} pos={[0, 0.91, 0]} color={timber} r={0.02} />
          {[0.3, 0.68].map((y) => (
            <group key={y}>
              <Cushion size={[0.87, 0.34, 0.025]} pos={[0, y, 0.47]} color={color} map={map} r={0.01} />
              <Cushion size={[0.26, 0.025, 0.04]} pos={[0, y + 0.05, 0.49]} color={brass} r={0.009} />
            </group>
          ))}
          <Disk pos={[0, 1, 0]} r={0.17} h={0.05} color={brass} />
          <Disk pos={[0, 1.23, 0]} r={0.04} h={0.45} color={brass} />
          <mesh position={[0, 1.52, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.32, 0.37, 20]} />
            <meshStandardMaterial color={ivory} emissive="#ffb765" emissiveIntensity={night ? 1.6 : 0.12} />
          </mesh>
        </>
      )}
      {i.asset === 'round-dining' && (
        <>
          <Disk pos={[0, 0.8, 0]} r={0.31} h={0.07} color={color} />
          <Disk pos={[0, 0.395, 0]} r={0.085} h={0.79} color={timber} />
          <Disk pos={[0, 0.05, 0]} r={0.18} h={0.065} color={timber} />
          {Array.from({ length: 6 }, (_, k) => (
            <group key={k} rotation={[0, (k * Math.PI) / 3, 0]}>
              <Cushion size={[0.19, 0.082, 0.19]} pos={[0, 0.46, 0.386]} color={linen} r={0.025} />
              <Cushion size={[0.19, 0.53, 0.031]} pos={[0, 0.73, 0.478]} color={timber} r={0.014} />
              {[-1, 1].map((x) => (
                <group key={x}>
                  {[-1, 1].map((z) => (
                    <Disk
                      key={z}
                      pos={[x * 0.075, 0.21, 0.39 + z * 0.073]}
                      r={0.011}
                      h={0.42}
                      color={timber}
                    />
                  ))}
                </group>
              ))}
              <Disk pos={[0, 0.843, 0.213]} r={0.058} h={0.012} color={ivory} />
            </group>
          ))}
          <Disk pos={[0, 0.91, 0]} r={0.042} h={0.145} color="#728978" />
        </>
      )}
      {i.asset === 'tub' && (
        <>
          <Cushion size={[0.99, 0.92, 0.97]} pos={[0, 0.46, 0]} color={color} r={0.11} />
          <Cushion size={[0.91, 0.07, 0.8]} pos={[0, 0.915, 0]} color="#bdcdcd" r={0.035} />
          {[-1, 1].map((k) => (
            <group key={k}>
              <Cushion size={[0.98, 0.14, 0.09]} pos={[0, 0.93, k * 0.45]} color={ivory} r={0.04} />
              <Cushion size={[0.05, 0.14, 0.88]} pos={[k * 0.47, 0.93, 0]} color={ivory} r={0.02} />
            </group>
          ))}
          <Disk pos={[-0.35, 0.96, 0]} r={0.023} h={0.01} color="#888785" />
        </>
      )}
      {i.asset === 'sofa' && (
        <>
          <Cushion size={[0.97, 0.24, 0.87]} pos={[0, 0.25, 0]} color={timber} r={0.035} />
          <Cushion size={[1, 0.72, 0.23]} pos={[0, 0.61, -0.38]} color={color} map={map} />
          {[-1, 0, 1].map((k) => (
            <group key={k}>
              <Cushion size={[0.259, 0.21, 0.74]} pos={[k * 0.265, 0.445, 0.1]} color={color} map={map} />
              <Cushion
                size={[0.262, 0.49, 0.225]}
                pos={[k * 0.265, 0.75, -0.24]}
                color={color}
                map={map}
                tilt={-0.16}
              />
            </group>
          ))}
          {[-1, 1].map((k) => (
            <group key={k}>
              <Cushion size={[0.108, 0.61, 0.98]} pos={[k * 0.445, 0.45, 0]} color={color} map={map} />
              <Cushion
                size={[0.168, 0.34, 0.17]}
                pos={[k * 0.28, 0.716, -0.025]}
                color={k === 1 ? linen : '#c4865f'}
                tilt={-0.22}
              />
            </group>
          ))}
          {artDeco && <Cushion size={[0.88, 0.025, 0.02]} pos={[0, 0.365, 0.447]} color={brass} r={0.008} />}
          {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
            <mesh key={`${x}-${z}`} position={[x * 0.39, 0.08, z * 0.36]} castShadow>
              <cylinderGeometry args={midCentury ? [0.025, 0.055, 0.16, 8] : [0.035, 0.035, 0.16, 10]} />
              <meshStandardMaterial color={timber} roughness={0.56} />
            </mesh>
          )))}
        </>
      )}
    </group>
  );
}
