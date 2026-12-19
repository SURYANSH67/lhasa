'use client';
import StudioPiece from './StudioPiece';
import { useRef, useMemo, useState, useEffect } from 'react';
import { floorFor, repeatMetres } from '@/lib/floorplan/floors';
import Furnishing from './Furnishing';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as T from 'three';
import type { Geometry, Pt, Wall } from '@/lib/floorplan/types';
import { inside, finish, type Design, type Item } from '@/lib/floorplan/interiors';
import { pointSegDist } from '@/lib/floorplan/vectorize';
import { residential, resolveResidentialTheme } from '@/lib/floorplan/residential';

function usePattern(name: string) {
  const invalidate = useThree((state) => state.invalidate);
  const texture = useMemo(() => {
    const floor = floorFor(name);
    if (floor) {
      const texture = new T.TextureLoader().load(floor.texture, () => invalidate());
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.repeat.set(1 / repeatMetres, 1 / repeatMetres);
      texture.anisotropy = 4;
      texture.colorSpace = T.SRGBColorSpace;
      return texture;
    }
    if (!['Marble', 'Oak', 'Walnut', 'Tiles', 'Striped wallpaper', 'Linen', 'Concrete', 'Panelled', 'Limewash', 'Plaster'].includes(name)) return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = name === 'Walnut' ? '#9c704c' : '#fff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(62,39,24,.19)';
    if (name === 'Marble') {
      const field = ctx.createImageData(256, 256);
      for (let x = 0; x < 256; x++)
        for (let y = 0; y < 256; y++) {
          const u = (x * Math.PI) / 128,
            v = (y * Math.PI) / 128;
          const vein = Math.abs(
            Math.sin(
              u +
                v +
                0.45 * Math.sin(2 * v) +
                0.18 * Math.sin(4 * u + 3 * v) +
                0.05 * Math.cos(15 * u - 6 * v) +
                0.017 * Math.sin(43 * v),
            ),
          );
          const t = 245 - 45 * Math.exp(-vein * 45) - 19 * Math.exp(-vein * 6) + 5 * Math.sin(3 * u + 2 * v);
          field.data.set([t + 3, t + 1, t, 255], (y * 256 + x) * 4);
        }
      ctx.putImageData(field, 0, 0);
    } else if (name === 'Tiles') {
      ctx.fillRect(0, 0, 256, 2);
      ctx.fillRect(0, 0, 2, 256);
    } else if (name === 'Striped wallpaper') {
      for (let i = 0; i < 256; i += 32) ctx.fillRect(i, 0, 9, 256);
    } else if (name === 'Linen') {
      for (let i = 0; i < 256; i += 4) {
        ctx.fillRect(i, 0, 1, 256);
        ctx.fillRect(0, i, 256, 1);
      }
    } else if (name === 'Panelled') {
      for (let i = 0; i < 256; i += 48) {
        ctx.fillStyle = 'rgba(91,62,42,.09)';
        ctx.fillRect(i, 0, 2, 256);
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        ctx.fillRect(i + 3, 0, 1, 256);
      }
    } else if (name === 'Concrete' || name === 'Plaster' || name === 'Limewash') {
      let seed = name === 'Concrete' ? 29 : name === 'Limewash' ? 53 : 37;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const count = name === 'Concrete' ? 950 : name === 'Limewash' ? 420 : 240;
      for (let n = 0; n < count; n++) {
        const alpha = name === 'Concrete' ? 0.025 + random() * 0.08 : 0.018 + random() * 0.045;
        ctx.fillStyle = `rgba(75,65,55,${alpha})`;
        const x = random() * 256,
          y = random() * 256;
        ctx.fillRect(x, y, name === 'Limewash' ? 1.2 + random() * 4 : 1 + random() * 2, name === 'Limewash' ? 8 + random() * 20 : 1 + random() * 2);
      }
    } else {
      let seed = 17;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = 'rgba(77,47,17,' + random() * 0.12 + ')';
        ctx.fillRect(0, y, 256, 32);
        ctx.fillStyle = 'rgba(65,39,16,.25)';
        ctx.fillRect(0, y, 256, 0.7);
        ctx.fillRect(random() * 256, y, 0.65, 32);
        for (let k = 0; k < 60; k++) {
          const row = y + random() * 32;
          ctx.lineWidth = random() * 0.75;
          ctx.strokeStyle = 'rgba(91,49,16,.19)';
          ctx.beginPath();
          ctx.moveTo(0, row);
          ctx.bezierCurveTo(70, row + random() * 4, 170, row - 3, 256, row);
          ctx.stroke();
        }
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    if (name === 'Oak' || name === 'Walnut') map.repeat.set(0.45, 0.65);
    map.anisotropy = 4;
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }, [name, invalidate]);
  useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}
function Contact({ w, d }: { w: number; d: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.filter = 'blur(10px)';
    ctx.fillStyle = '#291809';
    ctx.fillRect(18, 18, 92, 92);
    return new T.CanvasTexture(canvas);
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w * 1.38, d * 1.38]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} opacity={0.33} />
    </mesh>
  );
}
function Piece({ i, s, night }: { i: Item; s: number; night: boolean }) {
  const { scene } = useGLTF('/models/lhasa-vastu-furniture.glb');
  const map = usePattern(i.material);
  const props = {
    color: i.color,
    map,
    roughness: ['Marble', 'Gloss'].includes(i.material) ? 0.14 : 0.67,
    metalness: i.material === 'Brass' ? 0.65 : 0,
  };
  const model = useMemo(() => {
    const source = scene.getObjectByName('designer-' + (i.asset === 'sectional' ? 'sofa' : i.asset));
    if (!source) return null;
    const obj = source.clone(true);
    obj.position.set(0, 0, 0);
    const bounds = new T.Box3().setFromObject(obj);
    const size = bounds.getSize(new T.Vector3()),
      middle = bounds.getCenter(new T.Vector3());
    obj.position.set(-middle.x, -bounds.min.y, -middle.z);
    obj.traverse((child) => {
      if (child instanceof T.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const mat = child.material.clone();
        if (!/black|metal|gold|green/i.test(mat.name)) {
          mat.color.set(i.color);
          mat.map = map;
          mat.roughness = props.roughness;
          mat.metalness = props.metalness;
        }
        child.material = mat;
      }
    });
    return { obj, size };
  }, [scene, i.asset, i.color, i.material, map]);
  useEffect(
    () => () =>
      model?.obj.traverse((child) => {
        if (child instanceof T.Mesh) child.material.dispose();
      }),
    [model],
  );
  const y =
    (
      {
        'Upper cabinet': 1.5,
        Mirror: 1,
        Backsplash: 0.91,
        Countertop: 0.85,
        Washbasin: 0.8,
        'Towel rail': 1.2,
      } as Record<string, number>
    )[i.name] || 0.01;
  const chaise = i.asset === 'sectional';
  return (
    <group position={[i.x / s, y, i.y / s]} rotation={[0, (-i.angle * Math.PI) / 180, 0]}>
      {y < 0.1 && (
        <group position={[0, -y, 0]}>
          <Contact w={i.w} d={i.d} />
        </group>
      )}
      {i.asset.startsWith('studio-') ? (
        <StudioPiece i={i} night={night} />
      ) : [
          'wardrobe',
          'coffee-table',
          'bed',
          'side-table',
          'tub',
          'sofa',
          'round-dining',
          'cooktop',
        ].includes(i.asset) ? (
        <Furnishing i={i} map={map} night={night} />
      ) : i.asset === 'toilet' ? (
        <group scale={[i.w, i.h, i.d]}>
          <mesh position={[0, 0.5, -0.39]} castShadow>
            <boxGeometry args={[0.96, 1, 0.22]} />
            <meshStandardMaterial color={i.color} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.22, 0.07]} scale={[0.55, 0.45, 0.63]} castShadow>
            <cylinderGeometry args={[0.69, 0.46, 1, 28]} />
            <meshStandardMaterial color={i.color} />
          </mesh>
          <mesh position={[0, 0.43, 0.08]} scale={[0.48, 0.15, 0.41]} castShadow>
            <sphereGeometry args={[1, 32, 16]} />
            <meshStandardMaterial color={i.color} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.56, 0.08]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.39, 0.33, 0.35]}>
            <torusGeometry args={[1, 0.19, 12, 36]} />
            <meshStandardMaterial color="#fffdf7" />
          </mesh>
        </group>
      ) : model ? (
        <group
          position={[0, 0, chaise ? -i.d * 0.21 : 0]}
          scale={[i.w / model.size.x, i.h / model.size.y, (i.d * (chaise ? 0.58 : 1)) / model.size.z]}
        >
          <primitive object={model.obj} />
        </group>
      ) : i.asset === 'curtain' ? (
        Array.from({ length: 20 }, (_, k) => (
          <mesh key={k} position={[((k - 9.5) * i.w) / 20, i.h / 2, 0]} scale={[i.w / 33, i.h, i.d / 2]}>
            <cylinderGeometry args={[1, 1, 1, 12]} />
            <meshStandardMaterial {...props} />
          </mesh>
        ))
      ) : (
        <mesh position={[0, i.h / 2, 0]} scale={[i.w, i.h, i.d]} castShadow>
          {i.asset === 'basin' ? (
            <sphereGeometry args={[0.5, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          ) : (
            <boxGeometry />
          )}
          <meshStandardMaterial {...props} side={T.DoubleSide} />
        </mesh>
      )}
      {chaise && (
        <mesh position={[i.w * 0.31, i.h * 0.25, i.d * 0.29]}>
          <boxGeometry args={[i.w * 0.38, i.h * 0.5, i.d * 0.42]} />
          <meshStandardMaterial {...props} />
        </mesh>
      )}
    </group>
  );
}
function Partition({ wall: w, g, d, height: h }: { wall: Wall; g: Geometry; d: Design; height: number }) {
  const s = d.scale,
    [x, y] = w.p1,
    dx = w.p2[0] - x,
    dy = w.p2[1] - y,
    L = Math.hypot(dx, dy);
  const adjacent = g.rooms.filter((r) =>
    r.polygon.some((p) => pointSegDist(p, w.p1, w.p2) < w.thickness + 2),
  );
  const f = finish(adjacent.find((r) => d.finishes[r.id]) || adjacent[0] || g.rooms[0], d);
  const map = usePattern(f.pattern);
  if (!L) return null;
  const sill = Math.min(0.85, h * 0.35);
  const gaps = g.openings
    .filter((o) => o.wall_id === w.id)
    .map((o) => ({ ...o, t: ((o.center[0] - x) * dx + (o.center[1] - y) * dy) / L }))
    .sort((a, b) => a.t - b.t);
  let last = 0;
  const parts: JSX.Element[] = [];
  function block(a: number, b: number, low: number, high: number, glass = false) {
    if (b <= a || high <= low) return;
    const partIndex = parts.length;
    parts.push(
      <mesh
        key={`wall-${partIndex}`}
        castShadow={!glass}
        receiveShadow
        position={[(a + b) / 2 / s, (low + high) / 2, 0]}
      >
        <boxGeometry args={[(b - a) / s, high - low, (w.thickness / s) * (glass ? 0.25 : 1)]} />
        <meshStandardMaterial
          color={glass ? '#80c0d0' : f.wall}
          map={glass ? null : map}
          transparent={glass}
          roughness={glass ? 0.12 : 0.71}
          depthWrite={!glass}
          opacity={glass ? 0.29 : 1}
        />
      </mesh>,
    );
    // Panelled themes get actual shallow moulding geometry, split with the wall
    // sections so doors and windows remain open and in their original positions.
    const segmentWidth = (b - a) / s;
    if (!glass && f.pattern === 'Panelled' && low < 0.01 && high >= 1.3 && segmentWidth > 0.55) {
      const count = Math.max(1, Math.floor(segmentWidth / 1.05));
      const cell = segmentWidth / count;
      const panelTop = Math.min(1.34, high - 0.12);
      const panelBottom = 0.22;
      const bar = 0.035;
      if (panelTop - panelBottom > 0.5) {
        for (let n = 0; n < count; n++) {
          const width = cell - 0.14;
          if (width < 0.2) continue;
          const center = (a + b) / (2 * s) + (n - (count - 1) / 2) * cell;
          const z = w.thickness / s / 2 + 0.012;
          const height = panelTop - panelBottom;
          const frame = (x: number, y: number, ww: number, hh: number) => (
            <mesh key={`${n}-${x}-${y}`} position={[x, y, 0]} castShadow>
              <boxGeometry args={[ww, hh, 0.018]} />
              <meshStandardMaterial color={f.wallTrim || '#a7835e'} roughness={0.58} />
            </mesh>
          );
          parts.push(
            <group key={`moulding-${partIndex}-${n}`} position={[center, 0, z]}>
              {frame(-width / 2 + bar / 2, (panelTop + panelBottom) / 2, bar, height)}
              {frame(width / 2 - bar / 2, (panelTop + panelBottom) / 2, bar, height)}
              {frame(0, panelTop - bar / 2, width, bar)}
              {frame(0, panelBottom + bar / 2, width, bar)}
            </group>,
          );
        }
      }
    }
  }
  for (const o of gaps) {
    const a = Math.max(last, o.t - o.width / 2),
      b = Math.min(L, o.t + o.width / 2);
    if (b <= a) continue;
    block(last, a, 0, h);
    if (o.kind === 'window') {
      block(a, b, 0, sill);
      block(a, b, sill, Math.min(h, 2.1), true);
    }
    const width = (b - a) / s,
      top = Math.min(2.12, h),
      base = o.kind === 'window' ? sill : 0;
    const depth = w.thickness / s + 0.025;
    if (width > 0.29) {
      const frame = (x: number, y: number, ww: number, hh: number, dd: number) => (
        <mesh key={x + '-' + y} position={[x, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[ww, hh, dd]} />
          <meshStandardMaterial color="#74422d" roughness={0.5} />
        </mesh>
      );
      parts.push(
        <group key={parts.length} position={[(a + b) / 2 / s, 0, 0]}>
          {frame(-width / 2, (top + base) / 2, 0.058, top - base, depth)}
          {frame(width / 2, (top + base) / 2, 0.058, top - base, depth)}
          {frame(0, top - 0.04, width, 0.08, depth)}
          {o.kind === 'window' ? (
            <>
              {frame(0, base, width, 0.065, depth + 0.05)}
              {frame(0, (top + base) / 2, 0.042, top - base, 0.09)}
              {frame(0, base + (top - base) * 0.68, width, 0.036, 0.09)}
            </>
          ) : (
            <mesh position={[0, 0.008, 0]} receiveShadow>
              <boxGeometry args={[width, 0.02, depth]} />
              <meshStandardMaterial color="#b69a78" />
            </mesh>
          )}
        </group>,
      );
    }
    block(a, b, 2.1, h);
    last = b;
  }
  block(last, L, 0, h);
  return (
    <group position={[x / s, 0, y / s]} rotation={[0, -Math.atan2(dy, dx), 0]}>
      <group position={[L / (2 * s), 0, 0]}>
        <Contact w={(L / s) * 0.8} d={w.thickness / s + 0.23} />
      </group>
      {parts}
    </group>
  );
}
function Floor({
  r,
  d,
  roof,
  night,
}: {
  night: boolean;
  r: Geometry['rooms'][number];
  d: Design;
  roof: boolean;
}) {
  const f = finish(r, d),
    map = usePattern(f.surface),
    theme = resolveResidentialTheme(f.theme),
    palette = residential[theme],
    decorativeFixture = ['Modern Luxury', 'Neo-Classical', 'Art Deco', 'Traditional Indian'].includes(theme);
  const shape = useMemo(() => {
    const points = (p: Pt[]) => p.map(([x, y]) => new T.Vector2(x / d.scale, -y / d.scale));
    const sh = new T.Shape(points(r.polygon));
    sh.holes = r.holes.map((p) => new T.Path(points(p)));
    return sh;
  }, [r, d.scale]);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial
          map={map}
          bumpMap={map}
          bumpScale={0.008}
          roughness={
            floorFor(f.surface)?.rough ??
            (f.surface === 'Marble' ? 0.23 : f.surface === 'Tiles' ? 0.37 : 0.68)
          }
          color={f.floor}
        />
      </mesh>
      {roof && (
        <mesh position={[0, 2.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <shapeGeometry args={[shape]} />
          <meshStandardMaterial side={T.DoubleSide} color={f.ceiling} />
        </mesh>
      )}
      <group position={[r.centroid[0] / d.scale, 0, r.centroid[1] / d.scale]}>
        <mesh position={[0, 2.74, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.035, 24]} />
          <meshStandardMaterial color={decorativeFixture ? '#c49b61' : palette.woodColor} metalness={decorativeFixture ? 0.52 : 0.12} roughness={0.42} />
        </mesh>
        <mesh position={[0, 2.56, 0]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.33, 10]} />
          <meshStandardMaterial color={decorativeFixture ? '#c49b61' : palette.woodColor} metalness={decorativeFixture ? 0.52 : 0.12} roughness={0.42} />
        </mesh>
        <mesh position={[0, 2.36, 0]} castShadow>
          <cylinderGeometry args={decorativeFixture ? [0.24, 0.34, 0.17, 32] : [0.16, 0.25, 0.2, 24]} />
          <meshStandardMaterial color={decorativeFixture ? '#f0dfc7' : '#fff2dc'} emissive="#ffbd6d" emissiveIntensity={night ? 0.7 : 0.12} roughness={0.38} />
        </mesh>
        <mesh position={[0, 2.245, 0]}>
          <sphereGeometry args={[0.065, 16, 12]} />
          <meshStandardMaterial color="#fff4cf" emissive="#ffc978" emissiveIntensity={night ? 1.4 : 0.3} />
        </mesh>
      </group>
      <pointLight
        position={[r.centroid[0] / d.scale, 2.45, r.centroid[1] / d.scale]}
        intensity={f.light * (night ? 8 : 1.8)}
        color={night ? '#ffc68a' : f.ceiling}
        distance={6}
      />
    </>
  );
}
function Walk({
  g,
  scale,
  room,
  cx,
  cz,
  step,
  items,
}: {
  items: Item[];
  g: Geometry;
  scale: number;
  room: number;
  cx: number;
  cz: number;
  step: React.MutableRefObject<(direction: number) => void>;
}) {
  const { camera, gl, invalidate } = useThree();
  useEffect(() => {
    const r = g.rooms.find((v) => v.id === room) || g.rooms[0];
    const furniture = items.filter((i) => i.room === room && i.asset !== 'rug');
    const valid = (p: Pt) =>
      inside(p, r.polygon) &&
      !r.holes.some((h) => inside(p, h)) &&
      !g.walls.some((w) => pointSegDist(p, w.p1, w.p2) < w.thickness / 2 + scale * 0.1) &&
      !furniture.some((i) => {
        const a = (i.angle * Math.PI) / 180,
          x = (p[0] - i.x) / scale,
          z = (p[1] - i.y) / scale;
        return (
          Math.abs(x * Math.cos(a) + z * Math.sin(a)) < i.w / 2 + 0.11 &&
          Math.abs(z * Math.cos(a) - x * Math.sin(a)) < i.d / 2 + 0.11
        );
      });
    let start = r.centroid;
    if (!valid(start)) {
      const xs = r.polygon.map((p) => p[0]),
        ys = r.polygon.map((p) => p[1]);
      let best = Infinity;
      for (let i = 1; i < 20; i++)
        for (let j = 1; j < 20; j++) {
          const p: Pt = [xs, ys].map(
            (a, k) => Math.min(...a) + ((Math.max(...a) - Math.min(...a)) * (k ? j : i)) / 20,
          ) as Pt;
          const score = Math.hypot(p[0] - r.centroid[0], p[1] - r.centroid[1]);
          if (score < best && valid(p)) {
            start = p;
            best = score;
          }
        }
    }
    camera.position.set(start[0] / scale - cx, 1.55, start[1] / scale - cz);
    const target =
      furniture.find((i) => ['bed', 'sofa', 'round-dining', 'cooktop'].includes(i.asset)) || furniture[0];
    const yaw = target ? Math.atan2(start[0] - target.x, start[1] - target.y) : 0;
    camera.rotation.set(-0.24, yaw, 0, 'YXZ');
    invalidate();
    const el = gl.domElement;
    let drag = false;
    function down(e: PointerEvent) {
      drag = true;
      el.setPointerCapture(e.pointerId);
      el.focus();
    }
    function up() {
      drag = false;
    }
    function look(e: PointerEvent) {
      if (!drag) return;
      camera.rotation.y -= e.movementX * 0.006;
      camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - e.movementY * 0.006, -1.35, 1.35);
      invalidate();
    }
    step.current = (dir) => {
      const angle = camera.rotation.y;
      for (let i = 0; i < 10; i++) {
        const x = camera.position.x - dir * 0.025 * Math.sin(angle),
          z = camera.position.z - dir * 0.025 * Math.cos(angle);
        if (!valid([(x + cx) * scale, (z + cz) * scale])) break;
        camera.position.set(x, 1.55, z);
      }
      invalidate();
    };
    function key(e: KeyboardEvent) {
      if (['w', 's', 'ArrowUp', 'ArrowDown'].includes(e.key))
        step.current(['w', 'ArrowUp'].includes(e.key) ? 1 : -1);
      else if (['a', 'd', 'ArrowLeft', 'ArrowRight'].includes(e.key))
        camera.rotation.y += ['a', 'ArrowLeft'].includes(e.key) ? 0.1 : -0.1;
      else return;
      e.preventDefault();
      invalidate();
    }
    el.tabIndex = 0;
    el.focus({ preventScroll: true });
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', look);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', look);
      el.removeEventListener('lostpointercapture', up);
      el.removeEventListener('keydown', key);
      step.current = () => {};
    };
  }, [room, g, scale, cx, cz, camera, gl, invalidate, step, items]);
  return null;
}
// Project parallel room edges onto each wall so adjacent rooms do not leave long wall tails.
function roomWalls(walls: Wall[], polygon: Pt[]): Wall[] {
  return walls.flatMap((w) => {
    const [x, y] = w.p1,
      dx = w.p2[0] - x,
      dy = w.p2[1] - y,
      length = Math.hypot(dx, dy);
    if (!length) return [];
    const axis = ([a, b]: Pt) => ((a - x) * dx + (b - y) * dy) / length;
    const gap = ([a, b]: Pt) => Math.abs((a - x) * dy - (b - y) * dx) / length;
    const intervals: Pt[] = [];
    polygon.forEach((p, index) => {
      const q = polygon[(index + 1) % polygon.length];
      if (Math.max(gap(p), gap(q)) > w.thickness + 3) return;
      const a = axis(p),
        b = axis(q);
      if (Math.abs(a - b) < 0.8 * Math.hypot(q[0] - p[0], q[1] - p[1])) return;
      const start = Math.max(0, Math.min(a, b) - w.thickness * 0.6),
        end = Math.min(length, Math.max(a, b) + w.thickness * 0.6);
      if (end > start) intervals.push([start, end]);
    });
    const merged: Pt[] = [];
    for (const pair of intervals.sort((a, b) => a[0] - b[0])) {
      const last = merged[merged.length - 1];
      if (last && pair[0] <= last[1] + w.thickness) last[1] = Math.max(last[1], pair[1]);
      else merged.push(pair);
    }
    const point = (t: number): Pt => [x + (t * dx) / length, y + (t * dy) / length];
    return merged.map(([a, b]) => ({ ...w, p1: point(a), p2: point(b) }));
  });
}
function Frame({ span }: { span: number }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    const distance =
      ((span * 0.74 + 1.25) / Math.tan((Math.PI * 48) / 360)) * Math.max(1, size.height / size.width);
    camera.position.set(-0.4, 1.47, 0.86).normalize().multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [camera, size.width, size.height, span, invalidate]);
  return null;
}
export default function LockedScene({
  g,
  d,
  roomId,
  onRoom,
  selected,
  onSelect,
}: {
  g: Geometry;
  d: Design;
  roomId?: number;
  onRoom?: (id: number) => void;
  selected?: string;
  onSelect?: (i: Item) => void;
}) {
  const [compact, setCompact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches,
  );
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 1023px)');
    const update = () => setCompact(screen.matches);
    update();
    screen.addEventListener('change', update);
    return () => screen.removeEventListener('change', update);
  }, []);
  const [walk, setWalk] = useState(false);
  const step = useRef<(direction: number) => void>(() => {});
  const [night, setNight] = useState(false);
  const [solo, isolate] = useState(false);
  const [reset, resetView] = useState(0);
  const [height, raise] = useState(1.15),
    [roof, cover] = useState(false);
  const active = g.rooms.find((r) => r.id === roomId) ?? g.rooms[0];
  const rooms = solo && !walk ? [active] : g.rooms;
  const walls = useMemo(
    () => (solo && !walk ? roomWalls(g.walls, active.polygon) : g.walls),
    [solo, walk, g.walls, active],
  );
  const pts = rooms.flatMap((r) => r.polygon);
  const bounds = [0, 1].map((k) => {
    const a = pts.map((p) => p[k] / d.scale);
    return [Math.min(...a), Math.max(...a)];
  });
  const size = Math.max(1, ...bounds.map(([a, b]) => b - a));
  const [cx, cz] = bounds.map(([a, b]) => (a + b) / 2);
  return (
    <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl">
      <div className="absolute left-2 right-2 top-2 z-10 flex w-fit max-w-[calc(100%-1rem)] flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-white/95 px-3 py-2 shadow-sm max-lg:flex-nowrap max-lg:overflow-x-auto max-lg:whitespace-nowrap max-lg:py-0 max-lg:[&>*]:shrink-0 max-lg:[&>*]:min-h-11 max-lg:[&>label]:flex max-lg:[&>label]:items-center max-lg:[&>label]:gap-1">
        <button
          type="button"
          className="font-semibold text-coffee-brown"
          aria-pressed={night}
          onClick={() => setNight(!night)}
        >
          {night ? 'Switch to day' : 'Switch to night'}
        </button>
        {(solo || walk) && onRoom && (
          <select
            className="max-w-36 rounded-lg border bg-white px-1 py-1"
            aria-label="3D room"
            value={active.id}
            onChange={(e) => onRoom(Number(e.target.value))}
          >
            {g.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id + 1} · {finish(r, d).name}
              </option>
            ))}
          </select>
        )}
        {!walk && (
          <>
            <button type="button" aria-pressed={solo} onClick={() => isolate(!solo)}>
              {solo ? 'Whole home' : 'Room view'}
            </button>
            <label className="flex items-center gap-1">
              Walls{' '}
              <input
                aria-label="Wall height"
                className="w-20 accent-coffee-brown"
                type="range"
                min=".5"
                max="2.8"
                step=".05"
                value={height}
                onChange={(e) => {
                  raise(+e.target.value);
                  cover(false);
                }}
              />
              {height.toFixed(2)} m
            </label>
            <button type="button" onClick={() => resetView((v) => v + 1)}>
              Reset view
            </button>
          </>
        )}
        <label>
          <input
            type="checkbox"
            checked={roof}
            onChange={() => {
              cover(!roof);
              if (!roof) raise(2.8);
            }}
          />{' '}
          Ceiling
        </label>
        <button type="button" className="font-semibold text-[#71472f]" onClick={() => setWalk(!walk)}>
          {walk ? 'Overview' : 'Walk inside'}
        </button>
      </div>
      {walk && (
        <div className="absolute bottom-9 left-3 z-10 max-lg:right-3 max-lg:[&>button]:min-h-11 rounded bg-white/95 p-2 text-xs">
          Drag to look · Select a room to switch
          <button className="p-2" type="button" onClick={() => step.current(-1)}>
            Back
          </button>
          <button className="p-2" type="button" onClick={() => step.current(1)}>
            Forward
          </button>
        </div>
      )}
      <Canvas
        key={walk ? 'walk' : (solo ? active.id : 'all') + '-' + reset}
        style={{ touchAction: 'none', position: 'absolute', inset: 0 }}
        frameloop="demand"
        shadows
        dpr={compact ? 1 : [1, 1.5]}
        camera={{
          position: [-size * 0.46, size * 1.32, size * 0.88],
          near: 0.025,
          fov: walk ? 72 : 48,
          far: size * 10 + 100,
        }}
        fallback={<p>WebGL unavailable. Return to the 2D plan.</p>}
      >
        <color attach="background" args={[night ? '#182237' : '#d4d9df']} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} receiveShadow>
          <planeGeometry args={[size * 16, size * 16]} />
          <meshStandardMaterial color={night ? '#394154' : '#aba7a4'} roughness={0.95} />
        </mesh>
        <hemisphereLight
          intensity={night ? 0.36 : 1.45}
          color={night ? '#acc5ff' : '#fff9ee'}
          groundColor={night ? '#80618a' : '#c3a68b'}
        />
        <directionalLight
          castShadow
          position={[-size * 0.45, size, -size * 0.35]}
          intensity={night ? 0.33 : 2.5}
          color={night ? '#9bbaff' : '#fff1d5'}
          shadow-normalBias={0.018}
          shadow-radius={3}
          shadow-camera-far={size * 4}
          shadow-mapSize={compact ? [1024, 1024] : [2048, 2048]}
          shadow-camera-left={-size}
          shadow-camera-right={size}
          shadow-camera-top={size}
          shadow-camera-bottom={-size}
          shadow-bias={-0.0001}
        />
        <group position={[-cx, 0, -cz]}>
          {rooms.map((r) => (
            <Floor night={night} key={r.id} r={r} d={d} roof={roof} />
          ))}
          {walls.map((w) => (
            <Partition key={w.id + ':' + w.p1.join(',')} wall={w} g={g} d={d} height={walk ? 2.8 : height} />
          ))}
          {d.items
            .filter((i) => walk || !solo || i.room === active.id)
            .map((i) => (
              <group
                key={i.id}
                onClick={(e) => {
                  if (!walk && e.delta < 5) {
                    e.stopPropagation();
                    onSelect?.(i);
                  }
                }}
              >
                <Piece night={night} i={i} s={d.scale} />
                {selected === i.id && (
                  <mesh position={[i.x / d.scale, 0.018, i.y / d.scale]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[Math.max(i.w, i.d) * 0.62, Math.max(i.w, i.d) * 0.62 + 0.035, 64]} />
                    <meshBasicMaterial color="#167668" />
                  </mesh>
                )}
              </group>
            ))}
        </group>
        {walk ? (
          <Walk
            items={d.items}
            g={g}
            scale={d.scale}
            room={roomId ?? g.rooms[0].id}
            cx={cx}
            cz={cz}
            step={step}
          />
        ) : (
          <>
            {' '}
            <Frame span={size} />{' '}
            <OrbitControls
              makeDefault
              maxPolarAngle={Math.PI * 0.49}
              minDistance={0.35}
              maxDistance={Math.max(size * 10, 25)}
            />
          </>
        )}
      </Canvas>
    </div>
  );
}
