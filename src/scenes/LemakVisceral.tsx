import React from "react";
import * as THREE from "three";
import {TransitionKind, useSceneFrame} from "../camera/Transitions";
import {lerp, prog} from "../motion/ease";
import {Film, pop, useScene} from "../story/StoryKit";
import {Ball, Box, Bush, CAST, Chair, Cyl, Fx, Ground, House, Label3D, Lamp, P, Pole, Road, Room, Sign, Stage, Table, Toon, Tree, Who, Window, Surf, useStage, V3} from "../cartoon";
import {CUES, FRAMES, SCENES} from "./visceralTiming";

/*
 * "Lemak yang Sembunyi di Balik Perutmu" (formula A, gaya kartun 3D, 12 adegan).
 * Naskah dan sumber: scripts/narasi/visceral.txt, scripts/narasi/visceral-copy.md.
 */

export const VISCERAL_FRAMES = FRAMES;

const useFT = () => {
  const f = useSceneFrame();
  return {f, t: f / 30};
};

/* ---------- cast ---------- */

const PAK_DAR: Who = {...CAST.bapak, name: "Pak Dar", belly: 1};
const PAK_DAR_FIT: Who = {...PAK_DAR, belly: 0.8};
const DOKTER: Who = {...CAST.ilmuwan, name: "Dokter", hair: "short", hairColor: "#3a2a1e", glasses: false, tie: undefined, stetho: true, skin: "#eab48a"};
const RAKA: Who = {...CAST.pemuda, name: "Raka", build: "tall"};
const SITI: Who = {...CAST.hijabi, name: "Siti"};

/* ---------- the X-ray screen ---------- */

type Scan = {lit: number; sub?: number; visc?: number; flow?: number; danger?: number; thin?: boolean; labels?: boolean};

const FAT = "#f6d36b";

/** A cartoon cross-section of the belly: skin, the fat under it, the muscle wall, liver, stomach, gut, visceral fat. */
const drawScan = (g: CanvasRenderingContext2D, W: number, H: number, s: Scan, t: number) => {
  g.fillStyle = "#0f2236";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(120,190,255,0.12)";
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
  const cx = W / 2;
  const cy = H * 0.52;
  const rx = s.thin ? W * 0.3 : W * 0.43;
  const ry = H * 0.4;
  const band = s.thin ? 10 : 34;
  const ell = (dx: number, col: string) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(cx, cy, rx - dx, ry - dx, 0, 0, Math.PI * 2);
    g.fill();
  };
  ell(0, "#e8b48f"); // skin
  ell(6, FAT); // subcutaneous fat
  ell(6 + band, "#c9545a"); // muscle wall
  ell(6 + band + 14, "#3a1f2e"); // cavity
  // the band under the skin, highlighted
  const sub = s.sub ?? 0;
  if (sub > 0) {
    g.strokeStyle = `rgba(255,255,255,${0.55 * sub * (0.7 + 0.3 * Math.sin(t * 8))})`;
    g.lineWidth = band + 10;
    g.beginPath();
    g.ellipse(cx, cy, rx - 6 - band / 2, ry - 6 - band / 2, 0, 0, Math.PI * 2);
    g.stroke();
  }
  const k = s.thin ? 0.72 : 1;
  // organs
  const danger = s.danger ?? 0;
  const liver = danger > 0 ? `rgb(${Math.round(140 + 100 * danger * (0.75 + 0.25 * Math.sin(t * 10)))},40,40)` : "#8c2b2b";
  const organ = (x: number, y: number, a: number, b: number, col: string) => {
    g.fillStyle = col;
    g.strokeStyle = "#1a0f16";
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(cx + x * k, cy + y, a * k, b, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  };
  organ(-62, -150, 92, 58, liver);
  organ(72, -150, 55, 44, "#d9897a");
  const gut: [number, number][] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) gut.push([(c - 1) * 66, 0 + r * 62]);
  for (const [x, y] of gut) organ(x, y, 34, 30, "#e79a9a");
  // visceral fat wrapped around the organs
  const v = s.visc ?? 0;
  if (v > 0) {
    const spots: [number, number, number][] = [[-130, -100, 34], [0, -100, 30], [120, -95, 28], [-110, 40, 30], [110, 40, 30], [-33, 30, 22], [33, 30, 22], [-33, 92, 22], [33, 92, 22], [-100, 150, 30], [100, 150, 30], [0, 175, 28], [-150, -170, 24], [140, -180, 22]];
    g.fillStyle = FAT;
    g.strokeStyle = "#b8902a";
    g.lineWidth = 3;
    spots.forEach(([x, y, r], i) => {
      const grow = Math.min(1, Math.max(0, v * 1.4 - i * 0.03));
      if (grow <= 0) return;
      g.beginPath();
      g.ellipse(cx + x * k, cy + y, r * grow * k, r * grow * 0.8, (i * 0.7) % 3, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
  }
  // fatty acids flowing to the liver
  const flow = s.flow ?? 0;
  if (flow > 0) {
    const path = (u: number): [number, number] => [cx + lerp(10, -60, u) * k + Math.sin(u * 6) * 14, cy + lerp(40, -120, u)];
    g.strokeStyle = "#7fb0ff";
    g.lineWidth = 8;
    g.beginPath();
    for (let i = 0; i <= 20; i++) {
      const [x, y] = path(i / 20);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
    g.fillStyle = FAT;
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.7 + i / 7) % 1;
      const [x, y] = path(u);
      g.globalAlpha = flow;
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  if (danger > 0.3) {
    const x = cx - 62 * k;
    const y = cy - 235;
    g.fillStyle = "#ffd24a";
    g.strokeStyle = "#21181f";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x, y - 40);
    g.lineTo(x + 40, y + 28);
    g.lineTo(x - 40, y + 28);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#21181f";
    g.font = "800 44px Inter, sans-serif";
    g.textAlign = "center";
    g.fillText("!", x, y + 22);
  }
  if (s.labels) {
    g.font = "800 30px Inter, sans-serif";
    g.textAlign = "left";
    g.fillStyle = FAT;
    g.fillText("subkutan", 16, 44);
    if (v > 0.5) {
      g.textAlign = "right";
      g.fillText("visceral", W - 16, H - 22);
    }
  }
  if (s.lit < 1) {
    g.fillStyle = `rgba(4,8,14,${1 - s.lit})`;
    g.fillRect(0, 0, W, H);
  }
};

/** The scan on a light box. `at` = bottom centre of the screen on a wall facing +z. */
const XRay: React.FC<{at: V3; w?: number; h?: number; scan: Scan}> = ({at, w = 1.4, h = 2.0, scan}) => {
  const st = useStage();
  const {cv, tex, mat} = React.useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = Math.round((512 * h) / w);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({map: tex, toneMapped: false});
    return {cv, tex, mat};
  }, [w, h]);
  if (st.probe !== null) return null;
  drawScan(cv.getContext("2d")!, cv.width, cv.height, scan, st.t);
  tex.needsUpdate = true;
  return (
    <group position={at}>
      <Box at={[0, -0.08, -0.04]} size={[w + 0.16, h + 0.16, 0.08]} surf={{c: "#e8ecef"}} />
      <mesh position={[0, h / 2, 0.005]} material={mat}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {scan.lit > 0.3 ? <pointLight position={[0, h / 2, 0.6]} color="#9ec8ff" intensity={scan.lit * 2.5} distance={3} decay={1.5} /> : null}
    </group>
  );
};

/* ---------- sets ---------- */

// the light box hangs high on the back wall, above the heads: a 9:16 frame has room up there, not beside them
const PANEL: V3 = [0, 1.45, -2.38];
const PANEL_W = 1.3;
const PANEL_H = 1.7;
const PANEL_C: V3 = [0, PANEL[1] + PANEL_H / 2, PANEL[2]];

const Klinik: React.FC<{scan: Scan}> = ({scan}) => (
  <group>
    <Room w={7} d={5} h={3.2} sides="L" wall={{c: "#e2eef0", tex: "plaster", tile: 2}} floor={{c: "#cfd8dc", tex: "tiles", tile: 1.2}} skirting="#7a8a90" />
    <XRay at={PANEL} w={PANEL_W} h={PANEL_H} scan={scan} />
    <Window at={[1.8, 1.1, -2.4]} w={1.0} h={1.2} />
    <Box at={[2.9, 0, -2.0]} size={[0.9, 1.6, 0.6]} surf={{c: "#f2f4f5", tex: "plain"}} />
    <Box at={[2.9, 1.6, -2.0]} size={[0.5, 0.25, 0.3]} surf={{c: "#c44d3c"}} />
    <Bush at={[-2.9, 0, -1.8]} s={0.7} />
    <Chair at={[2.1, 0, -0.9]} rot={-30} surf={{c: "#5aa38a"}} />
  </group>
);

const Bike: React.FC<{at: V3; t: number}> = ({at, t}) => {
  const surf: Surf = {c: "#c44d3c"};
  const tyre: Surf = {c: "#25252b"};
  return (
    <group position={at}>
      {[-0.55, 0.55].map((x) => (
        <group key={x} position={[x, 0.34, 0]} rotation={[Math.PI / 2, -t * 6, 0]}>
          <Cyl at={[0, -0.03, 0]} r={0.34} h={0.06} surf={tyre} seg={28} />
          <Cyl at={[0, -0.035, 0]} r={0.24} h={0.07} surf={{c: "#d8dce0"}} seg={28} ink={false} />
          <Box at={[0, -0.04, 0]} size={[0.46, 0.08, 0.03]} surf={tyre} ink={false} />
        </group>
      ))}
      <Pole from={[-0.55, 0.34, 0]} to={[0, 0.36, 0]} r={0.035} surf={surf} />
      <Pole from={[0, 0.36, 0]} to={[0.4, 0.86, 0]} r={0.035} surf={surf} />
      <Pole from={[-0.2, 0.82, 0]} to={[0.4, 0.86, 0]} r={0.035} surf={surf} />
      <Pole from={[-0.55, 0.34, 0]} to={[-0.2, 0.82, 0]} r={0.035} surf={surf} />
      <Pole from={[0, 0.36, 0]} to={[-0.2, 0.82, 0]} r={0.035} surf={surf} />
      <Pole from={[0.55, 0.34, 0]} to={[0.42, 0.98, 0]} r={0.035} surf={surf} />
      <Pole from={[0.42, 0.98, -0.25]} to={[0.42, 0.98, 0.25]} r={0.03} surf={tyre} />
      <Box at={[-0.2, 0.84, 0]} size={[0.3, 0.06, 0.16]} surf={tyre} />
    </group>
  );
};

const Scale: React.FC<{at: V3}> = ({at}) => (
  <group position={at}>
    <Box at={[0, 0, 0]} size={[0.62, 0.1, 0.46]} surf={{c: "#e8ecef"}} />
    <Box at={[0, 0.1, 0]} size={[0.56, 0.02, 0.4]} surf={{c: "#2a2d36"}} ink={false} />
    <Cyl at={[0, 0.12, 0.14]} r={0.1} h={0.02} surf={{c: "#f4f2ec"}} />
    <Box at={[0.03, 0.14, 0.14]} size={[0.07, 0.008, 0.012]} surf={{c: "#c44d3c"}} rot={30} ink={false} />
  </group>
);

/* ---------- scenes ---------- */

const cam = (pos: V3, at: V3, f: number, ease?: "io" | "cut" | "out") => ({f, pos, at, ...(ease ? {ease} : {})});

// 1 Perut buncit belum tentu | cuma lemak di bawah kulit. | Ada lemak yang sembunyi lebih dalam.
const S1: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c2 = cueAt(2);
  const pat = Math.max(0, Math.sin(t * 9)) * 18;
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.15, 1.7, 5.4], [0.0, 1.7, -0.8], 0), cam([0.0, 1.75, 4.6], [0.0, 1.72, -0.8], len)]}>
      <Klinik scan={{lit: prog(f, c2 - 4, c2 + 8), visc: prog(f, c2, c2 + 24)}} />
      <Toon who={PAK_DAR} x={-0.35} z={0.1} pose={{...P.idle(t, 2), armR: [26, 222 + pat], armL: [16, 6]}} expr={f < c2 ? "smug" : "shock"} />
      <Toon who={DOKTER} x={0.42} z={-0.3} pose={P.idle(t, 7)} expr="neutral" />
    </Stage>
  );
};

// 2 Lemak yang bisa kamu cubit | itu lemak subkutan, | tepat di bawah kulit.
const S2: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.0, 1.55, 3.9], [-0.05, 1.55, -1.0], 0), cam([-0.05, 1.55, 3.5], [-0.05, 1.55, -1.0], len)]}>
      <Klinik scan={{lit: 1, sub: prog(f, cueAt(1), cueAt(1) + 10), visc: 0.15, labels: true}} />
      <Toon who={PAK_DAR} x={-0.05} z={0.2} pose={{...P.hold(t, 2), squash: f < cueAt(1) ? 1 : 0.99}} expr={f < cueAt(1) ? "think" : "nervous"} />
      <Fx kind="spark" at={[-0.05, 0.85, 0.5]} size={0.6} k={prog(f, 6, 26)} />
    </Stage>
  );
};

// 3 Tapi di balik dinding perut, | ada lemak yang membungkus hati dan usus.
const S3: React.FC = () => {
  const {f} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.12, 2.3, 1.1], PANEL_C, 0), cam([0.04, 2.3, 0.5], PANEL_C, len)]}>
      <Klinik scan={{lit: 1, visc: prog(f, cueAt(1) - 4, cueAt(1) + 28), labels: true}} />
    </Stage>
  );
};

// 4 Namanya lemak visceral. | Jumlahnya cuma sekitar sepuluh persen | dari lemak tubuh.
const S4: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.1, 1.75, 4.2], [0.0, 1.72, -1.2], 0), cam([0.05, 1.75, 3.7], [0.0, 1.72, -1.2], len)]}>
      <Klinik scan={{lit: 1, visc: 1, labels: true}} />
      <Toon who={DOKTER} x={0.3} z={-0.6} facing={-1} pose={f < cueAt(1) ? P.point(t, 7) : P.talk(t, 7)} expr="determined" />
      <Label3D text="±10%" at={[-0.35, 2.75, -2.1]} size={0.32} k={pop(f, cueAt(1) + 4)} bg="#f6d36b" color="#21181f" />
    </Stage>
  );
};

// 5 Tapi lemak ini nggak diam. | Ia melepas asam lemak | langsung ke pembuluh menuju hati.
const S5: React.FC = () => {
  const {f} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.45, 1.75, 1.4], PANEL_C, 0), cam([0.2, 1.95, 0.6], PANEL_C, len)]}>
      <Klinik scan={{lit: 1, visc: 1, flow: prog(f, cueAt(1), cueAt(1) + 10)}} />
    </Stage>
  );
};

// 6 Lama-lama, tubuh jadi kebal | terhadap insulin. | Itu jalan menuju diabetes tipe dua.
const S6: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c2 = cueAt(2);
  return (
    <Stage look="kartun" light="dalam" shake={[[c2, 0.6]]} cam={[cam([0.1, 1.6, 4.2], [0.0, 1.62, -1.0], 0), cam([0.05, 1.58, 3.7], [0.0, 1.58, -1.0], len)]}>
      <Klinik scan={{lit: 1, visc: 1, flow: 1, danger: prog(f, cueAt(0) + 10, c2)}} />
      <Toon who={PAK_DAR} x={0.0} z={0.2} pose={f < c2 ? P.idle(t, 2) : P.scared(t, 2)} expr={f < c2 ? "nervous" : "scared"} />
      <Fx kind="exclaim" at={[0.35, 1.95, 0.2]} size={0.5} k={pop(f, c2)} />
    </Stage>
  );
};

// 7 Bayangkan rumah yang sampahnya | bukan di teras, | tapi menumpuk di dapur.
const S7: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c2 = cueAt(2);
  const pile = pop(f, c2);
  const bags: [number, number, number][] = [[0.6, 0.25, -0.4], [0.95, 0.25, -0.7], [1.25, 0.25, -0.3], [0.85, 0.6, -0.5], [1.15, 0.55, -0.6], [0.7, 0.25, 0.05]];
  return (
    <Stage look="kartun" light="siang" cam={[cam([0, 2.1, 6.4], [0, 1.15, -0.6], 0), cam([0.15, 1.9, 5.6], [0.15, 1.1, -0.6], len)]}>
      <Ground surf={{c: "#7cb05a", tex: "grass", tile: 2}} />
      <Box at={[0, -0.06, -0.6]} size={[3.8, 0.1, 3]} surf={{c: "#c99a5e", tex: "planks", tile: 1.4}} cast={false} />
      <Box at={[0, 0, -2.1]} size={[3.8, 2.6, 0.14]} surf={{c: "#efe2c6", tex: "plaster", tile: 2}} />
      <Box at={[0, 0, -0.6]} size={[0.12, 2.6, 3]} surf={{c: "#e6d6b4", tex: "plaster", tile: 2}} />
      <Sign at={[-0.95, 2.0, -2.0]} text="TERAS" w={1.0} h={0.32} />
      <Sign at={[0.95, 2.0, -2.0]} text="DAPUR" w={1.0} h={0.32} />
      <Chair at={[-1.45, 0, -1.3]} rot={20} />
      <Bush at={[-1.55, 0, -0.1]} s={0.5} />
      <Table at={[1.2, 0, -1.6]} w={1.0} d={0.6} h={0.8} />
      <Box at={[0.5, 0, -1.75]} size={[0.5, 0.85, 0.45]} surf={{c: "#9aa3ad"}} />
      {pile > 0
        ? bags.map(([x, y, z], i) => <Ball key={i} at={[x, y * pile, z]} r={0.26 * pile} sy={1.15} surf={{c: i % 2 ? "#2f3a2f" : "#3a4a32"}} />)
        : null}
      <Fx kind="lines" at={[0.95, 1.15, -0.4]} size={0.6} k={f > c2 ? (t * 1.5) % 1 : 0} spin={Math.PI / 2} />
      <Toon who={SITI} x={-0.5} z={0.3} facing={1} pose={f < c2 ? P.idle(t, 3) : P.point(t, 3)} expr={f < c2 ? "happy" : "shock"} />
    </Stage>
  );
};

// 8 Yang mengejutkan, | orang kurus pun bisa punya. | Peneliti menyebutnya kurus di luar, | gendut di dalam.
const S8: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.1, 1.65, 4.3], [0.0, 1.75, -1.1], 0), cam([0.05, 1.65, 3.6], [0.0, 1.75, -1.1], len)]}>
      <Klinik scan={{lit: prog(f, c1, c1 + 8), thin: true, visc: prog(f, c1 + 6, c1 + 30)}} />
      <Toon who={RAKA} x={0.0} z={0.1} pose={f < c1 ? P.cheer(t, 1) : P.scared(t, 1)} expr={f < c1 ? "joy" : "shock"} />
    </Stage>
  );
};

// 9 Cara cek paling gampang: lingkar perut. | Pria di atas sembilan puluh senti, | wanita di atas delapan puluh.
const S9: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.2, 1.4, 3.3], [0.05, 1.35, -0.2], 0), cam([0.1, 1.4, 2.9], [0.05, 1.35, -0.2], len)]}>
      <Klinik scan={{lit: 1, visc: 1}} />
      <Toon who={{...PAK_DAR, tape: true}} x={0.05} z={0} pose={{...P.idle(t, 2), armL: [30, 205], armR: [30, 205], lookY: 0.7}} expr="think" />
      <Label3D text="90 cm / 80 cm" at={[0.05, 1.95, -0.1]} size={0.22} k={pop(f, cueAt(1))} bg="#f2c236" color="#21181f" />
    </Stage>
  );
};

// 10 Kabar baiknya, lemak ini bisa dipangkas. | Empat minggu bersepeda | memangkasnya dua belas persen.
const S10: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const bx = lerp(-1.6, 1.6, prog(f, 0, len, (x) => x));
  return (
    <Stage look="kartun" light="senja" cam={{f: 0, pos: [bx + 0.4, 1.55, 4.4], at: [bx, 1.0, 0]}}>
      <Ground surf={{c: "#9a8a6a", tex: "dirt", tile: 2}} />
      <Road at={[0, 0, 0]} rot={90} w={2.6} l={40} />
      {[-6, -1, 4, 9].map((x, i) => (
        <House key={x} at={[x, 0, -5]} w={3.6} d={3} h={2.4} lit={i % 2 === 0} />
      ))}
      <Tree at={[1.5, 0, -2.8]} s={0.8} />
      <Tree at={[-3.5, 0, -2.6]} s={0.9} seed={3} />
      <Bike at={[bx, 0, 0]} t={t} />
      <Toon who={PAK_DAR} x={bx - 0.05} z={0.05} y={0.42} pose={{...P.sit(t, 2), armL: [70, 40], armR: [70, 40], liftL: 0.5 + Math.sin(t * 6) * 0.4, liftR: 0.5 - Math.sin(t * 6) * 0.4}} expr="determined" shadow={false} />
      <Label3D text="-12%" at={[bx - 0.6, 1.72, -0.3]} size={0.24} k={pop(f, cueAt(2) + 4)} bg="#5aa38a" />
    </Stage>
  );
};

// 11 Padahal berat badannya | nggak berubah sama sekali.
const S11: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  return (
    <Stage look="kartun" light="dalam" cam={[cam([0.25, 1.25, 3.4], [0.0, 1.0, 0], 0), cam([0.15, 1.2, 2.9], [0.0, 1.0, 0], len)]}>
      <Klinik scan={{lit: 1, visc: 0.75}} />
      <Scale at={[0, 0, 0.1]} />
      <Toon who={PAK_DAR_FIT} x={0} z={0.05} y={0.12} pose={f < c1 ? {...P.think(t, 2), lookY: 0.8} : P.cheer(t, 2)} expr={f < c1 ? "think" : "joy"} shadow={false} />
      <Fx kind="question" at={[0.35, 2.0, 0.05]} size={0.45} k={f < c1 ? pop(f, 6) : 0} />
    </Stage>
  );
};

// 12 Jadi jangan cuma lihat timbangan. | Ukur perutmu, bukan cuma beratmu.
const S12: React.FC = () => {
  const {f, t} = useFT();
  const {len, cueAt} = useScene();
  const c1 = cueAt(1);
  return (
    <Stage look="kartun" light="senja" cam={[cam([0.3, 1.4, 3.0], [0.0, 1.15, -0.4], 0), cam([0.2, 1.45, 3.4], [0.0, 1.15, -0.4], c1 + 10), cam([0.0, 4.2, 11], [0, 1.3, -3], len, "io")]}>
      <Ground surf={{c: "#9a8a6a", tex: "dirt", tile: 2}} />
      <House at={[-3.4, 0, -3]} rot={90} w={3.4} d={3} h={2.3} lit />
      <House at={[3.4, 0, -4]} rot={-90} w={3.4} d={3} h={2.3} wall={{c: "#cfe0e8", tex: "plaster", tile: 2}} roof={{c: "#3f5f8f", tex: "roof", tile: 1.2}} lit />
      <House at={[0, 0, -7]} w={3.6} d={3} h={2.4} wall={{c: "#f2d6a8", tex: "plaster", tile: 2}} lit />
      <Tree at={[-1.8, 0, -4.4]} s={0.8} />
      <Pole from={[1.6, 0, -2]} to={[1.6, 2.6, -2]} r={0.05} surf={{c: "#4a4a52"}} />
      <Lamp at={[1.6, 2.65, -2]} kind="bulb" power={3} glow={0.6} />
      <Toon who={{...PAK_DAR_FIT, tape: true}} x={0} z={0} pose={f < c1 ? {...P.idle(t, 2), armL: [30, 205], armR: [30, 205], lookY: 0.7} : P.wave(t, 2)} expr={f < c1 ? "determined" : "happy"} />
    </Stage>
  );
};

const RENDER = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12];
const KINDS: TransitionKind[] = ["cut", "zoom", "cut", "cut", "whip", "whip", "whip", "cut", "fade", "whip", "fade"];

export const LemakVisceral: React.FC<{narration?: string}> = ({narration}) => (
  <Film scenes={SCENES} cues={CUES} kinds={KINDS} narration={narration} render={(i) => React.createElement(RENDER[i])} />
);

