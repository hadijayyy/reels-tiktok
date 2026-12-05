import React from "react";
import * as THREE from "three";
import {TransitionKind, useSceneFrame} from "../camera/Transitions";
import {lerp, prog} from "../motion/ease";
import {Film, pop, useScene} from "../story/StoryKit";
import {Ball, Box, Bush, CAST, Chair, Crate, Cyl, Fx, Ground, House, Label3D, Lamp, P, Pole, Room, Shelf, Stage, Table, Toon, Tree, Who, Window, Surf, useStage, V3, rnd} from "../cartoon";
import {CUES, FRAMES, SCENES} from "./btcpovTiming";

/*
 * "Bitcoin jatuh, tapi tiga orang ini melihat hal yang berbeda" (naskah dari user, gaya kartun 3D, 17 adegan).
 * Naskah dan sumber: scripts/narasi/btcpov.txt, scripts/narasi/btcpov-copy.md.
 */

export const BTCPOV_FRAMES = FRAMES;

const useFT = () => {
  const f = useSceneFrame();
  return {f, t: f / 30};
};

type Ease = "io" | "cut" | "out" | "in" | "lin";
const cam = (pos: V3, at: V3, f: number, ease?: Ease, fov?: number) => ({f, pos, at, ...(ease ? {ease} : {}), ...(fov ? {fov} : {})});

/* ---------- cast ---------- */

const TRADER: Who = {...CAST.pemuda, name: "Trader", hair: "spiky", glasses: true, shirt: "#2f8f6a", seed: 31};
const INVESTOR: Who = {...CAST.bapak, name: "Investor", seed: 32};
const PEMULA: Who = {...CAST.pemudi, name: "Pemula", shirt: "#f2b33d", seed: 33};
const FIGURAN: Who[] = [
  {...CAST.pemuda, name: "F1", shirt: "#c44d3c", seed: 41},
  {...CAST.pemudi, name: "F2", seed: 42},
  {...CAST.hijabi, name: "F3", seed: 43},
  {...CAST.bos, name: "F4", seed: 44},
  {...CAST.pemuda, name: "F5", hair: "curly", shirt: "#7a5ab0", seed: 45},
  {...CAST.ilmuwan, name: "F6", seed: 46},
];

const GOLD: Surf = {c: "#f2b33d"};

/* ---------- the price screen ---------- */

type Chart = {mode: "red" | "green"; k: number; cross?: number; lit?: number};

/** A price chart: green climbs, red climbs a little then crashes. k = how much of it is drawn (0..1). */
const drawChart = (g: CanvasRenderingContext2D, W: number, H: number, c: Chart, t: number) => {
  const red = c.mode === "red";
  g.fillStyle = red ? "#1a0f16" : "#0f2236";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = red ? "rgba(255,120,120,0.12)" : "rgba(120,190,255,0.14)";
  g.lineWidth = 2;
  for (let x = 0; x < W; x += W / 10) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y < H; y += H / 6) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  const n = 80;
  const yAt = (u: number) => {
    const wig = Math.sin(u * 37) * 0.025 + Math.sin(u * 13 + 1) * 0.03;
    if (!red) return 0.8 - 0.62 * u + wig;
    const crash = u < 0.45 ? 0 : Math.min(1, (u - 0.45) / 0.3);
    return 0.3 - 0.06 * u + 0.58 * crash * crash * (3 - 2 * crash) + wig;
  };
  const m = Math.max(1, Math.round(n * Math.min(1, c.k)));
  g.strokeStyle = red ? "#ff4d4d" : "#4ee08a";
  g.lineWidth = Math.max(6, W / 70);
  g.lineJoin = "round";
  g.beginPath();
  for (let i = 0; i <= m; i++) {
    const u = i / n;
    const x = W * (0.04 + 0.92 * u);
    const y = H * yAt(u);
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.stroke();
  // blinking head of the line
  const u = m / n;
  g.fillStyle = red ? "#ff4d4d" : "#4ee08a";
  g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 10);
  g.beginPath();
  g.arc(W * (0.04 + 0.92 * u), H * yAt(u), W / 45, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  const x = c.cross ?? 0;
  if (x > 0) {
    g.strokeStyle = "#ff2d2d";
    g.lineWidth = W / 14;
    g.lineCap = "round";
    const a = W * 0.18;
    const b = H * 0.18;
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(a + (W - 2 * a) * Math.min(1, x * 2), b + (H - 2 * b) * Math.min(1, x * 2));
    g.stroke();
    if (x > 0.5) {
      const y = (x - 0.5) * 2;
      g.beginPath();
      g.moveTo(W - a, b);
      g.lineTo(W - a - (W - 2 * a) * y, b + (H - 2 * b) * y);
      g.stroke();
    }
  }
  const lit = c.lit ?? 1;
  if (lit < 1) {
    g.fillStyle = `rgba(4,8,14,${1 - lit})`;
    g.fillRect(0, 0, W, H);
  }
};

/** A framed screen facing +z. `at` = bottom centre of the frame. post = height of a stand under it. */
const Screen: React.FC<{at: V3; w: number; h: number; chart: Chart; post?: number; frame?: string; light?: number}> = ({at, w, h, chart, post = 0, frame = "#2b2d36", light = 1.6}) => {
  const st = useStage();
  const {cv, tex, mat} = React.useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 384;
    cv.height = Math.round((384 * h) / w);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({map: tex, toneMapped: false});
    return {cv, tex, mat};
  }, [w, h]);
  const body = (
    <>
      {post > 0 ? <Pole from={[0, -post, -0.04]} to={[0, 0, -0.04]} r={Math.max(0.02, w * 0.03)} surf={{c: frame}} /> : null}
      <Box at={[0, 0, -0.06]} size={[w + 0.08, h + 0.08, 0.06]} surf={{c: frame}} />
    </>
  );
  if (st.probe !== null) return <group position={at}>{body}</group>;
  drawChart(cv.getContext("2d")!, cv.width, cv.height, chart, st.t);
  tex.needsUpdate = true;
  const col = chart.mode === "red" ? "#ff5a5a" : "#5ae08a";
  return (
    <group position={at}>
      {body}
      <mesh position={[0, 0.04 + h / 2, 0.002]} material={mat}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {light > 0 ? <pointLight position={[0, h / 2, Math.max(0.5, w * 0.5)]} color={col} intensity={light * (chart.lit ?? 1)} distance={Math.max(2.5, w * 2.5)} decay={1.4} /> : null}
    </group>
  );
};

/* ---------- props ---------- */

/** A stack of gold coins on a surface. fall 0..1 topples it into a scattered heap. */
const CoinStack: React.FC<{at: V3; n: number; fall?: number}> = ({at, n, fall = 0}) => {
  const coins = [];
  for (let i = 0; i < n; i++) {
    const sx = (rnd(7, i) - 0.5) * 0.7 * fall;
    const sz = (rnd(8, i) - 0.5) * 0.35 * fall;
    const y = lerp(i * 0.026, (i % 3) * 0.02, fall);
    coins.push(<Cyl key={i} at={[sx, y, sz]} r={0.075} h={0.024} surf={GOLD} rot={[fall * (rnd(9, i) - 0.5) * 60, 0, fall * (rnd(10, i) - 0.5) * 60]} seg={16} ink={i % 2 === 0} />);
  }
  return <group position={at}>{coins}</group>;
};

/** A big lever on a floor box. pull 0..1 swings it toward the camera. */
const Lever: React.FC<{at: V3; pull: number}> = ({at, pull}) => (
  <group position={at}>
    <Box at={[0, 0, 0]} size={[0.4, 0.35, 0.35]} surf={{c: "#4a4f5a"}} />
    <Box at={[0, 0.35, 0]} size={[0.08, 0.02, 0.3]} surf={{c: "#1a1b20"}} ink={false} />
    <group position={[0, 0.35, 0]} rotation={[lerp(-0.7, 0.75, pull), 0, 0]}>
      <Pole from={[0, 0, 0]} to={[0, 0.75, 0]} r={0.03} surf={{c: "#c9ced6"}} />
      <Ball at={[0, 0.78, 0]} r={0.08} surf={{c: "#d83a32"}} />
    </group>
  </group>
);

/** A big standing coin facing the camera. */
const BigCoin: React.FC<{at: V3; r?: number; spin?: number}> = ({at, r = 0.45, spin = 0}) => (
  <group position={[at[0], at[1] + r, at[2]]} rotation={[0, spin, 0]}>
    <Cyl at={[0, 0, -0.05]} r={r} h={0.1} surf={GOLD} rot={[90, 0, 0]} seg={32} />
    <Cyl at={[0, 0, 0.05]} r={r * 0.78} h={0.012} surf={{c: "#e0a02a"}} rot={[90, 0, 0]} seg={32} ink={false} />
    <Box at={[-0.05 * r * 2, -0.36 * r, 0.06]} size={[0.12 * r, 0.72 * r, 0.02]} surf={{c: "#fff2c4"}} ink={false} />
    <Cyl at={[0.02 * r, 0.17 * r, 0.06]} r={0.2 * r} h={0.02} surf={{c: "#fff2c4"}} rot={[90, 0, 0]} seg={20} ink={false} />
    <Cyl at={[0.04 * r, -0.17 * r, 0.06]} r={0.22 * r} h={0.02} surf={{c: "#fff2c4"}} rot={[90, 0, 0]} seg={20} ink={false} />
  </group>
);

/** Brown roots spreading from a trunk base into the ground. */
const Roots: React.FC<{at: V3}> = ({at}) => (
  <group position={at}>
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const l = 0.55 + rnd(3, i) * 0.35;
      return <Pole key={i} from={[0, 0.12, 0]} to={[Math.cos(a) * l, -0.02, Math.sin(a) * l]} r={0.055} surf={{c: "#6a4528"}} />;
    })}
  </group>
);

/** Leaves drifting down from a canopy at `at` (canopy centre), k = time in seconds, n leaves. */
const Leaves: React.FC<{at: V3; k: number; n?: number; on?: number}> = ({at, k, n = 9, on = 1}) => {
  if (on <= 0) return null;
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = (k * 0.35 + rnd(4, i)) % 1;
    const x = at[0] + (rnd(5, i) - 0.5) * 1.6 + Math.sin(k * 2 + i) * 0.15;
    const z = at[2] + (rnd(6, i) - 0.5) * 0.8 + 0.4;
    const y = lerp(at[1] - 0.6, 0.03, u);
    out.push(<Ball key={i} at={[x, y, z]} r={0.05} sy={0.35} surf={{c: i % 3 === 0 ? "#d9822a" : i % 3 === 1 ? "#e0b23a" : "#7aa83a"}} ink={false} />);
  }
  return <group>{out}</group>;
};

/** A spotlight pool on the floor plus a hanging lamp. on 0..1. */
const Spot: React.FC<{x: number; z: number; on: number}> = ({x, z, on}) => (
  <group>
    <Pole from={[x, 3.4, z - 0.3]} to={[x, 2.7, z - 0.3]} r={0.015} surf={{c: "#2b2d36"}} />
    <Cyl at={[x, 2.55, z - 0.3]} r={0.08} r2={0.16} h={0.16} surf={{c: "#2b2d36"}} />
    <Lamp at={[x, 2.5, z - 0.1]} kind="bulb" power={2.2 * on + 0.01} glow={0.4 * on} on={Math.max(0.02, on)} color="#fff1c4" />
    {on > 0.05 ? <Cyl at={[x, 0.006, z]} r={0.55} h={0.004} surf={{c: "#fff1c4", glow: 0.5 * on}} ink={false} /> : null}
  </group>
);

/* ---------- sets ---------- */

const BIG: {at: V3; w: number; h: number} = {at: [0, 1.7, -4.2], w: 3.4, h: 2.0};

/** Night city square with a billboard screen at the back. */
const Kota: React.FC<{chart: Chart; dim?: number}> = ({chart, dim = 1}) => (
  <group>
    <Ground surf={{c: "#4a4b54", tex: "cobble", tile: 1.2}} />
    <Screen at={BIG.at} w={BIG.w} h={BIG.h} chart={chart} post={1.7} light={3} />
    <Box at={[-1.0, 0, -4.3]} size={[0.12, 1.7, 0.12]} surf={{c: "#2b2d36"}} />
    <Box at={[1.0, 0, -4.3]} size={[0.12, 1.7, 0.12]} surf={{c: "#2b2d36"}} />
    <House at={[-4.4, 0, -6]} w={3.6} d={3} h={3.4} lit wall={{c: "#7a7f9a", tex: "plaster", tile: 2}} roof={{c: "#3a3d52", tex: "roof", tile: 1.2}} />
    <House at={[4.4, 0, -6]} w={3.6} d={3} h={3.0} lit wall={{c: "#9a7f7a", tex: "plaster", tile: 2}} roof={{c: "#4a3a3a", tex: "roof", tile: 1.2}} />
    <Box at={[0, 0, -8]} size={[16, 5.5, 0.4]} surf={{c: "#3a3d52", tex: "brick", tile: 1.6}} />
    <Pole from={[-2.2, 0, -1.6]} to={[-2.2, 2.6, -1.6]} r={0.05} surf={{c: "#4a4a52"}} />
    <Lamp at={[-2.2, 2.68, -1.6]} kind="bulb" power={4 * dim} glow={0.7} color="#ffd890" />
    <Bush at={[2.4, 0, -2.6]} s={0.8} />
  </group>
);

/** The trader's room at night: desk with three monitors, a lever, a coin stack. Desk top y 0.78 at z -0.6. */
const KamarTrader: React.FC<{chart: Chart; coins: number; fall?: number; pull: number}> = ({chart, coins, fall = 0, pull}) => (
  <group>
    <Room w={7} d={5} h={3.0} sides="L" wall={{c: "#3a4060", tex: "plaster", tile: 2}} floor={{c: "#5a4a3e", tex: "planks", tile: 1.2}} skirting="#2b2d36" />
    <Table at={[0.1, 0, -0.75]} w={1.7} d={0.7} surf={{c: "#2b2d36"}} />
    <Screen at={[0.1, 0.92, -0.95]} w={0.7} h={0.42} chart={chart} post={0.14} light={1.4} />
    <Screen at={[-0.62, 0.92, -0.85]} w={0.55} h={0.36} chart={chart} post={0.14} light={0} />
    <Screen at={[0.82, 0.92, -0.85]} w={0.55} h={0.36} chart={chart} post={0.14} light={0} />
    <CoinStack at={[-0.4, 0.78, -0.5]} n={coins} fall={fall} />
    <Lever at={[0.85, 0, -0.2]} pull={pull} />
    <Window at={[-1.8, 1.0, -2.4]} w={1.1} h={1.2} glass="#2a3560" glow={0.25} />
    <Shelf at={[2.2, 0, -2.2]} w={1.0} h={1.8} seed={8} />
    <Chair at={[-0.6, 0, 0.1]} rot={20} surf={{c: "#2b2d36"}} />
  </group>
);

/** A row of trader desks receding to the right, each with a screen; screens turn red one by one. */
const Lantai: React.FC<{reds: number[]}> = ({reds}) => (
  <group>
    <Room w={14} d={9} h={3.4} at={[1.5, 0, -1.5]} sides="" wall={{c: "#3a4060", tex: "plaster", tile: 2}} floor={{c: "#4a4f5a", tex: "tiles", tile: 1}} skirting="#2b2d36" />
    {reds.map((r, i) => {
      const x = -0.2 + i * 0.5;
      const z = -0.4 - i * 1.0;
      return (
        <group key={i}>
          <Table at={[x, 0, z]} w={0.95} d={0.55} surf={{c: "#2b2d36"}} />
          <Screen at={[x, 0.9, z - 0.12]} w={0.6} h={0.38} chart={{mode: r > 0 ? "red" : "green", k: 1, cross: r}} post={0.12} light={0.8} />
        </group>
      );
    })}
  </group>
);

/** Evening terrace: house behind, the tree he planted, a small table with tea. Tree at x 0.95, z -0.9. */
const Teras: React.FC<{leaves: number; t: number}> = ({leaves, t}) => (
  <group>
    <Ground surf={{c: "#7cb05a", tex: "grass", tile: 2}} />
    <Box at={[-0.6, -0.04, -1.2]} size={[4.2, 0.08, 2.4]} surf={{c: "#c99a5e", tex: "planks", tile: 1.2}} cast={false} />
    <House at={[-0.6, 0, -3.6]} w={4.4} d={2.4} h={2.6} lit wall={{c: "#f2d6a8", tex: "plaster", tile: 2}} />
    <Tree at={[0.95, 0, -0.9]} s={0.85} seed={5} />
    <Roots at={[0.95, 0, -0.9]} />
    <Leaves at={[0.95, 1.9, -0.9]} k={t} on={leaves} />
    <Table at={[-0.95, 0, -0.5]} w={0.6} d={0.5} h={0.6} />
    <Cyl at={[-0.85, 0.6, -0.45]} r={0.05} h={0.09} surf={{c: "#f4f2ec"}} />
    <Chair at={[-1.5, 0, -0.9]} rot={30} />
    <Bush at={[2.3, 0, -2.4]} s={0.8} />
  </group>
);

/** Park: path, bench, trees. */
const Taman: React.FC = () => (
  <group>
    <Ground surf={{c: "#7cb05a", tex: "grass", tile: 2}} />
    <Box at={[0, -0.03, -1]} size={[1.6, 0.05, 12]} surf={{c: "#c9b48a", tex: "dirt", tile: 1}} cast={false} />
    <Box at={[-1.4, 0.42, -1.4]} size={[1.3, 0.06, 0.4]} surf={{c: "#9a6a3e", tex: "planks", tile: 0.6}} />
    <Box at={[-1.4, 0.48, -1.62]} size={[1.3, 0.4, 0.05]} surf={{c: "#9a6a3e", tex: "planks", tile: 0.6}} />
    <Box at={[-1.95, 0, -1.4]} size={[0.06, 0.42, 0.36]} surf={{c: "#2b2d36"}} />
    <Box at={[-0.85, 0, -1.4]} size={[0.06, 0.42, 0.36]} surf={{c: "#2b2d36"}} />
    <Tree at={[-2.2, 0, -3.2]} s={0.95} seed={2} />
    <Tree at={[2.3, 0, -4]} s={1.1} seed={7} />
    <Bush at={[1.5, 0, -1.8]} s={0.7} />
    <Bush at={[-3, 0, -1.2]} s={0.6} />
  </group>
);

/** Stairs going down to the right, into the dark. `steps` = how many steps exist (fractional pops the last in). */
const Tangga: React.FC<{steps: number}> = ({steps}) => {
  const out = [];
  for (let i = 0; i < Math.ceil(steps); i++) {
    const k = Math.min(1, steps - i);
    out.push(<Box key={i} at={[0.55 + i * 0.5, -0.28 * (i + 1) - 0.6 * (1 - k), -0.2 - i * 0.18]} size={[0.5, 0.28, 1.2]} surf={{c: i % 2 ? "#8a5a5a" : "#9a6a6a", tex: "stone", tile: 0.6}} />);
  }
  return (
    <group>
      <Box at={[-0.6, -0.3, -0.2]} size={[1.8, 0.3, 1.6]} surf={{c: "#9a9aa8", tex: "stone", tile: 0.6}} />
      {out}
      <Pole from={[-1.3, 0, -0.8]} to={[-1.3, 2.4, -0.8]} r={0.04} surf={{c: "#4a4a52"}} />
      <Lamp at={[-1.3, 2.48, -0.8]} kind="bulb" power={3.5} glow={0.6} color="#ffe6a8" />
    </group>
  );
};

/* ---------- scenes ---------- */

// trio positions in the city square
const TX = -0.78;
const IX = -0.26;
const PX = 0.25;

// 1 Bitcoin turun 16% | dalam sehari.
const S1: React.FC = () => {
  const {f} = useFT();
  const {len, cueAt} = useScene();
  const crash = prog(f, 0, cueAt(1) + 6, (v) => v);
  return (
    <Stage look="kartun" light="malam" shake={[[cueAt(0) + 20, 0.4]]} cam={[cam([0.0, 1.6, 2.4], [0, 2.55, -4.2], 0, undefined, 46), cam([0.0, 1.7, 1.2], [0, 2.6, -4.2], len, "out", 40)]}>
      <Kota chart={{mode: "red", k: 0.35 + 0.65 * crash}} />
      <Label3D text="-16%" at={[-0.15, 3.1, -3.9]} size={0.36} k={pop(f, cueAt(0) + 18)} bg="#d83a32" />
    </Stage>
  );
};

// 2 Tapi lucunya, ada tiga orang | yang melihat angka merah yang sama, | dan punya tiga reaksi | yang sangat berbeda.
const S2: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c3 = cueAt(3);
  const react = f >= c3;
  return (
    <Stage look="kartun" light="malam" cam={[cam([-0.2, 2.0, 7.2], [-0.24, 1.45, -0.8], 0), cam([-0.22, 1.8, 6.5], [-0.24, 1.25, -0.4], len, "io")]}>
      <Kota chart={{mode: "red", k: 1}} />
      <Toon who={TRADER} x={TX} z={0.1} pose={react ? P.scared(t, 31) : {...P.idle(t, 31), lookY: -0.7}} expr={react ? "scared" : "nervous"} />
      <Toon who={INVESTOR} x={IX} z={-0.15} pose={react ? P.crossed(t, 32) : {...P.idle(t, 32), lookY: -0.7}} expr={react ? "smug" : "neutral"} />
      <Toon who={PEMULA} x={PX} z={0.1} pose={react ? P.think(t, 33) : {...P.idle(t, 33), lookY: -0.7}} expr={react ? "think" : "neutral"} />
      <Fx kind="exclaim" at={[TX, 2.05, 0.1]} size={0.36} k={pop(f, c3)} />
      <Fx kind="question" at={[PX + 0.05, 2.05, 0.1]} size={0.36} k={pop(f, c3 + 6)} />
    </Stage>
  );
};

// 3 Orang pertama adalah seorang trader. | Dia menggunakan leverage | untuk memperbesar keuntungan.
const S3: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const pull = prog(f, c1, c1 + 8);
  const coins = Math.round(lerp(4, 22, prog(f, c1 + 6, cueAt(2) + 24)));
  return (
    <Stage look="kartun" light="malam" cam={[cam([0.1, 1.55, 3.9], [0.1, 1.15, -0.6], 0), cam([0.2, 1.45, 3.3], [0.2, 1.05, -0.5], c1, "io"), cam([0.2, 1.4, 3.0], [0.2, 1.05, -0.5], len)]}>
      <KamarTrader chart={{mode: "green", k: 0.6 + 0.4 * prog(f, c1, len)}} coins={coins} pull={pull} />
      <Toon who={TRADER} x={0.3} z={-0.05} pose={f < c1 ? P.talk(t, 31) : f < c1 + 10 ? {...P.idle(t, 31), armR: [70, 20], lean: 8} : P.cheer(t, 31)} expr={f < c1 ? "smug" : "joy"} />
      <Fx kind="spark" at={[-0.4, 1.35, -0.5]} size={0.5} k={prog(f, cueAt(2), cueAt(2) + 16)} />
    </Stage>
  );
};

// 4 Kemarin dia merasa | sudah membaca arah pasar | dengan benar.
const S4: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="kenangan" cam={[cam([-0.3, 1.5, 3.2], [-0.05, 1.2, -0.6], 0), cam([-0.2, 1.45, 2.7], [0.0, 1.2, -0.6], len)]}>
      <KamarTrader chart={{mode: "green", k: 0.4 + 0.6 * prog(f, 0, len)}} coins={22} pull={1} />
      <Toon who={TRADER} x={-0.2} z={-0.1} pose={f < cueAt(2) ? {...P.point(t, 31), lookX: 0.9} : P.crossed(t, 31)} expr={f < cueAt(2) ? "determined" : "smug"} />
      <Fx kind="star" at={[0.15, 1.95, -0.1]} size={0.25} k={pop(f, cueAt(2))} />
    </Stage>
  );
};

// 5 Hari ini, bukan cuma keuntungannya yang hilang. | Posisi trading-nya | bahkan ditutup paksa.
const S5: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c2 = cueAt(2);
  return (
    <Stage look="kartun" light="malam" shake={[[c2 + 2, 0.7]]} cam={[cam([0.0, 1.5, 3.5], [0.0, 1.15, -0.6], 0), cam([0.0, 1.45, 3.1], [0.0, 1.15, -0.6], c2, "io"), cam([-0.1, 1.45, 2.8], [-0.12, 1.15, -0.6], c2 + 6, "out", 38), cam([-0.1, 1.45, 2.7], [-0.12, 1.15, -0.6], len, "out", 38)]}>
      <KamarTrader chart={{mode: "red", k: 0.3 + 0.7 * prog(f, 0, cueAt(1)), cross: prog(f, c2, c2 + 10)}} coins={22} fall={prog(f, cueAt(0) + 10, cueAt(0) + 24)} pull={1} />
      <Toon who={TRADER} x={-0.2} z={-0.1} pose={f < c2 ? {...P.idle(t, 31), lookX: 0.8} : P.facepalm(t, 31)} expr={f < c2 ? "nervous" : "sad"} />
      <Fx kind="bang" at={[0.1, 1.4, -0.7]} size={0.9} k={prog(f, c2, c2 + 12)} />
    </Stage>
  );
};

// 6 Dalam satu hari, | sekitar US$1,8 miliar | posisi long Bitcoin dilikuidasi.
const S6: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c0 = cueAt(0);
  const reds = FIGURAN.map((_, i) => prog(f, c0 + 8 + i * 9, c0 + 18 + i * 9));
  return (
    <Stage look="kartun" light="malam" cam={[cam([-1.1, 2.3, 3.6], [0.0, 1.0, -2.2], 0), cam([-0.9, 2.6, 4.1], [0.05, 0.9, -2.4], len, "io")]}>
      <Lantai reds={reds} />
      {FIGURAN.map((w, i) => {
        const x = -0.2 + i * 0.5 - 0.62;
        const z = -0.4 - i * 1.0;
        const r = reds[i];
        return <Toon key={i} who={w} x={x} z={z} pose={r < 0.5 ? P.idle(t, 41 + i) : P.slump(t, 41 + i)} expr={r < 0.5 ? "neutral" : "sad"} />;
      })}
      <Label3D text="US$1,8 miliar" at={[-0.2, 2.3, -1.4]} size={0.22} k={pop(f, cueAt(1) + 4)} bg="#d83a32" />
    </Stage>
  );
};

// 7 Orang kedua adalah investor jangka panjang. | Dia sudah memegang Bitcoin | selama beberapa tahun.
const S7: React.FC = () => {
  const {f, t} = useFT();
  const {len} = useScene();
  return (
    <Stage look="kartun" light="senja" cam={[cam([-0.1, 1.8, 5.0], [0.1, 1.3, -0.6], 0), cam([-0.05, 1.6, 4.0], [0.05, 1.2, -0.6], len)]}>
      <Teras leaves={0} t={t} />
      <Toon who={INVESTOR} x={-0.3} z={0.0} pose={P.hold(t, 32)} item="cup" expr="happy" />
      <Fx kind="glow" at={[0.95, 1.6, -0.9]} size={1.2} k={0.15 + 0.05 * Math.sin(f / 9)} color="#ffd890" />
    </Stage>
  );
};

// 8 Ketika melihat harga jatuh, | dia tidak langsung berpikir untuk menjual. | Justru dia bertanya:
const S8: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  return (
    <Stage look="kartun" light="senja" cam={[cam([-0.15, 1.55, 3.0], [-0.15, 1.35, -0.3], 0), cam([-0.1, 1.5, 2.6], [-0.15, 1.35, -0.3], len)]}>
      <Teras leaves={0} t={t} />
      <Toon who={INVESTOR} x={-0.2} z={0.0} pose={f < c1 ? {...P.hold(t, 32), lookY: 0.7} : f < c2 ? P.idle(t, 32) : P.think(t, 32)} item={f < c1 ? "phone" : "none"} expr={f < c1 ? "nervous" : f < c2 ? "neutral" : "think"} />
      <Fx kind="question" at={[0.15, 2.0, 0.0]} size={0.36} k={pop(f, c2 + 4)} />
    </Stage>
  );
};

// 9 "Apakah alasan gue membeli Bitcoin | masih berlaku?"
const S9: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="senja" cam={[cam([0.0, 1.6, 3.8], [0.05, 1.3, -0.5], 0), cam([0.75, 0.6, 1.6], [0.95, 0.2, -0.9], cueAt(1), "cut"), cam([0.75, 0.55, 1.4], [0.95, 0.2, -0.9], len)]}>
      <Teras leaves={0} t={t} />
      <Toon who={INVESTOR} x={-0.2} z={0.0} pose={{...P.think(t, 32), lookX: 0.8, lookY: 0.3}} expr="think" />
      <Fx kind="glow" at={[0.95, 0.15, -0.9]} size={1.4} k={0.35 * prog(f, cueAt(1), cueAt(1) + 12)} color="#ffe6a8" />
    </Stage>
  );
};

// 10 Karena buat dia, | harga turun bukan otomatis berarti | fundamentalnya berubah.
const S10: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="senja" cam={[cam([0.1, 1.7, 4.6], [0.2, 1.2, -0.6], 0), cam([0.05, 1.6, 4.0], [0.15, 1.2, -0.6], len)]}>
      <Teras leaves={1} t={t} />
      <Toon who={INVESTOR} x={-0.2} z={0.0} pose={f < cueAt(2) ? P.talk(t, 32) : P.hold(t, 32)} item={f < cueAt(2) ? "none" : "cup"} expr={f < cueAt(2) ? "neutral" : "happy"} />
    </Stage>
  );
};

// 11 Orang ketiga | bahkan belum pernah membeli Bitcoin.
const S11: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="siang" cam={[cam([0.2, 1.9, 5.0], [-0.1, 1.2, -0.8], 0), cam([0.1, 1.6, 3.9], [-0.1, 1.2, -0.6], len)]}>
      <Taman />
      <Toon who={PEMULA} x={-0.2} z={-0.2} pose={f < cueAt(1) ? P.wave(t, 33) : {...P.hold(t, 33), lookY: 0.6}} item={f < cueAt(1) ? "none" : "phone"} expr="happy" />
    </Stage>
  );
};

// 12 Dia melihat harga sekitar | US$44.700 | dan berpikir: | "Wah, ini kesempatan masuk."
const S12: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c3 = cueAt(3);
  return (
    <Stage look="kartun" light="siang" cam={[cam([0.1, 1.6, 3.4], [-0.1, 1.35, -0.4], 0), cam([0.05, 1.55, 2.6], [-0.1, 1.4, -0.4], c3, "io"), cam([0.05, 1.55, 2.3], [-0.1, 1.4, -0.4], len, "out")]}>
      <Taman />
      <Toon who={PEMULA} x={-0.1} z={-0.2} pose={f < c3 ? {...P.hold(t, 33), lookY: 0.6} : P.cheer(t, 33)} item={f < c3 ? "phone" : "none"} expr={f < c3 ? "think" : "joy"} />
      <Label3D text="US$44.700" at={[-0.1, 2.02, -0.2]} size={0.14} k={pop(f, cueAt(1))} bg="#f2b33d" color="#21181f" />
      <Fx kind="star" at={[0.25, 1.85, -0.1]} size={0.25} k={pop(f, c3 + 4)} />
    </Stage>
  );
};

// 13 Tapi kemudian dia sadar satu hal. | Kalau harga sudah turun 16%, | siapa yang menjamin besok | nggak turun 16% lagi?
const S13: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c3 = cueAt(3);
  const steps = 2 + 2 * prog(f, c1, c1 + 12) + 3 * prog(f, c3, c3 + 18);
  return (
    <Stage look="kartun" light="malam" sky={["#0b0d18", "#1a1d33"]} cam={[cam([0.5, 1.2, 4.0], [0.5, 0.55, -0.4], 0), cam([0.6, 1.3, 4.5], [0.6, 0.35, -0.4], len, "io")]}>
      <Tangga steps={steps} />
      <Toon who={PEMULA} x={0.05} z={-0.1} pose={f < c1 ? P.think(t, 33) : f < c3 ? {...P.idle(t, 33), lookX: 0.8, lookY: 0.7} : P.scared(t, 33)} expr={f < c1 ? "think" : f < c3 ? "nervous" : "scared"} />
      <Fx kind="question" at={[0.4, 2.0, -0.1]} size={0.36} k={pop(f, c3 + 6)} />
    </Stage>
  );
};

// 14 Tiga orang. | Satu aset. | Satu kejadian.
const S14: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  const drop = prog(f, c1, c1 + 8);
  return (
    <Stage look="kartun" light="malam" shake={[[c1 + 8, 0.3]]} cam={[cam([-0.22, 1.7, 6.5], [-0.24, 1.3, -0.6], 0), cam([-0.22, 1.8, 7.0], [-0.24, 1.4, -1.0], len, "io")]}>
      <Kota chart={{mode: "red", k: 1, lit: f < c2 ? 0.25 : prog(f, c2, c2 + 6)}} />
      <Toon who={TRADER} x={TX} z={0.1} pose={P.idle(t, 31)} expr="nervous" />
      <Toon who={INVESTOR} x={IX} z={-0.15} pose={P.idle(t, 32)} expr="neutral" />
      <Toon who={PEMULA} x={PX} z={0.1} pose={P.idle(t, 33)} expr="neutral" />
      {drop > 0 ? <BigCoin at={[-0.24, lerp(2.5, 0, drop * drop), 0.8]} r={0.3} spin={(1 - drop) * 6} /> : null}
    </Stage>
  );
};

// 15 Tapi yang membedakan mereka | bukan seberapa pintar membaca grafik, | melainkan seberapa besar risiko | yang sanggup mereka tanggung.
const S15: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  const d = (o: number) => prog(f, c2 + o, c2 + o + 8);
  const dT = d(0);
  const dI = d(5);
  const dP = d(10);
  return (
    <Stage look="kartun" light="malam" shake={[[c2 + 8, 0.45]]} cam={[cam([-0.22, 1.8, 6.6], [-0.24, 1.45, -0.6], 0), cam([-0.22, 1.9, 7.0], [-0.24, 1.5, -0.6], len, "io")]}>
      <Kota chart={{mode: "red", k: 1}} />
      <Toon who={TRADER} x={TX} z={0.1} pose={f < c1 ? P.talk(t, 31, 0) : dT < 1 ? {...P.idle(t, 31), lookY: -0.7} : {...P.slump(t, 31), squash: 0.82}} expr={dT < 1 ? "think" : "tired"} />
      <Toon who={INVESTOR} x={IX} z={-0.15} pose={dI < 1 ? {...P.idle(t, 32), lookY: -0.7} : P.lift(t, 32)} expr={dI < 1 ? "think" : "determined"} />
      <Toon who={PEMULA} x={PX} z={0.1} pose={dP < 1 ? {...P.idle(t, 33), lookY: -0.7} : P.lift(t, 33)} expr={dP < 1 ? "think" : "nervous"} />
      {dT > 0 ? <Crate at={[TX, lerp(3.2, 1.25, dT), 0.12]} s={0.62} /> : null}
      {dI > 0 ? <Crate at={[IX, lerp(3.4, 1.85, dI), -0.13]} s={0.42} /> : null}
      {dP > 0 ? <Crate at={[PX, lerp(3.2, 1.82, dP), 0.12]} s={0.24} /> : null}
      <Fx kind="burst" at={[TX, 1.4, 0.2]} size={0.7} k={prog(f, c2 + 8, c2 + 20)} />
    </Stage>
  );
};

// 16 Jadi, saat Bitcoin jatuh, | lo sebenarnya ada di posisi yang mana?
const S16: React.FC = () => {
  const {t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="malam" cam={[cam([-0.22, 1.7, 6.4], [-0.24, 1.3, -0.4], 0), cam([-0.3, 5.6, 4.6], [-0.3, 0.6, -0.2], cueAt(1) + 10, "io"), cam([-0.3, 5.8, 4.4], [-0.3, 0.6, -0.2], len)]}>
      <Kota chart={{mode: "red", k: 1}} dim={0.5} />
      <Spot x={TX} z={0.1} on={1} />
      <Spot x={IX} z={-0.15} on={1} />
      <Spot x={PX} z={0.1} on={1} />
      <Toon who={TRADER} x={TX} z={0.1} pose={{...P.idle(t, 31), lookY: -0.8}} expr="sad" />
      <Toon who={INVESTOR} x={IX} z={-0.15} pose={{...P.idle(t, 32), lookY: -0.8}} expr="neutral" />
      <Toon who={PEMULA} x={PX} z={0.1} pose={{...P.idle(t, 33), lookY: -0.8}} expr="think" />
    </Stage>
  );
};

// 17 Orang yang terpaksa menjual? | Orang yang masih percaya? | Atau orang yang sedang | menunggu kesempatan?
const S17: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  const who = f < c1 ? 0 : f < c2 ? 1 : 2;
  const on = (i: number) => (who === i ? 1 : 0.08);
  const end = len - 24;
  const all = f >= end;
  return (
    <Stage
      look="kartun"
      light="malam"
      cam={[cam([-0.28, 1.6, 5.9], [-0.28, 1.35, -0.2], 0), cam([-0.28, 1.6, 5.6], [-0.28, 1.35, -0.2], c1 - 1), cam([-0.25, 1.6, 5.8], [-0.25, 1.35, -0.3], c1, "cut"), cam([-0.25, 1.6, 5.5], [-0.25, 1.35, -0.3], c2 - 1), cam([-0.16, 1.6, 5.6], [-0.16, 1.35, -0.2], c2, "cut"), cam([-0.16, 1.6, 5.3], [-0.16, 1.35, -0.2], end - 1), cam([-0.22, 1.9, 6.8], [-0.24, 1.4, -0.4], end, "cut")]}
    >
      <Kota chart={{mode: "red", k: 1, lit: 0.4}} dim={0.25} />
      <Spot x={TX} z={0.1} on={all ? 1 : on(0)} />
      <Spot x={IX} z={-0.15} on={all ? 1 : on(1)} />
      <Spot x={PX} z={0.1} on={all ? 1 : on(2)} />
      <Toon who={TRADER} x={TX} z={0.1} pose={who === 0 ? P.slump(t, 31) : P.idle(t, 31)} expr="sad" />
      <Toon who={INVESTOR} x={IX} z={-0.15} pose={who === 1 ? P.crossed(t, 32) : P.idle(t, 32)} expr={who === 1 ? "smug" : "neutral"} />
      <Toon who={PEMULA} x={PX} z={0.1} pose={who === 2 ? P.think(t, 33) : P.idle(t, 33)} expr={who === 2 ? "think" : "neutral"} />
    </Stage>
  );
};

const RENDER = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17];
const KINDS: TransitionKind[] = ["cut", "whip", "fade", "fade", "cut", "whip", "cut", "cut", "cut", "whip", "cut", "fade", "whip", "cut", "cut", "cut"];

export const BitcoinTigaPov: React.FC<{narration?: string}> = ({narration}) => (
  <Film scenes={SCENES} cues={CUES} kinds={KINDS} narration={narration} render={(i) => React.createElement(RENDER[i])} />
);
