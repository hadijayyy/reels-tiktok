import React from "react";
import * as THREE from "three";
import {TransitionKind, useSceneFrame} from "../camera/Transitions";
import {lerp, prog} from "../motion/ease";
import {Film, pop, useScene} from "../story/StoryKit";
import {Bed, Box, Bush, CAST, Chair, Cyl, Fx, Ground, House, Label3D, Lamp, P, Pole, Room, Shelf, Stage, SunDisc, Table, Toon, Tree, Who, Window, Surf, useStage, V3} from "../cartoon";
import {CUES, FRAMES, SCENES} from "./mementomoriTiming";

/*
 * "Memento Mori" (naskah dari user: dialog dua teman, gaya kartun 3D, 17 adegan, dua suara).
 * Naskah dan sumber: scripts/narasi/mementomori.txt, scripts/narasi/mementomori-copy.md.
 */

export const MEMENTO_FRAMES = FRAMES;

const useFT = () => {
  const f = useSceneFrame();
  return {f, t: f / 30};
};

type Ease = "io" | "cut" | "out" | "in" | "lin";
const cam = (pos: V3, at: V3, f: number, ease?: Ease, fov?: number) => ({f, pos, at, ...(ease ? {ease} : {}), ...(fov ? {fov} : {})});

/* ---------- cast ---------- */

const T1: Who = {...CAST.pemuda, name: "Teman1", shirt: "#9cc3e6", tie: "#34406a", pants: "#2f3340", seed: 51};
const T2: Who = {...CAST.pemuda, name: "Teman2", skin: CAST.bapak.skin, hair: "curly", shirt: "#e8793a", pants: "#3a3d52", belly: 0.35, seed: 52};
const BOS: Who = {...CAST.bos, name: "Bos", seed: 53};
const AYAH: Who = {...CAST.kakek, name: "Ayah", shirt: "#6f8f7a", seed: 54};
const IBU: Who = {...CAST.hijabi, name: "Ibu", shirt: "#a35a7a", hatColor: "#e8dcc0", skirt: "#5a3a4a", build: "stout", seed: 55};
const TEMAN: Who[] = [
  {...CAST.pemudi, name: "TemanA", shirt: "#5aa38a", seed: 56},
  {...CAST.pemuda, name: "TemanB", hair: "spiky", shirt: "#c44d3c", seed: 57},
  {...CAST.hijabi, name: "TemanC", hatColor: "#7a5ab0", seed: 58},
];
const REKAN: Who[] = [
  {...CAST.pemudi, name: "RekanA", shirt: "#4a5a7a", seed: 61},
  {...CAST.pemuda, name: "RekanB", shirt: "#d9d4c8", tie: "#7a2a2a", seed: 62},
];
const JENDERAL: Who = {name: "Jenderal", skin: CAST.pemudi.skin, shirt: "#efe8d6", pants: "#d8ccb0", hair: "short", hairColor: "#3a2a1e", hat: "crown", hatColor: "#5a9a46", sash: "#b8322e", build: "tall", seed: 63};
const PELAYAN: Who = {name: "Pelayan", skin: CAST.pemuda.skin, shirt: "#b8a888", pants: "#8a7a5e", hair: "short", hairColor: "#2b1d16", seed: 64};
const RAKYAT: Who[] = [
  {name: "R1", skin: CAST.bapak.skin, shirt: "#c9b48a", pants: "#7a6a4e", hair: "curly", hairColor: "#2b1d16", seed: 65},
  {name: "R2", skin: CAST.pemudi.skin, shirt: "#a85a4a", pants: "#6a4a3a", skirt: "#8a5a3a", hair: "bun", hairColor: "#5a3a22", seed: 66},
  {name: "R3", skin: CAST.pemuda.skin, shirt: "#8aa0b8", pants: "#5a5a6a", hair: "short", hairColor: "#1d1b1e", beard: "#2b1d16", seed: 67},
];

const SAND: Surf = {c: "#e8c06a"};
const WOOD: Surf = {c: "#8a5a32", tex: "planks", tile: 0.4};
const STONE: Surf = {c: "#d8d2c4", tex: "stone", tile: 0.8};

/* ---------- canvas screens ---------- */

/** A plane facing +z with a canvas drawn every frame. `at` = centre. Nothing is drawn in probe mode. */
const CanvasPlane: React.FC<{at: V3; w: number; h: number; draw: (g: CanvasRenderingContext2D, W: number, H: number, t: number) => void; rot?: V3; res?: number}> = ({at, w, h, draw, rot = [0, 0, 0], res = 384}) => {
  const st = useStage();
  const {cv, tex, mat} = React.useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = res;
    cv.height = Math.round((res * h) / w);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({map: tex, toneMapped: false});
    return {cv, tex, mat};
  }, [w, h, res]);
  if (st.probe !== null) return null;
  draw(cv.getContext("2d")!, cv.width, cv.height, st.t);
  tex.needsUpdate = true;
  return (
    <mesh position={at} rotation={rot.map((r) => (r * Math.PI) / 180) as unknown as THREE.Euler} material={mat}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
};

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

/** Work notifications: n bubbles, `left` of them still there (the rest slid away). */
const drawNotif = (left: number) => (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#14161f";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#2a2e3e";
  g.fillRect(0, 0, W, H * 0.07);
  const n = 5;
  const cols = ["#d83a32", "#3f7fc4", "#e9b04f", "#5aa38a", "#7a5ab0"];
  for (let i = 0; i < n; i++) {
    const k = Math.max(0, Math.min(1, left - i));
    if (k <= 0) continue;
    const y = H * (0.1 + i * 0.165);
    const x = W * 0.06 + (1 - k) * W;
    g.globalAlpha = k;
    g.fillStyle = "#f4f2ec";
    rr(g, x, y, W * 0.88, H * 0.14, W * 0.05);
    g.fill();
    g.fillStyle = cols[i];
    g.beginPath();
    g.arc(x + W * 0.12, y + H * 0.07, W * 0.065, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#9a9aa8";
    g.fillRect(x + W * 0.24, y + H * 0.04, W * 0.48, H * 0.022);
    g.fillStyle = "#c9c9d2";
    g.fillRect(x + W * 0.24, y + H * 0.08, W * 0.36, H * 0.018);
    g.fillStyle = "#d83a32";
    g.beginPath();
    g.arc(x + W * 0.8, y + H * 0.035, W * 0.04, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
};

/** Incoming call from "Ibu". rejected 0..1 turns it into a missed call; calling = outgoing (end of the film). */
const drawCall = (rejected: number, calling = false) => (g: CanvasRenderingContext2D, W: number, H: number, t: number) => {
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, calling ? "#2f5b45" : "#2a3560");
  grd.addColorStop(1, "#14161f");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#e8dcc0";
  g.beginPath();
  g.arc(W / 2, H * 0.27, W * 0.17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#a35a7a";
  g.beginPath();
  g.arc(W / 2, H * 0.42, W * 0.22, Math.PI, 0);
  g.fill();
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.font = `bold ${Math.round(W * 0.15)}px Inter, sans-serif`;
  g.fillText("Ibu", W / 2, H * 0.55);
  g.font = `${Math.round(W * 0.065)}px Inter, sans-serif`;
  g.fillStyle = "rgba(255,255,255,0.75)";
  const sub = calling ? "Memanggil..." : rejected > 0.5 ? "Panggilan tak terjawab" : "Panggilan masuk";
  g.fillText(sub, W / 2, H * 0.62);
  if (calling) {
    g.fillStyle = "#d83a32";
    g.beginPath();
    g.arc(W / 2, H * 0.84, W * 0.11, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.8 + i / 3) % 1;
      g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - p)})`;
      g.lineWidth = W * 0.012;
      g.beginPath();
      g.arc(W / 2, H * 0.27, W * (0.18 + p * 0.2), 0, Math.PI * 2);
      g.stroke();
    }
    return;
  }
  const a = 1 - Math.min(1, rejected * 2);
  if (a > 0) {
    const pulse = 1 + 0.08 * Math.sin(t * 12);
    g.globalAlpha = a;
    g.fillStyle = "#4ec36a";
    g.beginPath();
    g.arc(W * 0.72, H * 0.84, W * 0.11 * pulse, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  g.fillStyle = "#d83a32";
  g.beginPath();
  g.arc(W * (0.28 + 0.22 * Math.min(1, rejected * 2)), H * 0.84, W * 0.11 * (1 + 0.3 * Math.max(0, 1 - Math.abs(rejected - 0.3) * 5)), 0, Math.PI * 2);
  g.fill();
};

/** Meeting-room board: bars that never reach the target line, and a bullseye. */
const drawTarget = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#f4f2ec";
  g.fillRect(0, 0, W, H);
  const bars = [0.25, 0.38, 0.33, 0.47];
  bars.forEach((b, i) => {
    g.fillStyle = "#3f7fc4";
    g.fillRect(W * (0.07 + i * 0.11), H * (0.88 - b), W * 0.07, H * b);
  });
  g.strokeStyle = "#d83a32";
  g.setLineDash([W * 0.03, W * 0.02]);
  g.lineWidth = W * 0.012;
  g.beginPath();
  g.moveTo(W * 0.05, H * 0.18);
  g.lineTo(W * 0.52, H * 0.18);
  g.stroke();
  g.setLineDash([]);
  const cx = W * 0.76;
  const cy = H * 0.5;
  ["#d83a32", "#f4f2ec", "#d83a32", "#f4f2ec", "#d83a32"].forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(cx, cy, H * (0.36 - i * 0.07), 0, Math.PI * 2);
    g.fill();
  });
};

/* ---------- props ---------- */

/** Hourglass on its base. s = scale (1 -> 1.4 m tall), k = sand left in the top (0..1). */
const JamPasir: React.FC<{at: V3; s?: number; k: number; t: number}> = ({at, s = 1, k, t}) => {
  const st = useStage();
  const top = 1.34 * s;
  const mid = 0.7 * s;
  const posts = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    return <Pole key={i} from={[Math.cos(a) * 0.37 * s, 0.06 * s, Math.sin(a) * 0.37 * s]} to={[Math.cos(a) * 0.37 * s, top, Math.sin(a) * 0.37 * s]} r={0.025 * s} surf={WOOD} />;
  });
  const lo = 1 - k;
  return (
    <group position={at}>
      <Cyl at={[0, 0, 0]} r={0.44 * s} h={0.07 * s} surf={WOOD} />
      <Cyl at={[0, top, 0]} r={0.44 * s} h={0.07 * s} surf={WOOD} />
      {posts}
      {/* sand: top cone shrinks toward the neck, bottom heap grows */}
      {k > 0.02 ? <Cyl at={[0, mid + 0.02 * s, 0]} r={0.03 * s} r2={0.27 * s * Math.sqrt(k)} h={0.56 * s * Math.sqrt(k)} surf={SAND} seg={20} ink={false} /> : null}
      {lo > 0.02 ? <Cyl at={[0, 0.07 * s, 0]} r={0.29 * s * Math.sqrt(lo)} r2={0.02 * s} h={0.5 * s * Math.sqrt(lo)} surf={SAND} seg={20} ink={false} /> : null}
      {k > 0.02 ? <Pole from={[0, mid, 0]} to={[0, 0.07 * s + 0.5 * s * Math.sqrt(lo), 0]} r={0.008 * s + 0.002 * Math.sin(t * 20)} surf={SAND} ink={false} /> : null}
      {st.probe === null ? (
        <>
          <mesh position={[0, mid + 0.31 * s, 0]}>
            <cylinderGeometry args={[0.31 * s, 0.035 * s, 0.62 * s, 24, 1, true]} />
            <meshStandardMaterial color="#dff3ff" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.07 * s + 0.31 * s, 0]}>
            <cylinderGeometry args={[0.035 * s, 0.31 * s, 0.62 * s, 24, 1, true]} />
            <meshStandardMaterial color="#dff3ff" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </>
      ) : null}
    </group>
  );
};

/** Acoustic guitar leaning on a wall (`at` = floor under it). */
const Gitar: React.FC<{at: V3; lean?: number}> = ({at, lean = 12}) => (
  <group position={at} rotation={[0, 0, (-lean * Math.PI) / 180]}>
    <Cyl at={[0, 0.27, -0.05]} r={0.24} h={0.1} surf={{c: "#c98a4a"}} rot={[90, 0, 0]} seg={28} />
    <Cyl at={[0, 0.55, -0.05]} r={0.18} h={0.1} surf={{c: "#c98a4a"}} rot={[90, 0, 0]} seg={28} />
    <Cyl at={[0, 0.42, 0.05]} r={0.065} h={0.01} surf={{c: "#2a1d16"}} rot={[90, 0, 0]} seg={20} ink={false} />
    <Box at={[0, 0.62, 0.02]} size={[0.06, 0.58, 0.04]} surf={{c: "#5a3a22"}} />
    <Box at={[0, 1.2, 0.02]} size={[0.1, 0.15, 0.04]} surf={{c: "#3a2416"}} />
    <Box at={[0, 0.22, 0.06]} size={[0.14, 0.03, 0.01]} surf={{c: "#2a1d16"}} ink={false} />
  </group>
);

/** A candle that burns down: wax height h, flame on top while lit (on 0..1). */
const Lilin: React.FC<{at: V3; h: number; on: number; t: number}> = ({at, h, on, t}) => {
  const top: V3 = [at[0], at[1] + h + 0.03, at[2]];
  return (
    <group>
      <Cyl at={[at[0], at[1], at[2]]} r={0.09} h={0.02} surf={{c: "#b8a888"}} />
      <Cyl at={[at[0], at[1] + 0.02, at[2]]} r={0.045} h={h} surf={{c: "#f4ecd8"}} />
      <Pole from={[at[0], at[1] + h + 0.01, at[2]]} to={[at[0], at[1] + h + 0.045, at[2]]} r={0.004} surf={{c: "#1d1b1e"}} ink={false} />
      {on > 0 ? (
        <>
          <Fx kind="flame" at={[top[0], top[1] - 0.01, top[2]]} size={0.14 * on} k={t} />
          <Fx kind="glow" at={[top[0], top[1] + 0.04, top[2]]} size={0.7 * on} k={0.8 * on} color="#ffc870" />
          <pointLight position={[top[0], top[1] + 0.08, top[2] + 0.1]} color="#ffb35a" intensity={3.2 * on * (0.9 + 0.1 * Math.sin(t * 19))} distance={3} decay={1.5} />
        </>
      ) : null}
    </group>
  );
};

/* ---------- sets ---------- */

/** Kos rooftop: tiled floor, low parapet at z -1.5, water tank, clothesline, a bulb; city lights beyond.
 *  Two plastic chairs at x -0.42 and 0.42 (seat y 0.42), a low table between them. */
const Atap: React.FC<{pagi?: number; meja?: boolean; kursi?: boolean; gelas?: boolean}> = ({pagi = 0, meja = true, kursi = true, gelas = true}) => (
  <group>
    <Box at={[0, -0.1, 4.5]} size={[9, 0.1, 16]} surf={{c: "#8a8a92", tex: "tiles", tile: 0.8}} cast={false} />
    <Box at={[0, 0, -1.6]} size={[9, 0.95, 0.22]} surf={{c: "#b8b2a4", tex: "plaster", tile: 1.5}} />
    <Box at={[-4.4, 0, -0.5]} size={[0.22, 0.95, 2.4]} surf={{c: "#b8b2a4", tex: "plaster", tile: 1.5}} />
    {/* water tank */}
    <Box at={[-2.3, 0, -1.05]} size={[0.9, 0.9, 0.9]} surf={{c: "#5a5d66"}} />
    <Cyl at={[-2.3, 0.9, -1.05]} r={0.45} h={0.85} surf={{c: "#3f7fc4"}} />
    {/* clothesline */}
    <Pole from={[-1.6, 0, -1.3]} to={[-1.6, 2.15, -1.3]} r={0.03} surf={{c: "#6a6a72"}} />
    <Pole from={[2.4, 0, -1.3]} to={[2.4, 2.15, -1.3]} r={0.03} surf={{c: "#6a6a72"}} />
    <Pole from={[-1.6, 2.1, -1.3]} to={[2.4, 2.1, -1.3]} r={0.008} surf={{c: "#d8d2c4"}} ink={false} />
    {[[-1.1, "#e46a6a", 0.42], [-0.55, "#f2b33d", 0.32], [1.3, "#5aa38a", 0.5], [1.9, "#f4f2ec", 0.36]].map(([x, c, h], i) => (
      <Box key={i} at={[x as number, 2.1 - (h as number), -1.3]} size={[0.34, h as number, 0.02]} surf={{c: c as string, tex: "cloth", tile: 0.4}} />
    ))}
    {/* bulb on a post */}
    <Pole from={[1.55, 0.95, -1.55]} to={[1.55, 2.4, -1.55]} r={0.035} surf={{c: "#4a4a52"}} />
    <Pole from={[1.55, 2.4, -1.55]} to={[1.3, 2.4, -1.55]} r={0.025} surf={{c: "#4a4a52"}} />
    <Lamp at={[1.3, 2.3, -1.55]} kind="bulb" power={pagi > 0.5 ? 1.5 : 4.2} glow={0.7} on={1 - pagi * 0.7} color="#ffd890" />
    {/* chairs and table */}
    {kursi ? (
      <>
        <Chair at={[-0.36, 0, -0.12]} surf={{c: "#c44d3c"}} />
        <Chair at={[0.36, 0, -0.12]} surf={{c: "#3f7fc4"}} />
      </>
    ) : null}
    {meja ? <Table at={[0, 0, -0.55]} w={0.5} d={0.4} h={0.45} surf={{c: "#e8e2d2"}} /> : null}
    {meja && gelas ? (
      <>
        <Cyl at={[-0.1, 0.45, -0.55]} r={0.045} h={0.09} surf={{c: "#f4f2ec"}} />
        <Cyl at={[0.12, 0.45, -0.5]} r={0.045} h={0.09} surf={{c: "#f4f2ec"}} />
      </>
    ) : null}
    {/* city beyond */}
    {[[-6.5, -11, 8, "#5a5d7a"], [-2.5, -14, 11, "#4a4d6a"], [1.8, -12, 9, "#6a5d7a"], [6, -13, 12, "#4a5a6a"], [-9.5, -16, 13, "#4a4d5a"], [9.5, -17, 10, "#5a4d6a"]].map(([x, z, h, c], i) => (
      <House key={i} at={[x as number, -7, z as number]} w={3.4} d={3} h={h as number} lit wall={{c: c as string, tex: "plaster", tile: 2}} roof={{c: "#2b2d36", tex: "roof", tile: 1.2}} />
    ))}
    {pagi > 0 ? <SunDisc at={[4, 1.2 + pagi * 1.6, -40]} size={4} c="#ffd28a" /> : null}
  </group>
);

/** Meeting room (imagined): long table, board on the back wall. */
const Kantor: React.FC<{gone: number}> = ({gone}) => (
  <group>
    <Room w={7} d={5} h={3.0} sides="L" wall={{c: "#cfd3da", tex: "plaster", tile: 2}} floor={{c: "#6a6f7a", tex: "tiles", tile: 1}} skirting="#4a4f5a" />
    <Table at={[0.1, 0, -0.55]} w={2.2} d={0.9} surf={{c: "#4a3a2e"}} />
    <Window at={[-2.0, 1.0, -2.4]} w={1.0} h={1.2} glass="#9cc3e6" glow={0.2} />
    <Shelf at={[2.3, 0, -2.2]} w={1.0} h={1.8} seed={4} />
    <group position={[0.2, (1 - gone) * 0 - gone * 3, -2.38]}>
      <Box at={[0, 1.15, 0]} size={[1.7, 1.05, 0.05]} surf={{c: "#2b2d36"}} />
      <CanvasPlane at={[0, 1.675, 0.03]} w={1.6} h={0.95} draw={drawTarget} />
    </group>
  </group>
);

/** Parents' terrace at dusk: house, two chairs taken, one chair empty, tea on a table. */
const TerasOrtu: React.FC = () => (
  <group>
    <Ground surf={{c: "#7cb05a", tex: "grass", tile: 2}} />
    <Box at={[0, -0.04, -1.0]} size={[4.4, 0.1, 2.2]} surf={{c: "#b86a4a", tex: "tiles", tile: 0.5}} cast={false} />
    <House at={[0, 0, -3.3]} w={4.8} d={2.4} h={2.6} lit wall={{c: "#f2e0b8", tex: "plaster", tile: 2}} roof={{c: "#a8503a", tex: "roof", tile: 1.2}} />
    <Chair at={[-0.6, 0, -0.75]} surf={WOOD} />
    <Chair at={[0.1, 0, -0.75]} surf={WOOD} />
    <Chair at={[0.85, 0, -0.75]} surf={WOOD} />
    <Table at={[0.45, 0, -1.25]} w={0.5} d={0.4} h={0.5} surf={WOOD} />
    <Cyl at={[0.38, 0.5, -1.2]} r={0.045} h={0.08} surf={{c: "#f4f2ec"}} />
    <Cyl at={[0.52, 0.5, -1.25]} r={0.045} h={0.08} surf={{c: "#f4f2ec"}} />
    <Cyl at={[1.25, 0.5, -1.2]} r={0.045} h={0.08} surf={{c: "#f4f2ec"}} />
    <Pole from={[-1.8, 0, -1.9]} to={[-1.8, 2.3, -1.9]} r={0.04} surf={{c: "#4a4a52"}} />
    <Lamp at={[-1.8, 2.38, -1.9]} kind="bulb" power={3} glow={0.6} color="#ffd890" />
    <Tree at={[2.6, 0, -2.2]} s={0.9} seed={3} />
    <Bush at={[-2.6, 0, -1.6]} s={0.7} />
  </group>
);

/** Warung at night: a table under a bulb, benches. */
const Warung: React.FC = () => (
  <group>
    <Ground surf={{c: "#4a4b54", tex: "cobble", tile: 1.2}} />
    <Box at={[0, 0, -2.6]} size={[6, 2.6, 0.3]} surf={{c: "#a8503a", tex: "brick", tile: 1.2}} />
    <Box at={[0, 2.55, -2.0]} size={[6, 0.08, 1.6]} surf={{c: "#3f7fc4"}} tilt={[8, 0, 0]} />
    <Table at={[0, 0, -0.8]} w={2.0} d={0.7} h={0.72} surf={WOOD} />
    {[-0.6, 0, 0.6].map((x, i) => (
      <Cyl key={i} at={[x, 0.72, -0.75]} r={0.05} h={0.1} surf={{c: i === 1 ? "#f2b33d" : "#f4f2ec"}} />
    ))}
    <Box at={[0, 0.72, -0.95]} size={[0.5, 0.05, 0.3]} surf={{c: "#e8e2d2"}} />
    <Pole from={[0.9, 2.0, -2.2]} to={[0.9, 2.5, -2.2]} r={0.015} surf={{c: "#2b2d36"}} ink={false} />
    <Lamp at={[0.9, 1.95, -2.2]} kind="bulb" power={4.5} glow={0.8} color="#ffd890" />
    <Box at={[-2.2, 0, -2.2]} size={[0.9, 1.2, 0.6]} surf={{c: "#5aa38a"}} />
    <Bush at={[2.6, 0, -2.0]} s={0.6} />
  </group>
);

/** Kos room: bed, shelf, guitar in the corner with dust. */
const Kamar: React.FC<{t: number}> = ({t}) => (
  <group>
    <Room w={6} d={5} h={2.8} sides="L" wall={{c: "#d9c7a0", tex: "plaster", tile: 2}} floor={{c: "#9a7a5a", tex: "planks", tile: 1.2}} skirting="#5a4a3a" />
    <Bed at={[-1.5, 0, -1.4]} blanket="#5a7ab0" />
    <Window at={[-0.6, 1.1, -2.4]} w={1.0} h={1.0} glass="#2a3560" glow={0.25} />
    <Shelf at={[2.3, 0, -2.2]} w={0.9} h={1.6} seed={11} />
    <Gitar at={[1.3, 0, -2.2]} lean={10} />
    <Fx kind="smoke" at={[1.2, 0.9 + ((t * 0.25) % 1) * 0.4, -2.0]} size={0.35} k={(t * 0.25) % 1} color="#c9bfa8" />
    <Fx kind="smoke" at={[1.45, 0.5 + (((t + 2) * 0.25) % 1) * 0.4, -2.0]} size={0.28} k={((t + 2) * 0.25) % 1} color="#c9bfa8" />
    <Lamp at={[0.3, 0.6, -2.0]} kind="bulb" power={2.5} glow={0.5} color="#ffe6a8" />
    <Table at={[0.3, 0, -2.0]} w={0.6} d={0.4} h={0.6} surf={WOOD} />
  </group>
);

/** A road on a long ledge that simply ends at x = 2.6 (nothing beyond, fog). */
const JalanPutus: React.FC = () => (
  <group>
    <Box at={[-6, -2, 0]} size={[17.2, 2, 3.6]} surf={{c: "#7cb05a", tex: "grass", tile: 2}} />
    <Box at={[-6, -0.0, 0]} size={[17.2, 0.04, 1.4]} surf={{c: "#5a5d66", tex: "plain"}} cast={false} />
    {[-10, -7, -4, -1, 1.6].map((x, i) => (
      <Box key={i} at={[x, 0.04, 0]} size={[0.9, 0.005, 0.08]} surf={{c: "#f4f2ec"}} ink={false} cast={false} />
    ))}
    <Tree at={[-4, 0, -1.4]} s={0.8} seed={9} />
    <Tree at={[-8.5, 0, -1.5]} s={1.0} seed={12} />
    <Bush at={[0.4, 0, -1.3]} s={0.6} />
    <Box at={[2.55, -1.2, 0]} size={[0.1, 1.24, 3.6]} surf={{c: "#6a4a32", tex: "dirt", tile: 1}} />
  </group>
);

/** Roman triumph (imagined): stone platform, columns, a red banner. */
const Romawi: React.FC = () => (
  <group>
    <Ground surf={{c: "#c9b48a", tex: "stone", tile: 1.2}} />
    <Box at={[0, 0, -0.6]} size={[2.6, 0.5, 1.6]} surf={STONE} />
    {[-2.2, -1.2, 1.2, 2.2].map((x, i) => (
      <group key={i}>
        <Cyl at={[x, 0, -2.6]} r={0.2} h={3.0} surf={STONE} />
        <Box at={[x, 3.0, -2.6]} size={[0.55, 0.14, 0.55]} surf={STONE} />
      </group>
    ))}
    <Box at={[0, 3.14, -2.6]} size={[5.2, 0.35, 0.6]} surf={STONE} />
    <Box at={[0, 1.4, -2.45]} size={[0.9, 1.5, 0.03]} surf={{c: "#b8322e", tex: "cloth", tile: 0.5}} />
    <Box at={[0, 0, -4.5]} size={[12, 4, 0.4]} surf={{c: "#d8c8a4", tex: "stone", tile: 1.2}} />
  </group>
);

/* ---------- scenes ---------- */

// single close-ups on a seated friend
// (the other friend is hidden during a single close-up: heads are big, half of his would show at the edge)
const closeA = (f: number, d: number, ease?: Ease, fov = 40) => cam([AX, 1.78, d], [AX, 1.66, 0], f, ease, fov);
const closeB = (f: number, d: number, ease?: Ease, fov = 40) => cam([BX, 1.78, d], [BX, 1.66, 0], f, ease, fov);
const twoShot = (f: number, d: number, ease?: Ease) => cam([0.08, 1.68, d], [0.08, 1.38, 0], f, ease, 44);

// seated positions on the rooftop
const AX = -0.36;
const BX = 0.36;
const SEAT = 0.42;

// 1 Bro, pernah kepikiran nggak... | gimana kalau hari ini | ternyata hari terakhir | kita hidup?
const S1: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const stop = f >= cueAt(2);
  return (
    <Stage look="kartun" light="malam" cam={[cam([0.5, 2.0, 6.4], [0.1, 1.5, -1.0], 0, undefined, 44), twoShot(cueAt(2) - 1, 4.8, "io"), closeA(cueAt(2), 3.3, "cut"), closeA(len, 3.1, "out")]}>
      <Atap />
      <Toon who={T1} x={AX} z={0} y={SEAT} pose={{...(f < cueAt(1) ? P.sit(t, 1) : {...P.sit(t, 1), ...P.talk(t, 1), liftL: 0.9, liftR: 0.9, legL: [10, 0], legR: [10, 0]}), lookY: f < cueAt(1) ? 0.7 : 0.1, lookX: f < cueAt(1) ? 0 : 0.6}} expr={stop ? "sad" : "think"} item="cup" shadow={false} />
      <Toon who={T2} x={BX} z={0} y={SEAT} pose={{...P.sit(t, 2), armR: [40, 70], lookY: stop ? 0 : -0.5, lookX: stop ? -0.9 : 0}} expr={stop ? "shock" : "happy"} item="phone" shadow={false} opacity={stop ? 0 : 1} />
    </Stage>
  );
};

// 2 Anjir, pertanyaan lu. | Belum gajian | udah disuruh mati.
const S2: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const palm = f >= cueAt(2) + 4;
  return (
    <Stage look="kartun" light="malam" shake={[[2, 0.25]]} cam={[closeB(0, 3.3), closeB(cueAt(2) - 1, 3.1, "out"), twoShot(cueAt(2), 5.0, "cut"), twoShot(len, 4.7, "out")]}>
      <Atap />
      <Toon who={T1} x={AX} z={0} y={SEAT} pose={{...P.sit(t, 1), ...P.talk(t, 1, 0), liftL: 0.9, liftR: 0.9, legL: [10, 0], legR: [10, 0], lookX: 0.7}} expr={palm ? "happy" : "neutral"} item="cup" shadow={false} opacity={f >= cueAt(2) ? 1 : 0} />
      <Toon who={T2} x={BX} z={0} y={SEAT} pose={palm ? {...P.facepalm(t, 2), liftL: 0.9, liftR: 0.9, legL: [10, 0], legR: [10, 0]} : {...P.sit(t, 2), ...P.talk(t, 2), liftL: 0.9, liftR: 0.9, legL: [10, 0], legR: [10, 0], lookX: -0.8}} expr={f < cueAt(1) ? "shock" : palm ? "tired" : "angry"} item={palm ? "none" : "cup"} shadow={false} />
      <Fx kind="drop" at={[0.58, 2.05, 0.05]} size={0.16} k={Math.min(1, f / 14)} />
      <Fx kind="exclaim" at={[0.6, 2.35, 0]} size={0.3} k={f < cueAt(1) ? pop(f, 2) : 0} />
    </Stage>
  );
};

// 3 Tapi serius. | Coba bayangin.
const S3: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="malam" cam={[closeA(0, 3.3), closeA(cueAt(1) - 1, 3.1, "out"), cam([0.8, 1.7, 5.0], [0.08, 1.38, 0], cueAt(1), "cut", 44), cam([0.7, 1.68, 4.7], [0.08, 1.38, 0], len, "out", 44)]}>
      <Atap />
      <Toon who={T1} x={AX} z={0} y={SEAT} pose={{...P.sit(t, 1), ...P.talk(t, 1), liftL: 0.9, liftR: 0.9, legL: [10, 0], legR: [10, 0], lookX: 0.5}} expr="determined" item="cup" shadow={false} />
      <Toon who={T2} x={BX} z={0} y={SEAT} pose={{...P.sit(t, 2), lookX: -0.6}} expr="neutral" item="cup" shadow={false} opacity={f >= cueAt(1) ? 1 : 0} />
    </Stage>
  );
};

// 4 Besok nggak ada lagi meeting | yang bikin stres.   (imagined, amber)
const S4: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const gone = prog(f, len - 34, len - 16);
  return (
    <Stage look="kartun" light="kenangan" shake={[[cueAt(1) + 2, 0.2]]} cam={[cam([0.1, 1.9, 5.6], [0.0, 1.25, -0.6], 0, undefined, 44), cam([0.05, 1.8, 4.8], [0.0, 1.25, -0.6], len, "io")]}>
      <Kantor gone={0} />
      <Toon who={BOS} x={0.5} z={-1.5} pose={P.point(t, 3)} expr="angry" facing={-1} opacity={1 - gone} />
      <Toon who={REKAN[0]} x={-0.65} z={-1.25} y={0.0} pose={P.idle(t, 4)} expr="tired" opacity={1 - gone} />
      <Toon who={REKAN[1]} x={0.15} z={-1.3} pose={P.idle(t, 5)} expr="nervous" opacity={1 - gone} />
      <Toon who={T1} x={-0.2} z={0.15} pose={gone > 0.5 ? {...P.cheer(t, 1)} : {...P.slump(t, 1), lookX: 0.6, lookY: 0.3}} expr={gone > 0.5 ? "joy" : "tired"} />
      <Fx kind="bang" at={[0.72, 2.25, -1.5]} size={0.5} k={f >= cueAt(1) && gone < 0.3 ? prog(f, cueAt(1), cueAt(1) + 12) : 0} />
      <Fx kind="drop" at={[0.02, 2.05, 0.2]} size={0.16} k={gone < 0.5 ? (t * 1.2) % 1 : 0} />
    </Stage>
  );
};

// 5 Nggak ada lagi target | yang harus dikejar. | Nggak ada lagi notifikasi kerjaan.
const S5: React.FC = () => {
  const {f} = useFT();
  const {len, cueAt} = useScene();
  const drop = prog(f, cueAt(1) + 4, cueAt(1) + 22);
  const phone = f >= cueAt(2);
  const left = 5 - 5 * prog(f, cueAt(2) + 14, len - 6, (v) => v);
  return (
    <Stage look="kartun" light="kenangan" cam={phone ? [cam([0.1, 1.16, 1.05], [0.1, 1.12, -0.55], 0, undefined, 40), cam([0.1, 1.15, 0.9], [0.1, 1.12, -0.55], len, "out", 40)] : [cam([0.3, 1.7, 2.4], [0.2, 1.6, -2.3], 0, undefined, 40), cam([0.25, 1.68, 1.9], [0.2, 1.6, -2.3], len, "io", 38)]}>
      <Kantor gone={drop} />
            {/* the phone standing on the table */}
      {phone ? (
      <group position={[0.1, 0.78, -0.55]} rotation={[-0.15, 0, 0]}>
        <Box at={[0, 0, 0]} size={[0.36, 0.72, 0.04]} surf={{c: "#1d1b1e"}} />
        <CanvasPlane at={[0, 0.36, 0.022]} w={0.32} h={0.66} draw={drawNotif(left)} res={256} />
      </group>
      ) : null}
      {phone ? null : <Fx kind="lines" at={[0.2, 1.1, -2.2]} size={0.6} k={drop > 0 && drop < 1 ? drop : 0} />}
    </Stage>
  );
};

// 6 Tapi juga... | nggak ada lagi kesempatan | buat ketemu orang tua,
const S6: React.FC = () => {
  const {t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="senja" sun={[-6, 3, 8]} cam={[cam([0.1, 1.7, 5.8], [0.1, 1.05, -0.8], 0, undefined, 44), cam([0.1, 1.55, 4.8], [0.1, 1.05, -0.8], cueAt(2) - 1, "io"), cam([-0.2, 1.45, 4.2], [-0.2, 1.3, -0.62], cueAt(2), "cut", 40), cam([-0.2, 1.42, 3.9], [-0.2, 1.3, -0.62], len, "out", 40)]}>
      <TerasOrtu />
      <Toon who={AYAH} x={-0.6} z={-0.62} y={SEAT} pose={{...P.sit(t, 6), lookX: 0.4, lookY: -0.1}} expr="sad" item="cup" shadow={false} />
      <Toon who={IBU} x={0.1} z={-0.62} y={SEAT} pose={{...P.sit(t, 7), lookX: 0.5}} expr="neutral" shadow={false} />
    </Stage>
  );
};

// 7 ngobrol sama teman, | atau bilang sesuatu | yang selama ini | cuma kita simpan.
const S7: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const alone = f >= cueAt(1);
  const fold = prog(f, cueAt(3), cueAt(3) + 14);
  return (
    <Stage look="kartun" light="malam" cam={alone ? [cam([-0.05, 1.62, 3.4], [-0.05, 1.42, 0], 0, undefined, 40), cam([-0.05, 1.6, 3.1], [-0.05, 1.42, 0], len, "out", 40)] : [cam([0.0, 1.7, 4.6], [-0.05, 1.15, -0.8], 0, undefined, 44), cam([-0.05, 1.62, 4.2], [-0.05, 1.15, -0.8], cueAt(1), "io")]}>
      <Warung />
      {alone ? (
        <Toon who={T1} x={-0.05} z={0} pose={{...P.hold(t, 1), armL: [lerp(40, 15, fold), lerp(70, 20, fold)], armR: [lerp(40, 15, fold), lerp(70, 20, fold)], lookY: lerp(-0.5, -0.2, fold)}} expr="sad" item="paper" />
      ) : (
        <>
          <Toon who={TEMAN[1]} x={0.02} z={-1.35} pose={P.cheer(t, 9)} expr="joy" />
          <Toon who={TEMAN[2]} x={0.45} z={-1.3} pose={P.talk(t, 10, 0)} expr="happy" />
          <Toon who={T1} x={-0.5} z={-1.3} pose={{...P.talk(t, 1, 0), lookX: 0.4}} expr="happy" />
        </>
      )}
    </Stage>
  );
};

// 8 Kalau dipikir-pikir, | kita tuh aneh ya.
const S8: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="malam" cam={[closeB(0, 3.5), closeB(len, 3.2, "io")]}>
      <Atap />
      <Toon who={T2} x={BX} z={0} y={SEAT} pose={{...P.think(t, 2), ...P.talk(t, 2), liftL: 0.9, liftR: 0.9, legL: [10, 0], legR: [10, 0], lookY: 0.5, lookX: f < cueAt(1) ? 0.2 : -0.6}} expr="think" shadow={false} />
    </Stage>
  );
};

// 9 Kita hidup seolah-olah | punya waktu | yang nggak terbatas.
const S9: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const sand = lerp(0.32, 0.18, f / Math.max(1, len));
  return (
    <Stage look="kartun" light="malam" cam={[cam([0.75, 0.9, 4.6], [0.72, 1.4, -0.2], 0, undefined, 44), cam([0.72, 1.0, 4.2], [0.72, 1.4, -0.2], cueAt(2) - 1, "io"), cam([1.1, 1.45, 2.2], [1.1, 0.95, -0.35], cueAt(2), "cut", 38), cam([1.1, 1.4, 2.0], [1.1, 0.9, -0.35], len, "out", 36)]}>
      <Atap meja={false} />
      <Toon who={T2} x={BX} z={0} y={SEAT} pose={{...P.sit(t, 2), lean: -6, armL: [165, 150], armR: [165, 150], lookY: 0.3, lookX: 0.3}} expr="smug" shadow={false} />
      <JamPasir at={[0.98, 0, -0.35]} s={0.9} k={sand} t={t} />
    </Stage>
  );
};

// 10 Nunda telepon orang tua. | Nunda minta maaf.
const S10: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const rej = prog(f, cueAt(0) + 26, cueAt(0) + 40, (v) => v);
  const sorry = f >= cueAt(1);
  return (
    <Stage look="kartun" light="malam" cam={sorry ? [cam([0.0, 1.7, 5.2], [-0.02, 1.2, 0], 0, undefined, 44), cam([0.0, 1.65, 4.8], [-0.02, 1.2, 0], len, "io")] : [cam([0.0, 1.35, -0.25], [0.0, 0.45, -0.6], 0, undefined, 34), cam([0.0, 1.2, -0.32], [0.0, 0.45, -0.6], len, "out", 32)]}>
      <Atap meja={!sorry} gelas={false} kursi={!sorry} />
      {sorry ? (
        <>
          <Toon who={T2} x={-0.25} z={0} pose={{...P.crossed(t, 2), lookX: f > cueAt(1) + 24 ? 0.8 : -0.6}} expr="angry" facing={-1} />
          <Toon who={TEMAN[1]} x={0.22} z={0.05} pose={{...P.crossed(t, 9), lookX: 0.6}} expr="sad" />
        </>
      ) : (
        <group position={[0, 0.455, -0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <Box at={[0, -0.12, -0.012]} size={[0.13, 0.24, 0.02]} surf={{c: "#1d1b1e"}} ink={false} />
          <CanvasPlane at={[0, 0, 0.0]} w={0.115} h={0.225} draw={drawCall(rej)} res={256} />
        </group>
      )}
      {sorry ? null : <Fx kind="lines" at={[0, 0.6, -0.6]} size={0.25} k={rej > 0 ? 0 : (t * 3) % 1} />}
    </Stage>
  );
};

// 11 Nunda mulai sesuatu | yang sebenarnya | kita pengen banget.
const S11: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const stopAt = cueAt(1) + 6;
  const x = lerp(-0.3, 0.3, prog(f, 0, stopAt, (v) => v));
  const walking = f < stopAt;
  return (
    <Stage look="kartun" light="dalam" cam={f < cueAt(2) ? [cam([-0.2, 1.6, 4.0], [0.2, 1.15, -1.0], 0, undefined, 44), cam([0.1, 1.5, 3.4], [0.45, 1.05, -1.2], cueAt(2) - 1, "io")] : [cam([0.8, 1.15, 0.2], [1.25, 0.7, -2.2], cueAt(2), undefined, 40), cam([0.85, 1.1, -0.1], [1.25, 0.7, -2.2], len, "out", 40)]}>
      <Kamar t={t} />
      <Toon who={T2} x={x} z={-0.3} pose={walking ? P.walk(t, 1) : {...P.idle(t, 2), lookX: 0.9, lookY: -0.2}} expr={walking ? "tired" : "sad"} facing={1} opacity={f < cueAt(2) ? 1 : 0} />
    </Stage>
  );
};

// 12 Sibuk mempersiapkan masa depan, | sampai lupa | kalau kita bahkan | belum tentu sampai ke sana.
const S12: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const x = lerp(-3.2, 1.6, prog(f, 0, len, (v) => v));
  const high = f >= cueAt(2);
  return (
    <Stage look="kartun" light="senja" sun={[8, 2, -10]} fog sky={["#3a2a4a", "#ffb07a"]} cam={high ? [cam([x - 3.0, 4.2, 6.8], [x + 0.7, 0.2, 0], cueAt(2), undefined, 46), cam([x - 2.6, 3.8, 6.0], [x + 0.9, 0.2, 0], len, "io", 46)] : [cam([x - 0.2, 1.4, 4.2], [x + 0.35, 1.05, 0], 0, undefined, 42), cam([x - 0.2, 1.4, 4.0], [x + 0.35, 1.05, 0], cueAt(2) - 1, "lin")]}>
      <JalanPutus />
      <SunDisc at={[14, 3.5, -30]} size={5} c="#ffe0a0" />
      <Toon who={T2} x={x} z={0.2} pose={P.walk(t, 1)} expr={high ? "determined" : "happy"} item="bag" facing={1} />
    </Stage>
  );
};

// 13 Makanya ada satu filosofi | dari zaman Romawi: | Memento Mori.
const S13: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const close = f >= cueAt(2);
  return (
    <Stage look="kartun" light="kenangan" cam={close ? [cam([0.0, 2.1, 3.6], [0.0, 2.15, -0.6], cueAt(2), undefined, 42), cam([0.0, 2.1, 3.3], [0.0, 2.15, -0.6], len, "out", 42)] : [cam([0.0, 1.6, 7.8], [0.0, 1.5, -0.6], 0, undefined, 44), cam([0.0, 1.7, 6.8], [0.0, 1.6, -0.6], cueAt(2) - 1, "io")]}>
      <Romawi />
      <Toon who={JENDERAL} x={-0.2} z={-0.45} y={0.5} pose={close ? P.idle(t, 11) : P.wave(t, 11)} expr={close ? "think" : "smug"} />
      <Toon who={PELAYAN} x={0.2} z={-0.75} y={0.5} h={1.9} pose={{...P.talk(t, 12), lean: -10, lookX: -0.8}} expr="neutral" />
      {close ? null : (
        <>
          <Toon who={RAKYAT[0]} x={-0.6} z={0.9} pose={P.cheer(t, 13)} expr="joy" />
          <Toon who={RAKYAT[1]} x={0.0} z={1.2} pose={P.cheer(t, 14)} expr="joy" />
          <Toon who={RAKYAT[2]} x={0.5} z={1.0} pose={P.cheer(t, 15)} expr="happy" />
        </>
      )}
      <Label3D text="Memento Mori" at={[0.0, 2.95, -0.5]} size={0.18} k={close ? pop(f, cueAt(2) + 4) : 0} bg="#5a3a22" />
    </Stage>
  );
};

// 14 Ingat, | bahwa suatu hari nanti | kita akan mati.
const S14: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const out = cueAt(2) + 14;
  const h = lerp(0.34, 0.07, prog(f, 0, out, (v) => v));
  const on = f < out ? 1 : 0;
  return (
    <Stage look="kartun" light="malam" exposure={0.85} cam={[cam([0.05, 1.08, 1.25], [-0.02, 0.88, -0.6], 0, undefined, 34), cam([0.02, 1.02, 1.0], [-0.02, 0.86, -0.6], len, "io", 32)]}>
      <Room w={5} d={4} h={2.6} sides="" wall={{c: "#3a3448", tex: "plaster", tile: 2}} floor={{c: "#3a2e26", tex: "planks", tile: 1}} />
      <Table at={[0, 0, -0.6]} w={1.2} d={0.7} surf={WOOD} />
      <Lilin at={[-0.17, 0.78, -0.55]} h={h} on={on} t={t} />
      <JamPasir at={[0.19, 0.78, -0.62]} s={0.26} k={lerp(0.6, 0.05, f / Math.max(1, len))} t={t} />
      <Fx kind="smoke" at={[-0.17, 0.95 + prog(f, out, out + 40) * 0.35, -0.55]} size={0.22} k={f >= out ? prog(f, out, out + 45) : 0} color="#a8a0b0" />
      <Lamp at={[1.2, 1.6, -1.2]} kind="bulb" power={0.6} glow={0} on={0.3} color="#8aa0ff" />
    </Stage>
  );
};

// 15 Bukan supaya kita takut hidup, | tapi supaya kita nggak lupa | cara menghargainya.
const S15: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const close = f >= cueAt(2);
  return (
    <Stage look="kartun" light="senja" sun={[4, 1.5, -8]} sky={["#4a5a8a", "#ffc890"]} cam={close ? [closeB(cueAt(2), 3.3), closeB(len, 3.1, "out")] : [twoShot(0, 5.2), twoShot(cueAt(2) - 1, 4.7, "io")]}>
      <Atap pagi={0.3 + 0.4 * (f / Math.max(1, len))} />
      <Toon who={T1} x={AX} z={0} y={SEAT} pose={{...P.sit(t, 1), ...P.talk(t, 1), liftL: 0.9, liftR: 0.9, legL: [10, 0], legR: [10, 0], lookX: 0.6}} expr="happy" item="cup" shadow={false} opacity={close ? 0 : 1} />
      <Toon who={T2} x={BX} z={0} y={SEAT} pose={{...P.sit(t, 2), armR: [40, 70], lookY: close ? -0.5 : 0, lookX: close ? 0 : -0.6}} expr={close ? "happy" : "neutral"} item="phone" shadow={false} />
    </Stage>
  );
};

// 16 Karena mungkin | masalah terbesar kita | bukan takut mati...
const S16: React.FC = () => {
  const {f, t} = useFT();
  const {len} = useScene();
  return (
    <Stage look="kartun" light="senja" sun={[4, 1.8, -8]} sky={["#4a5a8a", "#ffc890"]} cam={[cam([0.3, 3.4, 7.2], [0.1, 1.1, -0.8], 0, undefined, 44), cam([0.25, 3.9, 8.4], [0.1, 1.2, -0.8], len, "io", 44)]}>
      <Atap pagi={0.7 + 0.1 * (f / Math.max(1, len))} />
      <Toon who={T1} x={AX} z={0} y={SEAT} pose={{...P.sit(t, 1), ...P.talk(t, 1), liftL: 0.9, liftR: 0.9, legL: [10, 0], legR: [10, 0], lookX: 0.5}} expr="neutral" item="cup" shadow={false} />
      <Toon who={T2} x={BX} z={0} y={SEAT} pose={{...P.sit(t, 2), lookY: 0.4}} expr="think" item="phone" shadow={false} />
    </Stage>
  );
};

// 17 Tapi terlalu yakin | kalau besok | pasti masih ada.
const S17: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const up = f >= cueAt(1);
  const screen = f >= cueAt(2);
  return (
    <Stage look="kartun" light="senja" sun={[4, 2.4, -8]} sky={["#5a7ab0", "#ffd8a0"]} cam={screen ? [cam([0.3, 1.95, 0.95], [0.3, 1.8, 0], cueAt(2), undefined, 34), cam([0.3, 1.95, 0.8], [0.3, 1.8, 0], len, "out", 32)] : [twoShot(0, 5.0), cam([0.1, 1.7, 4.2], [0.08, 1.45, 0], cueAt(2) - 1, "io", 44)]}>
      <Atap pagi={0.85 + 0.15 * (f / Math.max(1, len))} />
      <Toon who={T1} x={AX} z={0} y={SEAT} pose={{...P.sit(t, 1), lookX: 0.7, lookY: up ? 0.3 : 0}} expr="happy" item="cup" shadow={false} opacity={screen ? 0 : 1} />
      <Toon who={T2} x={up ? 0.3 : BX} z={0.05} y={up ? 0 : SEAT} pose={up ? {...P.idle(t, 2), armR: [160, 150], lookX: -0.4} : {...P.sit(t, 2), armR: [40, 70], lookY: -0.5}} expr={up ? "happy" : "think"} item="phone" shadow={!up ? false : true} opacity={screen ? 0 : 1} />
      {screen ? (
        <group position={[0.3, 1.8, 0.0]}>
          <Box at={[0, -0.13, -0.02]} size={[0.15, 0.27, 0.02]} surf={{c: "#1d1b1e"}} ink={false} />
          <CanvasPlane at={[0, 0, 0]} w={0.13} h={0.25} draw={drawCall(0, true)} res={256} />
        </group>
      ) : null}
    </Stage>
  );
};

const KINDS: TransitionKind[] = ["cut", "cut", "fade", "cut", "fade", "whip", "fade", "cut", "cut", "whip", "whip", "fade", "fade", "fade", "cut", "cut"];

export const MementoMori: React.FC<{narration?: string}> = ({narration}) => (
  <Film
    scenes={SCENES}
    cues={CUES}
    kinds={KINDS}
    narration={narration}
    render={(i) => [<S1 key={0} />, <S2 key={1} />, <S3 key={2} />, <S4 key={3} />, <S5 key={4} />, <S6 key={5} />, <S7 key={6} />, <S8 key={7} />, <S9 key={8} />, <S10 key={9} />, <S11 key={10} />, <S12 key={11} />, <S13 key={12} />, <S14 key={13} />, <S15 key={14} />, <S16 key={15} />, <S17 key={16} />][i]}
  />
);
