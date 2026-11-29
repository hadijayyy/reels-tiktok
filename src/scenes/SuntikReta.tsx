import React from "react";
import * as THREE from "three";
import {TransitionKind, useSceneFrame} from "../camera/Transitions";
import {lerp, prog} from "../motion/ease";
import {Film, pop, useScene} from "../story/StoryKit";
import {Ball, Bed, Box, Bush, CAST, Chair, Crate, Cyl, Fx, Ground, Label3D, Lamp, P, Pole, Room, Shelf, Stage, Table, Toon, Who, Window, Surf, useStage, V3, canvasTex, fontReady, Barrel} from "../cartoon";
import {CUES, FRAMES, SCENES} from "./retaTiming";

/*
 * "Suntik Reta: labelnya bilang bukan untuk manusia" (formula A, gaya kartun 3D, 12 adegan).
 * Naskah dan sumber: scripts/narasi/reta.txt, scripts/narasi/reta-copy.md.
 */

export const RETA_FRAMES = FRAMES;

const useFT = () => {
  const f = useSceneFrame();
  return {f, t: f / 30};
};

const cam = (pos: V3, at: V3, f: number, ease?: "io" | "cut" | "out" | "in" | "lin", fov?: number) => ({f, pos, at, ...(ease ? {ease} : {}), ...(fov ? {fov} : {})});

/* ---------- cast ---------- */

const SITI: Who = {...CAST.hijabi, name: "Siti"};
const PENJUAL: Who = {...CAST.pemuda, name: "Penjual", shirt: "#2b2d36", pants: "#1d1f26", hat: "cap", hatColor: "#15161b", moustache: "#1d1b1e", seed: 11};
const DOKTER: Who = {...CAST.ilmuwan, name: "Dokter", hair: "short", hairColor: "#3a2a1e", glasses: false, tie: undefined, stetho: true, skin: "#eab48a"};
const ILMUWAN: Who = {...CAST.ilmuwan, name: "Peneliti", seed: 4};
const PESERTA: Who = {...CAST.bapak, name: "Peserta", belly: 0.9};
const PEMBELI1: Who = {...CAST.pemudi, name: "Pembeli 1", seed: 21};
const PEMBELI2: Who = {...CAST.pemuda, name: "Pembeli 2", shirt: "#3f7fc4", seed: 22};

/* ---------- props ---------- */

type LabelKind = "none" | "riset" | "reta";

const vialLabel = (kind: LabelKind) =>
  canvasTex(`vial|${kind}|${fontReady()}`, 256, 200, (g, w, h) => {
    g.fillStyle = "#f6f3ea";
    g.fillRect(0, 0, w, h);
    if (kind === "reta") {
      g.fillStyle = "#3f7fc4";
      g.fillRect(0, 0, w, 52);
      g.fillStyle = "#ffffff";
      g.font = "800 40px Inter, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("RT-10", w / 2, 28);
      g.fillStyle = "#21181f";
      g.font = "700 30px Inter, sans-serif";
      g.fillText("10 mg", w / 2, 100);
      g.fillStyle = "#7a7f88";
      for (let i = 0; i < 3; i++) g.fillRect(30, 135 + i * 18, w - 60, 7);
      return;
    }
    if (kind === "riset") {
      g.fillStyle = "#d83a32";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffffff";
      g.font = "900 34px Inter, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("RESEARCH", w / 2, 44);
      g.fillText("ONLY", w / 2, 82);
      g.fillRect(24, 106, w - 48, 4);
      g.font = "800 25px Inter, sans-serif";
      g.fillText("NOT FOR", w / 2, 136);
      g.fillText("HUMAN USE", w / 2, 168);
    }
  }, false);

/** A small injection vial standing on `at`. s = scale (1 = 5 cm tall). sticker 0..1 grows the red label in. */
const Vial: React.FC<{at: V3; s?: number; label?: LabelKind; sticker?: number; liquid?: string; tilt?: number}> = ({at, s = 1, label = "reta", sticker = 1, liquid = "#cfe9f7", tilt = 0}) => {
  const st = useStage();
  const r = 0.022 * s;
  const h = 0.055 * s;
  const lw = 0.036 * s;
  const lh = 0.028 * s;
  return (
    <group position={at} rotation={[0, 0, (tilt * Math.PI) / 180]}>
      <Cyl at={[0, 0, 0]} r={r} h={h} surf={{c: "#e9f6fb"}} seg={20} />
      <Cyl at={[0, 0.004 * s, 0]} r={r * 0.92} h={h * 0.62} surf={{c: liquid}} seg={20} ink={false} />
      <Cyl at={[0, h, 0]} r={r * 0.55} h={0.008 * s} surf={{c: "#d8dce0"}} seg={16} />
      <Cyl at={[0, h + 0.008 * s, 0]} r={r * 0.82} h={0.012 * s} surf={{c: label === "riset" ? "#d83a32" : "#e88a2a"}} seg={16} />
      {st.probe === null && label !== "none" ? (
        <>
          <mesh position={[0, h * 0.45, r + 0.0015 * s]}>
            <planeGeometry args={[lw * 1.06, lh * 1.06]} />
            <meshBasicMaterial map={vialLabel("reta")} toneMapped={false} />
          </mesh>
          {label === "riset" && sticker > 0 ? (
            <mesh position={[0, h * 0.45, r + 0.003 * s]} scale={[sticker, sticker, 1]} rotation={[0, 0, (1 - sticker) * 0.6]}>
              <planeGeometry args={[lw * 1.1, lh * 1.1]} />
              <meshBasicMaterial map={vialLabel("riset")} toneMapped={false} />
            </mesh>
          ) : null}
        </>
      ) : null}
    </group>
  );
};

/** An opened cardboard parcel on a table top. */
const Parcel: React.FC<{at: V3; open: number}> = ({at, open}) => {
  const card: Surf = {c: "#c49a62", tex: "paper", tile: 0.3};
  const a = open * 110;
  return (
    <group position={at}>
      <Box at={[0, 0, 0]} size={[0.3, 0.16, 0.24]} surf={card} />
      <Box at={[0, 0.155, 0]} size={[0.27, 0.01, 0.21]} surf={{c: "#5a4630"}} ink={false} />
      <group position={[0, 0.16, 0.12]} rotation={[(a * Math.PI) / 180, 0, 0]}>
        <Box at={[0, 0, -0.06]} size={[0.3, 0.01, 0.12]} surf={card} />
      </group>
      <group position={[0, 0.16, -0.12]} rotation={[(-a * Math.PI) / 180, 0, 0]}>
        <Box at={[0, 0, 0.06]} size={[0.3, 0.01, 0.12]} surf={card} />
      </group>
    </group>
  );
};

/** An open suitcase lined with vials (the "pasar gelap" stall). open 0..1 lifts the lid. */
const Suitcase: React.FC<{at: V3; open: number}> = ({at, open}) => {
  const shell: Surf = {c: "#2e2f38"};
  const a = -open * 100;
  return (
    <group position={at}>
      <Box at={[0, 0, 0]} size={[0.8, 0.12, 0.5]} surf={shell} />
      <Box at={[0, 0.115, 0]} size={[0.74, 0.01, 0.44]} surf={{c: "#5a2f3a", tex: "cloth", tile: 0.3}} ink={false} />
      {open > 0.4
        ? Array.from({length: 10}, (_, i) => <Vial key={i} at={[-0.3 + (i % 5) * 0.15, 0.12, i < 5 ? -0.09 : 0.1]} s={1.5} />)
        : null}
      <group position={[0, 0.12, -0.25]} rotation={[(a * Math.PI) / 180, 0, 0]}>
        <Box at={[0, 0, 0.25]} size={[0.8, 0.05, 0.5]} surf={shell} />
        <Box at={[0, 0.05, 0.25]} size={[0.74, 0.006, 0.44]} surf={{c: "#5a2f3a", tex: "cloth", tile: 0.3}} ink={false} />
      </group>
    </group>
  );
};

/** A bathroom-style scale with a dial whose needle turns by `needle` degrees. */
const Scale: React.FC<{at: V3; needle: number}> = ({at, needle}) => (
  <group position={at}>
    <Box at={[0, 0, 0]} size={[0.62, 0.1, 0.46]} surf={{c: "#e8ecef"}} />
    <Box at={[0, 0.1, 0]} size={[0.56, 0.02, 0.4]} surf={{c: "#2a2d36"}} ink={false} />
    <Cyl at={[0, 0.12, 0.14]} r={0.1} h={0.02} surf={{c: "#f4f2ec"}} />
    <Box at={[0, 0.14, 0.14]} size={[0.012, 0.008, 0.08]} surf={{c: "#c44d3c"}} rot={needle} ink={false} />
  </group>
);

/** A globe on a stand; `cross` 0..1 pops a red X in front of it. */
const Globe: React.FC<{at: V3; spin: number; cross: number}> = ({at, spin, cross}) => {
  const land: Surf = {c: "#5aa34a"};
  const R = 0.42;
  const patches: [number, number, number][] = [[0.4, 0.3, 0.16], [1.6, -0.1, 0.2], [2.6, 0.5, 0.13], [3.7, -0.35, 0.18], [4.8, 0.15, 0.15], [5.6, -0.6, 0.12]];
  return (
    <group position={at}>
      <Cyl at={[0, 0, 0]} r={0.16} r2={0.05} h={0.1} surf={{c: "#7a4a2a"}} />
      <Pole from={[0, 0.1, 0]} to={[0, 0.25, 0]} r={0.025} surf={{c: "#7a4a2a"}} />
      <group position={[0, 0.25 + R, 0]} rotation={[0, spin, 0.4]}>
        <Ball at={[0, 0, 0]} r={R} surf={{c: "#3f8fc4"}} seg={28} />
        {patches.map(([lon, lat, s], i) => (
          <Ball key={i} at={[R * 0.93 * Math.cos(lat) * Math.sin(lon), R * 0.93 * Math.sin(lat), R * 0.93 * Math.cos(lat) * Math.cos(lon)]} r={s} sy={0.55} surf={land} ink={false} />
        ))}
      </group>
      {cross > 0 ? (
        <group position={[0, 0.25 + R, R + 0.12]} scale={[cross, cross, cross]}>
          <Pole from={[-0.42, -0.42, 0]} to={[0.42, 0.42, 0]} r={0.06} surf={{c: "#d83a32"}} />
          <Pole from={[-0.42, 0.42, 0]} to={[0.42, -0.42, 0]} r={0.06} surf={{c: "#d83a32"}} />
        </group>
      ) : null}
    </group>
  );
};

/** A plate with food on the table top. */
const Plate: React.FC<{at: V3; full?: number}> = ({at, full = 1}) => (
  <group position={at}>
    <Cyl at={[0, 0, 0]} r={0.16} r2={0.19} h={0.03} surf={{c: "#f4f2ec"}} seg={24} />
    {full > 0 ? (
      <>
        <Ball at={[-0.04, 0.06, 0]} r={0.08 * full} sy={0.7} surf={{c: "#f6f1e2"}} />
        <Ball at={[0.08, 0.05, 0.03]} r={0.05 * full} sy={0.8} surf={{c: "#b0602a"}} />
        <Ball at={[0.05, 0.05, -0.07]} r={0.04 * full} sy={0.8} surf={{c: "#5aa34a"}} />
      </>
    ) : null}
  </group>
);

/** A trash bin standing on the floor. */
const Bin: React.FC<{at: V3}> = ({at}) => (
  <group position={at}>
    <Cyl at={[0, 0, 0]} r={0.17} r2={0.21} h={0.42} surf={{c: "#5aa38a"}} />
    <Cyl at={[0, 0.41, 0]} r={0.19} h={0.012} surf={{c: "#2b2d36"}} ink={false} />
  </group>
);

/** A small car with a bonnet that opens (`hood` 0..1) on an empty engine bay. */
const Car: React.FC<{at: V3; hood: number; c?: string; rot?: number}> = ({at, hood, c = "#c44d3c", rot = 0}) => {
  const body: Surf = {c};
  const tyre: Surf = {c: "#25252b"};
  const a = -hood * 70;
  return (
    <group position={at} rotation={[0, (rot * Math.PI) / 180, 0]}>
      <Box at={[0, 0.22, 0]} size={[1.0, 0.42, 2.2]} surf={body} />
      <Box at={[0, 0.64, -0.25]} size={[0.92, 0.42, 1.1]} surf={body} />
      <Box at={[0, 0.69, 0.31]} size={[0.84, 0.32, 0.02]} surf={{c: "#a9dcf3", glow: 0.15}} ink={false} />
      <Box at={[0, 0.5, 0.75]} size={[0.86, 0.15, 0.6]} surf={{c: "#1a1b20"}} ink={false} />
      <Box at={[0.47, 0.7, -0.25]} size={[0.02, 0.28, 0.9]} surf={{c: "#a9dcf3", glow: 0.15}} ink={false} />
      <Box at={[-0.47, 0.7, -0.25]} size={[0.02, 0.28, 0.9]} surf={{c: "#a9dcf3", glow: 0.15}} ink={false} />
      {[[-0.5, 0.75], [0.5, 0.75], [-0.5, -0.75], [0.5, -0.75]].map(([x, z]) => (
        <Cyl key={`${x}${z}`} at={[x + (x > 0 ? -0.06 : 0.06), 0.24, z]} r={0.24} h={0.14} surf={tyre} rot={[0, 0, 90]} />
      ))}
      <Box at={[-0.3, 0.38, 1.1]} size={[0.2, 0.1, 0.02]} surf={{c: "#fff3c4", glow: 0.5}} ink={false} />
      <Box at={[0.3, 0.38, 1.1]} size={[0.2, 0.1, 0.02]} surf={{c: "#fff3c4", glow: 0.5}} ink={false} />
      <group position={[0, 0.64, 0.3]} rotation={[(a * Math.PI) / 180, 0, 0]}>
        <Box at={[0, 0, 0.4]} size={[0.98, 0.04, 0.8]} surf={body} />
      </group>
    </group>
  );
};

/* ---------- the lab analyser screen ---------- */

type Trace = {lit: number; scan: number; empty: number; big: number};

const drawTrace = (g: CanvasRenderingContext2D, W: number, H: number, s: Trace, t: number) => {
  g.fillStyle = "#0f2236";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(120,190,255,0.14)";
  g.lineWidth = 2;
  for (let x = 0; x < W; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y < H; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  const base = H * 0.82;
  const slotX = W * 0.25;
  const bigX = W * 0.55;
  // dashed slot where retatrutide should be
  if (s.empty > 0) {
    g.globalAlpha = s.empty;
    g.setLineDash([14, 10]);
    g.strokeStyle = "#ffd24a";
    g.lineWidth = 5;
    g.strokeRect(slotX - 50, H * 0.22, 100, base - H * 0.22);
    g.setLineDash([]);
    g.fillStyle = "#ffd24a";
    g.font = "800 30px Inter, sans-serif";
    g.textAlign = "center";
    g.fillText("RT", slotX, H * 0.18);
    g.globalAlpha = 1;
  }
  // the trace, drawn left to right up to `scan`
  const n = 160;
  g.strokeStyle = "#7fe0a8";
  g.lineWidth = 6;
  g.beginPath();
  for (let i = 0; i <= n * s.scan; i++) {
    const x = (i / n) * W;
    const noise = Math.sin(i * 1.7 + t * 3) * 3 + Math.sin(i * 0.53) * 4;
    const peak = s.big * (base - H * 0.12) * Math.exp(-((x - bigX) ** 2) / (2 * 26 ** 2));
    const y = base - 8 - noise - peak;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.stroke();
  g.fillStyle = "rgba(255,255,255,0.5)";
  g.fillRect(0, base, W, 3);
  if (s.lit < 1) {
    g.fillStyle = `rgba(4,8,14,${1 - s.lit})`;
    g.fillRect(0, 0, W, H);
  }
};

/** The analyser on the bench: a box with a screen facing +z. `at` = bottom centre on the bench. */
const Analyser: React.FC<{at: V3; trace: Trace}> = ({at, trace}) => {
  const st = useStage();
  const w = 0.9;
  const h = 0.62;
  const {cv, tex, mat} = React.useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = Math.round((512 * h) / w);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({map: tex, toneMapped: false});
    return {cv, tex, mat};
  }, []);
  const body = (
    <>
      <Box at={[0, 0, -0.1]} size={[w + 0.16, h + 0.2, 0.36]} surf={{c: "#e8ecef"}} />
      <Box at={[0.36, 0.0, 0.08]} size={[0.14, 0.06, 0.04]} surf={{c: "#5aa38a"}} ink={false} />
    </>
  );
  if (st.probe !== null) return <group position={at}>{body}</group>;
  drawTrace(cv.getContext("2d")!, cv.width, cv.height, trace, st.t);
  tex.needsUpdate = true;
  return (
    <group position={at}>
      {body}
      <mesh position={[0, 0.1 + h / 2, 0.082]} material={mat}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {trace.lit > 0.3 ? <pointLight position={[0, 0.5, 0.6]} color="#9ec8ff" intensity={trace.lit * 1.5} distance={2.5} decay={1.5} /> : null}
    </group>
  );
};

/* ---------- sets ---------- */

const KAMAR_WALL: Surf = {c: "#f0d9c4", tex: "plaster", tile: 2};

/** Siti's room: desk with a lamp, bed, shelf, window. Desk top at y 0.78, centred at x 0, z 0. */
const Kamar: React.FC<{night?: boolean}> = ({night = true}) => (
  <group>
    <Room w={7} d={5} h={3.0} sides="L" wall={KAMAR_WALL} floor={{c: "#b98a5a", tex: "planks", tile: 1.2}} skirting="#8a5a32" />
    <Table at={[0, 0, 0]} w={1.3} d={0.7} />
    <Pole from={[0.48, 0.78, -0.2]} to={[0.48, 1.25, -0.2]} r={0.015} surf={{c: "#2b2d36"}} />
    <Lamp at={[0.48, 1.28, -0.2]} kind="bulb" power={night ? 3.5 : 1.5} glow={0.5} />
    <Window at={[-1.6, 1.0, -2.4]} w={1.1} h={1.2} glass={night ? "#3a4a7a" : "#ffc98a"} glow={night ? 0.2 : 1} />
    <Shelf at={[1.7, 0, -2.2]} w={1.2} h={1.8} />
    <Bed at={[-2.4, 0, -1.2]} blanket="#d77a9a" />
    <Chair at={[-0.9, 0, 0.6]} rot={40} surf={{c: "#5aa38a"}} />
  </group>
);

const KLINIK_WALL: Surf = {c: "#e2eef0", tex: "plaster", tile: 2};

const Klinik: React.FC<{sunset?: boolean}> = ({sunset}) => (
  <group>
    <Room w={7} d={5} h={3.2} sides="L" wall={KLINIK_WALL} floor={{c: "#cfd8dc", tex: "tiles", tile: 1.2}} skirting="#7a8a90" />
    <Window at={[-1.5, 1.1, -2.4]} w={1.1} h={1.2} glass={sunset ? "#ffc98a" : "#a9dcf3"} />
    <Box at={[1.6, 0, -2.0]} size={[0.9, 1.6, 0.6]} surf={{c: "#f2f4f5"}} />
    <Box at={[1.6, 1.6, -2.0]} size={[0.5, 0.25, 0.3]} surf={{c: "#c44d3c"}} />
    <Bush at={[-2.9, 0, -1.8]} s={0.7} />
    <Chair at={[2.3, 0, -0.6]} rot={-30} surf={{c: "#5aa38a"}} />
    <Pole from={[2.8, 0, -1.6]} to={[2.8, 2.2, -1.6]} r={0.02} surf={{c: "#2b2d36"}} />
    <Lamp at={[2.8, 2.25, -1.6]} kind="bulb" power={2} glow={0.4} />
  </group>
);

/** Night alley with a crate stall lit by one bulb. The crate top is at y 0.7, centred at x 0.3, z -0.2. */
const Gang: React.FC = () => (
  <group>
    <Ground surf={{c: "#5a5a62", tex: "cobble", tile: 1.2}} />
    <Box at={[-2.0, 0, -1.0]} size={[0.3, 3.2, 8]} surf={{c: "#8a6a5a", tex: "brick", tile: 1.2}} />
    <Box at={[0, 0, -3.0]} size={[5, 3.2, 0.3]} surf={{c: "#7a6a6a", tex: "brick", tile: 1.2}} />
    <Box at={[2.6, 0, -1.0]} size={[0.3, 3.2, 8]} surf={{c: "#7a5a4a", tex: "brick", tile: 1.2}} />
    <Crate at={[0.3, 0, -0.2]} s={0.7} />
    <Barrel at={[-1.4, 0, -2.2]} s={0.8} />
    <Crate at={[1.9, 0, -2.3]} s={0.6} rot={20} />
    <Box at={[-1.85, 2.2, -1.2]} size={[0.25, 0.04, 0.12]} surf={{c: "#2b2d36"}} />
    <Lamp at={[-1.6, 2.15, -1.2]} kind="bulb" power={5} glow={0.8} color="#ffd890" />
    <Box at={[0.8, 2.3, -2.84]} size={[0.9, 0.5, 0.04]} surf={{c: "#3a4a7a", glow: 0.25}} ink={false} />
  </group>
);

/** A lab with a bench (top at y 0.9, x -0.2..1.4, z -1.4) and a hospital bed corner far right at x 5. */
const Lab: React.FC<{trace: Trace}> = ({trace}) => (
  <group>
    <Room w={14} d={5} h={3.2} at={[2.5, 0, 0]} sides="" wall={{c: "#e6eef2", tex: "tiles", tile: 0.6}} floor={{c: "#d4dce0", tex: "tiles", tile: 1}} skirting="#7a8a90" />
    <Box at={[0.6, 0, -1.6]} size={[3.2, 0.9, 0.8]} surf={{c: "#f2f4f5"}} />
    <Box at={[0.6, 0.9, -1.6]} size={[3.24, 0.04, 0.84]} surf={{c: "#2b2d36"}} />
    <Analyser at={[0.55, 0.94, -1.55]} trace={trace} />
    {[1.3, 1.45, 1.6].map((x, i) => (
      <Vial key={x} at={[x, 0.94, -1.35]} s={2} label="none" liquid={["#f6d36b", "#9ad0f5", "#e79a9a"][i]} />
    ))}
    <Shelf at={[-1.6, 0, -2.2]} w={1.2} h={1.9} seed={6} />
    {/* hospital corner */}
    <Bed at={[5.2, 0, -1.0]} blanket="#9ad0f5" />
    <Pole from={[6.0, 0, -1.5]} to={[6.0, 1.9, -1.5]} r={0.02} surf={{c: "#9aa3ad"}} />
    <Box at={[6.0, 1.75, -1.5]} size={[0.16, 0.24, 0.06]} surf={{c: "#cfe9f7"}} />
    <Window at={[5.2, 1.1, -2.4]} w={1.0} h={1.1} glass="#3a4a7a" glow={0.2} />
    <Lamp at={[4.3, 2.4, -2.3]} kind="bulb" power={2.5} glow={0.4} />
    <Box at={[4.3, 2.45, -2.42]} size={[0.06, 0.06, 0.16]} surf={{c: "#2b2d36"}} />
  </group>
);

/** Night car park: asphalt, bay lines, a lamp post. */
const Parkir: React.FC<{hood: number}> = ({hood}) => (
  <group>
    <Ground surf={{c: "#3a3b42", tex: "plain"}} />
    {[-2.4, -0.2, 2.0].map((x) => (
      <Box key={x} at={[x, 0, -1.0]} size={[0.06, 0.005, 3.4]} surf={{c: "#e8e4d8"}} ink={false} cast={false} />
    ))}
    <Car at={[0.9, 0, -1.3]} hood={hood} rot={-90} />
    <Car at={[-2.9, 0, -2.0]} hood={0} rot={90} c="#3f7fc4" />
    <Box at={[0, 0, -4.5]} size={[12, 2.6, 0.3]} surf={{c: "#6a6a72", tex: "brick", tile: 1.4}} />
    <Pole from={[-1.2, 0, -0.6]} to={[-1.2, 3.0, -0.6]} r={0.05} surf={{c: "#4a4a52"}} />
    <Pole from={[-1.2, 3.0, -0.6]} to={[-0.7, 3.0, -0.6]} r={0.04} surf={{c: "#4a4a52"}} />
    <Lamp at={[-0.7, 2.92, -0.6]} kind="bulb" power={6} glow={0.9} color="#ffd890" />
    <Bush at={[3.2, 0, -3.8]} s={0.9} />
  </group>
);

/* ---------- scenes ---------- */

// 1 Suntik diet paling viral minggu ini | labelnya sendiri bilang: | bukan untuk manusia.
const S1: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  const lift = prog(f, c1 - 10, c1 + 6);
  return (
    <Stage
      look="kartun"
      light="dalam"
      cam={[
        cam([0.25, 1.45, 3.4], [0.0, 1.2, -0.3], 0),
        cam([0.18, 1.35, 2.7], [0.02, 1.05, -0.2], c2 - 2, "io"),
        cam([0.18, 0.95, 0.78], [0.16, 0.85, 0.12], c2, "cut", 34),
        cam([0.17, 0.94, 0.62], [0.16, 0.85, 0.12], len, "out", 30),
      ]}
    >
      <Kamar />
      <Parcel at={[-0.28, 0.78, 0.05]} open={prog(f, 4, 22)} />
      <Vial at={[0.16, 0.78 + lift * 0.0, 0.12]} s={2.4} label="riset" />
      {f < c2 ? <Toon who={SITI} x={-0.15} z={-0.55} pose={f < c1 ? {...P.hold(t, 3), lookY: 0.6} : {...P.point(t, 3), lookX: 0.6, lookY: 0.7}} expr={f < c1 ? "happy" : "shock"} /> : null}
      <Fx kind="exclaim" at={[0.3, 1.95, -0.5]} size={0.4} k={f < c2 ? pop(f, c1 + 4) : 0} />
    </Stage>
  );
};

// 2 Namanya retatrutide, | orang menyebutnya Reta. | Sekarang lagi diburu di pasar gelap.
const S2: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c2 = cueAt(2);
  const open = prog(f, 0, 14);
  const w1 = lerp(-0.7, -0.45, prog(f, c2 - 6, c2 + 24, (v) => v));
  const w2 = lerp(-0.92, -0.8, prog(f, c2, c2 + 24, (v) => v));
  return (
    <Stage look="kartun" light="malam" hand={0.03} cam={[cam([0.05, 1.7, 5.0], [-0.05, 1.1, -0.3], 0), cam([0.1, 1.6, 4.5], [-0.05, 1.05, -0.3], c2, "io"), cam([-0.05, 1.85, 5.6], [-0.1, 1.0, -0.3], len, "io")]}>
      <Gang />
      <Suitcase at={[0.3, 0.7, -0.15]} open={open} />
      <Toon who={PENJUAL} x={0.3} z={-0.75} pose={f < c2 ? P.talk(t, 11) : {...P.idle(t, 11), armL: [60, 30], armR: [70, 20]}} expr="smug" />
      <Toon who={PEMBELI1} x={w1} z={-0.35} facing={1} pose={w1 < -0.46 ? P.walk(t, 0.5) : P.idle(t, 21)} expr="happy" />
      <Toon who={PEMBELI2} x={w2} z={-1.25} facing={1} pose={w2 < -0.81 ? P.walk(t, 0.5) : P.idle(t, 22)} expr="neutral" />
      <Fx kind="glow" at={[0.3, 0.9, -0.15]} size={0.9} k={open * 0.35} color="#9ec8ff" />
    </Stage>
  );
};

// 3 Kenapa diburu? | Di uji klinis, dosis tertingginya | memangkas bobot dua puluh empat persen.
const S3: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c2 = cueAt(2);
  const k = prog(f, c2, c2 + 24);
  const belly = 1 - Math.round(k * 4) * 0.25;
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.3, 1.35, 4.1], [-0.05, 1.05, 0], 0), cam([0.15, 1.3, 3.6], [-0.05, 1.05, 0], len)]}>
      <Klinik />
      <Scale at={[0.15, 0, 0.15]} needle={lerp(40, -30, k) + Math.sin(t * 9) * (1 - k) * 3} />
      <Toon who={{...PESERTA, belly}} x={0.15} z={0.1} y={0.12} pose={f < c2 ? {...P.idle(t, 2), lookY: 0.8} : P.cheer(t, 2)} expr={f < c2 ? "nervous" : "joy"} shadow={false} />
      <Label3D text="-24%" at={[-0.48, 1.6, 0.1]} size={0.2} k={pop(f, c2 + 10)} bg="#5aa38a" />
    </Stage>
  );
};

// 4 Obat ini meniru tiga hormon sekaligus, | salah satunya hormon yang bikin kenyang.
const S4: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const ORBS = ["#5ab0e8", "#f2c236", "#b07ad8"];
  const fly = prog(f, c1, c1 + 12);
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.2, 1.5, 3.3], [-0.05, 1.25, -0.3], 0), cam([0.1, 1.45, 2.8], [-0.05, 1.2, -0.3], len)]}>
      <Kamar />
      <Plate at={[-0.12, 0.78, 0.05]} full={1} />
      {ORBS.map((c, i) => {
        const a = t * 2.2 + (i * Math.PI * 2) / 3;
        const appear = pop(f, 6 + i * 8);
        const target = i === 1;
        const ox = -0.15 + Math.cos(a) * 0.55;
        const oy = 1.95 + Math.sin(a * 1.3) * 0.08;
        const oz = -0.55 + Math.sin(a) * 0.3;
        const x = target ? lerp(ox, -0.15, fly) : ox;
        const y = target ? lerp(oy, 1.15, fly) : oy;
        const z = target ? lerp(oz, -0.45, fly) : oz;
        return appear > 0 && !(target && fly >= 1) ? (
          <group key={c}>
            <Ball at={[x, y, z]} r={0.09 * appear} surf={{c, glow: 0.6}} />
            <Fx kind="glow" at={[x, y, z]} size={0.5 * appear} k={0.6} color={c} />
          </group>
        ) : null;
      })}
      <Toon who={SITI} x={-0.15} z={-0.55} pose={f < c1 + 12 ? {...P.idle(t, 3), lookY: -0.6, lookX: Math.sin(t * 2.2) * 0.6} : P.push(t, 3)} expr={f < c1 + 12 ? "think" : "happy"} />
      <Fx kind="glow" at={[-0.15, 1.15, -0.45]} size={0.8} k={fly >= 1 ? Math.max(0, 1 - (f - c1 - 12) / 14) : 0} color="#f2c236" />
      <Fx kind="heart" at={[0.2, 1.9, -0.5]} size={0.35} k={pop(f, c1 + 14)} />
    </Stage>
  );
};

// 5 Masalahnya, obat ini | belum disetujui di negara mana pun, | termasuk Indonesia.
const S5: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  // globe turns; after the X lands it spins to show Indonesia's side (the patch at lon 1.6)
  const spin = f < c2 ? t * 0.8 : lerp((c2 / 30) * 0.8, -1.6 + Math.PI * 2 * Math.ceil(((c2 / 30) * 0.8) / (Math.PI * 2)), prog(f, c2, c2 + 16));
  return (
    <Stage look="kartun" light="dalam" shake={[[c1 + 4, 0.35]]} cam={[cam([0.05, 1.45, 3.7], [0.0, 1.2, -0.4], 0), cam([0.0, 1.4, 3.3], [0.0, 1.2, -0.4], len)]}>
      <Klinik />
      <Table at={[0.3, 0, -0.7]} w={1.0} d={0.6} surf={{c: "#f2f4f5"}} />
      <Globe at={[0.3, 0.78, -0.7]} spin={spin} cross={pop(f, c1 + 4)} />
      <Toon who={DOKTER} x={-0.3} z={-0.3} pose={f < c1 ? P.talk(t, 7) : {...P.talk(t, 7), lookX: Math.sin(t * 9) * 0.9, tilt: Math.sin(t * 9) * 6}} expr={f < c1 ? "neutral" : "determined"} />
    </Stage>
  );
};

// 6 Biar lolos aturan, | penjual menempel label | untuk riset, bukan untuk manusia.
const S6: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  return (
    <Stage
      look="kartun"
      light="malam"
      cam={[cam([0.25, 1.5, 2.6], [0.25, 1.2, -0.4], 0), cam([0.3, 1.45, 2.2], [0.25, 1.15, -0.4], c2 - 2), cam([0.32, 0.86, 0.6], [0.3, 0.79, -0.05], c2, "cut", 34), cam([0.31, 0.85, 0.48], [0.3, 0.79, -0.05], len, "out", 30)]}
    >
      <Gang />
      <Box at={[0.3, 0.7, -0.15]} size={[0.6, 0.02, 0.4]} surf={{c: "#5a2f3a", tex: "cloth", tile: 0.3}} ink={false} />
      <Vial at={[0.3, 0.72, -0.05]} s={2.4} label="riset" sticker={prog(f, c1 + 6, c2 - 4)} />
      {f < c2 ? <Toon who={PENJUAL} x={0.1} z={-0.6} pose={f < c1 ? P.talk(t, 11) : {...P.idle(t, 11), armR: [62, 40], lookY: 0.8, lookX: 0.4}} expr="smug" /> : null}
      <Fx kind="star" at={[0.39, 0.86, 0.0]} size={0.05} k={pop(f, c2 + 2)} />
    </Stage>
  );
};

const TRACE0: Trace = {lit: 1, scan: 0, empty: 0, big: 0};

// 7 Di Australia, botol yang dijual sebagai Reta | dites di lab. | Isinya: nol retatrutide.
const S7: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  const trace: Trace = {...TRACE0, scan: prog(f, c1, c2 + 10, (v) => v), empty: prog(f, c2, c2 + 8)};
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.35, 1.5, 3.9], [0.2, 1.25, -1.0], 0), cam([0.25, 1.45, 3.0], [0.2, 1.3, -1.3], c2, "io"), cam([0.25, 1.42, 2.6], [0.2, 1.3, -1.4], len, "out")]}>
      <Lab trace={trace} />
      <Toon who={ILMUWAN} x={-0.12} z={-0.85} facing={1} pose={f < c2 ? {...P.point(t, 4), lookX: 0.7} : P.shrug(t, 4)} expr={f < c2 ? "think" : "shock"} />
      <Label3D text="0" at={[0.33, 1.86, -1.3]} size={0.3} k={pop(f, c2 + 8)} bg="#d83a32" />
    </Stage>
  );
};

// 8 Yang ada justru obat lain, | delapan kali lebih pekat dari yang resmi. | Pemakainya muntah sampai kerongkongan robek.
const S8: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  const trace: Trace = {...TRACE0, scan: 1, empty: 1, big: prog(f, 4, c1 + 6)};
  return (
    <Stage
      look="kartun"
      light="dalam"
      shake={[[c1 + 2, 0.4]]}
      cam={[cam([0.25, 1.42, 2.6], [0.2, 1.3, -1.4], 0), cam([0.25, 1.4, 2.3], [0.2, 1.3, -1.4], c2 - 1), cam([5.35, 1.45, 2.6], [5.15, 1.05, -0.7], c2, "cut"), cam([5.3, 1.4, 2.2], [5.15, 1.05, -0.7], len, "io")]}
    >
      <Lab trace={trace} />
      <Toon who={ILMUWAN} x={-0.12} z={-0.85} facing={1} pose={f < c1 ? P.idle(t, 4) : P.scared(t, 4)} expr={f < c1 ? "think" : "shock"} />
      <Label3D text="8x" at={[0.42, 1.95, -1.3]} size={0.3} k={f < c2 ? pop(f, c1 + 4) : 0} bg="#d83a32" />
      <Toon who={PEMBELI2} x={5.15} z={-0.5} y={0.1} pose={{...P.sit(t, 22), lean: 8, lookY: -0.4}} expr="tired" shadow={false} />
      <Fx kind="drop" at={[5.45, 1.55, -0.45]} size={0.2} k={(t * 1.4) % 1} />
      <Fx kind="exclaim" at={[5.5, 1.85, -0.5]} size={0.36} k={pop(f, c2 + 10)} />
    </Stage>
  );
};

// 9 Ibarat beli mobil belum lulus uji tabrak, | dari orang di parkiran, | tanpa tahu mesinnya apa.
const S9: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  const hood = prog(f, c2 - 4, c2 + 10);
  return (
    <Stage look="kartun" light="malam" cam={[cam([0.0, 2.5, 5.6], [0.15, 0.9, -0.9], 0), cam([-0.1, 2.3, 4.9], [0.1, 0.9, -0.9], c2 - 2, "io"), cam([0.15, 2.15, -0.15], [0.15, 0.6, -1.3], c2, "cut", 40), cam([0.15, 2.0, -0.3], [0.15, 0.6, -1.3], len, "out", 38)]}>
      <Parkir hood={hood} />
      {f < c2 ? <Toon who={PENJUAL} x={0.45} z={-0.3} pose={f < c1 ? {...P.wave(t, 11)} : P.talk(t, 11)} expr="smug" facing={-1} /> : null}
      {f < c2 ? <Toon who={SITI} x={-0.45} z={0.2} facing={1} pose={P.think(t, 3)} expr="think" /> : null}
      <Fx kind="question" at={[0.15, 0.95, -1.3]} size={0.4} k={pop(f, c2 + 10)} />
      <Fx kind="smoke" at={[0.15, 0.8 + prog(f, c2, c2 + 30) * 0.4, -1.3]} size={0.5} k={prog(f, c2, c2 + 30)} color="#8a8070" />
    </Stage>
  );
};

// 10 Yang asli pun masih diuji, | efek sampingnya mual, muntah, diare.
const S10: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt, words} = useSceneWords();
  const c1 = cueAt(1);
  const wMual = words[0] ?? c1 + 18;
  const wMuntah = words[1] ?? c1 + 30;
  const wDiare = words[2] ?? c1 + 42;
  const expr = f < c1 ? "neutral" : f < wMuntah ? "nervous" : f < wDiare ? "sad" : "tired";
  return (
    <Stage look="kartun" light="dalam" hand={0.025} cam={[cam([0.0, 1.5, 4.0], [-0.1, 1.2, -0.3], 0), cam([0.1, 1.48, 3.5], [-0.05, 1.3, -0.1], c1, "cut"), cam([0.0, 1.45, 3.35], [-0.08, 1.3, -0.1], len)]}>
      <Klinik />
      <Toon who={DOKTER} x={-0.48} z={-0.85} pose={P.talk(t, 7, f < c1 ? 1 : 0)} item="paper" expr="neutral" />
      <Toon who={PESERTA} x={0.08} z={0} pose={f < wMual ? P.idle(t, 2) : {...P.slump(t, 2), lean: Math.sin(t * 5) * 3}} expr={expr} />
      <Fx kind="drop" at={[0.42, 1.75, 0.05]} size={0.2} k={f > wMual ? ((t * 1.6) % 1) : 0} />
      <Fx kind="lines" at={[0.12, 1.55, 0.05]} size={0.5} k={f > wMuntah ? ((t * 2) % 1) : 0} spin={Math.PI / 2} />
    </Stage>
  );
};

// 11 Butuh turun berat badan? | Ada obat yang sudah berizin | dan dokter yang bisa meresepkan.
const S11: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c2 = cueAt(2);
  return (
    <Stage look="kartun" light="senja" cam={[cam([0.05, 1.55, 4.6], [-0.05, 1.15, -0.3], 0), cam([0.0, 1.5, 3.9], [-0.05, 1.15, -0.3], len)]}>
      <Klinik sunset />
      <Table at={[0, 0, -0.4]} w={1.2} d={0.6} surf={{c: "#f2f4f5"}} />
      <Toon who={DOKTER} x={0.32} z={-0.85} facing={-1} pose={f < c2 ? P.talk(t, 7) : {...P.idle(t, 7), armR: [80, 10]}} item={f < c2 ? "none" : "paper"} expr="happy" />
      <Toon who={SITI} x={-0.36} z={0.15} facing={1} pose={f < c2 + 10 ? P.idle(t, 3) : P.hold(t, 3)} item={f < c2 + 10 ? "none" : "paper"} expr={f < c2 ? "neutral" : "happy"} />
      <Fx kind="heart" at={[-0.1, 1.95, 0]} size={0.32} k={pop(f, c2 + 12)} />
    </Stage>
  );
};

// 12 Jadi sebelum suntik, baca labelnya. | Kalau tulisannya bukan untuk manusia, | percayalah.
const S12: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  const c2 = cueAt(2);
  const toss = prog(f, c2, c2 + 14);
  const vx = lerp(0.16, 0.85, toss);
  const vy = lerp(0.78, 0.42, toss) + Math.sin(toss * Math.PI) * 0.45;
  const vz = lerp(0.12, 0.35, toss);
  return (
    <Stage
      look="kartun"
      light="senja"
      cam={[cam([0.25, 1.45, 3.2], [0.1, 1.1, -0.2], 0), cam([0.2, 0.95, 0.78], [0.16, 0.85, 0.12], c1, "cut", 34), cam([0.2, 0.94, 0.66], [0.16, 0.85, 0.12], c2 - 1, "out", 32), cam([0.3, 1.5, 3.4], [0.2, 1.1, -0.1], c2, "cut"), cam([0.2, 2.4, 6.0], [0.1, 1.2, -0.6], len, "io")]}
    >
      <Kamar night={false} />
      <Bin at={[0.85, 0, 0.35]} />
      {toss < 1 ? <Vial at={[vx, vy, vz]} s={2.4} label="riset" tilt={toss * 200} /> : null}
      {f >= c1 && f < c2 ? null : <Toon who={SITI} x={-0.15} z={-0.55} pose={f < c2 ? {...P.think(t, 3), lookY: 0.7, lookX: 0.5} : f < c2 + 16 ? P.push(t, 3) : P.hips(t, 3)} expr={f < c2 ? "think" : "smug"} />}
      <Fx kind="lines" at={[0.6, 0.9, 0.3]} size={0.4} k={toss > 0 && toss < 1 ? toss : 0} />
      <Fx kind="star" at={[0.85, 0.6, 0.35]} size={0.25} k={pop(f, c2 + 14)} />
    </Stage>
  );
};

/** Scene timing plus the scene-local frames of the words mual / muntah / diare (scene 10). */
const useSceneWords = () => {
  const sc = useScene();
  const span = SCENES[sc.index];
  const words = CUES.filter((c) => c.from >= span.from - 2 && c.from < span.from + span.len)
    .flatMap((c) => c.words)
    .filter((w) => /mual|muntah|diare/i.test(w.t))
    .map((w) => w.f - span.from);
  return {...sc, words};
};

const RENDER = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12];
const KINDS: TransitionKind[] = ["whip", "cut", "zoom", "cut", "whip", "fade", "cut", "fade", "whip", "fade", "cut"];

export const SuntikReta: React.FC<{narration?: string}> = ({narration}) => (
  <Film scenes={SCENES} cues={CUES} kinds={KINDS} narration={narration} render={(i) => React.createElement(RENDER[i])} />
);
