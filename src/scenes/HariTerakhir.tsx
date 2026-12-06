import React from "react";
import * as THREE from "three";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {Film, useScene} from "../story/StoryKit";
import {useSceneFrame} from "../camera/Transitions";
import {FONT} from "../styles/palette";
import {Ball, Box, Cyl, Fx, Lamp, P, Pole, Room, SKIN, Stage, Surf, Toon, V3, Who, Window, canvasTex, fontReady, useStage} from "../cartoon";
import {CUES, SCENES} from "./hariterakhirTiming";

/*
 * "Gimana Kalau Hari Ini Hari Terakhirmu?" (user's script, faceless voice-over, POV "lo").
 * The narrator never shows his face. Desk shots are built in MACRO units (1 unit = 25 cm) so that the ink outline,
 * which has a fixed thickness, stays thin on a phone or a mug; the office and the car are at normal scale.
 * A digital clock (top left) runs from 07:00 to 23:59, freezes when the call is rejected and stops at the end.
 * The coffee steams less and less through the day; the last cup is fresh.
 */

/* ---------- helpers ---------- */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (f: number, a: number, len: number) => clamp01((f - a) / len);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeIO = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const deg = (d: number) => (d * Math.PI) / 180;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const RED = "#ff3b30";
const SKIN_LO = SKIN.tan;
const SLEEVE_LO = "#e9edf2"; // office shirt
const SKIN_NARR = SKIN.brown;
const SLEEVE_NARR = "#2f3a4f"; // the narrator's dark sweater

/* ---------- people ---------- */

const LO: Who = {name: "lo", skin: SKIN_LO, shirt: SLEEVE_LO, pants: "#34394a", hair: "short", hairColor: "#1c1512", tie: "#3d4a7a", seed: 81};
const DIMAS: Who = {name: "Dimas", skin: SKIN.light, shirt: "#3e7cb1", pants: "#2c3140", hair: "side", hairColor: "#2a1d16", seed: 82};

/* ---------- screens ---------- */

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** A flat, self-lit screen (w x h, facing +z) whose picture is drawn on a cached canvas keyed by `id`. */
const Screen: React.FC<{w: number; h: number; id: string; draw: Draw; pos?: V3; px?: number}> = ({w, h, id, draw, pos = [0, 0, 0], px = 512}) => {
  const st = useStage();
  if (st.probe !== null) return null;
  const tex = canvasTex(`scr|${id}|${fontReady()}`, px, Math.round((px * h) / w), draw, false);
  return (
    <mesh position={pos}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left") => {
  g.font = `${weight} ${size}px Inter, sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(s, x, y);
};
/** A generic chat-app icon: rounded square with a speech bubble (no real logo). */
const chatIcon = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  g.fillStyle = "#5b4bd6";
  rr(g, x, y, s, s, s * 0.24);
  g.fill();
  g.fillStyle = "#fff";
  rr(g, x + s * 0.2, y + s * 0.24, s * 0.6, s * 0.4, s * 0.12);
  g.fill();
  g.beginPath();
  g.moveTo(x + s * 0.32, y + s * 0.6);
  g.lineTo(x + s * 0.3, y + s * 0.78);
  g.lineTo(x + s * 0.48, y + s * 0.62);
  g.fill();
};
const wallpaper = (g: CanvasRenderingContext2D, w: number, h: number, a: string, b: string) => {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, a);
  gr.addColorStop(1, b);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
};

type PhoneUI = {kind: "alarm" | "lock" | "chat" | "call" | "declined" | "dial" | "connected" | "off"; p?: number; time?: string};

const NOTIFS = ["@lo bisa cek deck ini sebelum 9?", "Reminder: quick sync 09.00", "URGENT: revisi slide klien", "Bos: tolong update angka Q4"];

const drawPhone =
  (ui: PhoneUI): Draw =>
  (g, w, h) => {
    const p = ui.p ?? 0;
    if (ui.kind === "off") {
      g.fillStyle = "#07080b";
      g.fillRect(0, 0, w, h);
      return;
    }
    if (ui.kind === "alarm") {
      wallpaper(g, w, h, "#ff9a5a", "#7a3fd1");
      text(g, "Alarm", w / 2, h * 0.2, 34, "#ffffffcc", 600, "center");
      text(g, ui.time ?? "07:00", w / 2, h * 0.32, 118, "#fff", 800, "center");
      g.fillStyle = "#ffffff33";
      rr(g, w * 0.12, h * 0.72, w * 0.76, 86, 43);
      g.fill();
      text(g, "Matikan", w / 2, h * 0.72 + 43, 36, "#fff", 700, "center");
      return;
    }
    if (ui.kind === "lock" || ui.kind === "chat") {
      wallpaper(g, w, h, "#2b3a67", "#14182b");
      if (ui.kind === "lock") {
        text(g, ui.time ?? "07:00", w / 2, h * 0.14, 96, "#fff", 800, "center");
        let y = h * 0.27;
        for (let i = 0; i < 4; i++) {
          g.fillStyle = "#ffffffe6";
          rr(g, 22, y, w - 44, 104, 22);
          g.fill();
          chatIcon(g, 38, y + 22, 58);
          text(g, i === 0 ? "Chat Kantor · 47 pesan" : "Chat Kantor", 110, y + 34, 24, "#5b4bd6", 800);
          text(g, NOTIFS[i], 110, y + 70, 24, "#1d1d24", 600);
          y += 118;
        }
        // the badge
        g.fillStyle = RED;
        g.beginPath();
        g.arc(w - 64, h * 0.27 + 12, 34, 0, Math.PI * 2);
        g.fill();
        text(g, "47", w - 64, h * 0.27 + 13, 34, "#fff", 800, "center");
      } else {
        g.fillStyle = "#f6f5fb";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#5b4bd6";
        g.fillRect(0, 0, w, 120);
        text(g, "Chat Kantor", 30, 70, 40, "#fff", 800);
        const rows = ["# tim-q4", "# klien-utama", "Bos", "# general", "# random", "HRD"];
        rows.forEach((r, i) => {
          const y = 150 + i * 96;
          g.fillStyle = "#e4e2f2";
          g.beginPath();
          g.arc(64, y + 40, 30, 0, Math.PI * 2);
          g.fill();
          text(g, r, 112, y + 26, 30, "#1d1d24", 800);
          text(g, NOTIFS[i % 4], 112, y + 62, 21, "#6a6878", 500);
          const n = [19, 12, 8, 5, 2, 1][i];
          g.fillStyle = RED;
          rr(g, w - 92, y + 22, 62, 40, 20);
          g.fill();
          text(g, String(n), w - 61, y + 43, 24, "#fff", 800, "center");
        });
      }
      return;
    }
    // calls
    wallpaper(g, w, h, ui.kind === "connected" ? "#1f5f45" : "#3a3550", "#121218");
    g.fillStyle = "#f2c4a0";
    g.beginPath();
    g.arc(w / 2, h * 0.27, 92, 0, Math.PI * 2);
    g.fill();
    text(g, "M", w / 2, h * 0.27 + 4, 96, "#8a4a2a", 800, "center");
    text(g, "Mama", w / 2, h * 0.43, 64, "#fff", 800, "center");
    const sub =
      ui.kind === "call" ? "Panggilan masuk..." : ui.kind === "declined" ? "Panggilan ditolak" : ui.kind === "dial" ? "Memanggil..." : `Tersambung  00:${String(Math.floor(p)).padStart(2, "0")}`;
    text(g, sub, w / 2, h * 0.5, 32, ui.kind === "declined" ? "#ff8a80" : "#ffffffcc", 600, "center");
    if (ui.kind === "call") {
      // the slider: the knob moves left onto the red "tolak" as p goes 0..1
      g.fillStyle = "#ffffff2a";
      rr(g, 40, h * 0.78, w - 80, 110, 55);
      g.fill();
      g.fillStyle = RED;
      g.beginPath();
      g.arc(100, h * 0.78 + 55, 44, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#2ecc71";
      g.beginPath();
      g.arc(w - 100, h * 0.78 + 55, 44, 0, Math.PI * 2);
      g.fill();
      const kx = lerp(w / 2, 100, p);
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(kx, h * 0.78 + 55, 48, 0, Math.PI * 2);
      g.fill();
      text(g, "tolak", 100, h * 0.78 + 140, 26, "#ffffffaa", 600, "center");
      text(g, "angkat", w - 100, h * 0.78 + 140, 26, "#ffffffaa", 600, "center");
    } else if (ui.kind === "declined") {
      // the quick reply that went out
      const k = clamp01(p);
      g.globalAlpha = k;
      g.fillStyle = "#3478f6";
      rr(g, w * 0.16, h * 0.64, w * 0.74, 130, 34);
      g.fill();
      text(g, "NANTI gua telepon", w * 0.53, h * 0.64 + 46, 36, "#fff", 800, "center");
      text(g, "balik.", w * 0.53, h * 0.64 + 92, 36, "#fff", 800, "center");
      text(g, "Terkirim 12.30", w * 0.88, h * 0.64 + 160, 22, "#ffffff99", 600, "right");
      g.globalAlpha = 1;
    } else {
      g.fillStyle = RED;
      g.beginPath();
      g.arc(w / 2, h * 0.84, 56, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#fff";
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(w / 2 - 26, h * 0.84 + 6);
      g.lineTo(w / 2 + 26, h * 0.84 + 6);
      g.stroke();
    }
  };

/* ---------- macro props (1 unit = 25 cm) ---------- */

const PW = 0.32; // phone width
const PH = 0.66;
const PD = 0.04;

/** A phone centred on `pos`, screen facing +z before `rot` ([x, y, z] degrees, applied Y then X then Z). */
const Phone: React.FC<{pos: V3; rot?: V3; ui: PhoneUI; buzz?: number}> = ({pos, rot = [0, 0, 0], ui, buzz = 0}) => {
  const f = useSceneFrame();
  const jit = buzz > 0 ? Math.sin(f * 2.9) * 0.012 * buzz : 0;
  return (
    <group position={[pos[0] + jit, pos[1], pos[2]]} rotation={new THREE.Euler(deg(rot[0]), deg(rot[1]), deg(rot[2] + jit * 60), "YXZ")}>
      <Box at={[0, -PH / 2, -PD / 2]} size={[PW, PH, PD]} surf={{c: "#1b1c22"}} />
      <Screen w={PW - 0.03} h={PH - 0.04} id={JSON.stringify(ui)} draw={drawPhone(ui)} pos={[0, 0, 0.0025]} px={360} />
    </group>
  );
};

const PHONE_FLAT: V3 = [-90, 0, 0];

/** A mug standing on `at`; `steam` 1 = fresh, 0 = cold. */
const Mug: React.FC<{at: V3; c?: string; steam: number; r?: number}> = ({at, c = "#f3efe6", steam, r = 0.17}) => {
  const st = useStage();
  const h = r * 2.3;
  const [x, y, z] = at;
  const puffs: React.ReactNode[] = [];
  const n = steam > 0.02 ? 5 : 0;
  for (let i = 0; i < n; i++) {
    const ph = (st.t * 0.4 + i / n) % 1;
    const k = lerp(0.72 + 0.28 * ph, 0.35 + 0.65 * ph, steam); // thin steam starts already faded
    const sway = Math.sin(st.t * 1.3 + i * 2.1) * 0.06 * (0.4 + ph);
    puffs.push(<Fx key={i} kind="glow" at={[x + sway, y + h + 0.06 + ph * 0.6, z]} size={(0.22 + ph * 0.26) * (0.7 + 0.3 * steam)} k={(1 - k) * (0.35 + 0.45 * steam)} color="#ffffff" />);
  }
  return (
    <group>
      <Cyl at={at} r={r} h={h} surf={{c}} seg={28} />
      <Cyl at={[x, y + h - 0.045, z]} r={r - 0.025} h={0.02} surf={{c: "#4a2c1a"}} ink={false} seg={28} />
      <Pole from={[x + r - 0.01, y + h * 0.78, z]} to={[x + r + 0.11, y + h * 0.7, z]} r={0.03} surf={{c}} />
      <Pole from={[x + r + 0.11, y + h * 0.7, z]} to={[x + r + 0.11, y + h * 0.3, z]} r={0.03} surf={{c}} />
      <Pole from={[x + r + 0.11, y + h * 0.3, z]} to={[x + r - 0.01, y + h * 0.22, z]} r={0.03} surf={{c}} />
      {puffs}
    </group>
  );
};

/**
 * A cartoon hand and forearm (macro units), wrist at `at`. yaw = direction the fingers point (0 = away from the camera,
 * -z; 90 = toward -x), pitch tips the fingers down. curl 0..1 closes the fingers; point keeps the index finger straight.
 */
const Hand: React.FC<{at: V3; yaw?: number; pitch?: number; curl?: number; point?: boolean; skin?: string; sleeve?: string; left?: boolean; arm?: number}> = ({
  at,
  yaw = 0,
  pitch = 0,
  curl = 0.2,
  point = false,
  skin = SKIN_LO,
  sleeve = SLEEVE_LO,
  left = false,
  arm = 1.6,
}) => {
  const s = left ? 1 : -1; // side of the thumb: a right hand seen palm-down has its thumb on the left
  const fingers = [0.1, 0.035, -0.035, -0.1].map((fx, i) => {
    // i = 0 index (next to the thumb) .. 3 little finger
    const straight = point && i === 0;
    const c = straight ? 0 : curl;
    const len = [0.16, 0.17, 0.16, 0.12][i] * (straight ? 1.2 : 1);
    const base: V3 = [-fx * s, 0, -0.27];
    const tip: V3 = [-fx * s, -c * 0.13, -0.27 - len * (1 - c * 0.55)];
    return <Pole key={i} from={base} to={tip} r={0.038} surf={{c: skin}} />;
  });
  return (
    <group position={at} rotation={new THREE.Euler(deg(-pitch), deg(yaw), 0, "YXZ")}>
      <Ball at={[0, 0, -0.15]} r={0.16} sy={0.5} surf={{c: skin}} />
      {fingers}
      <Pole from={[0.12 * s, -0.01, -0.07]} to={[0.22 * s, -0.03 - curl * 0.05, -0.2 + curl * 0.04]} r={0.045} surf={{c: skin}} />
      <Pole from={[0, 0, -0.02]} to={[0, 0.02, 0.5]} r={0.1} surf={{c: skin}} />
      <Pole from={[0, 0.02, 0.42]} to={[0, 0.08, 0.42 + arm]} r={0.15} surf={{c: sleeve}} />
    </group>
  );
};

/** A phone held upright in the right hand, screen toward the camera, centred on `pos`. */
const HeldPhone: React.FC<{pos: V3; rot?: V3; ui: PhoneUI; skin?: string; sleeve?: string}> = ({pos, rot = [0, 0, 0], ui, skin = SKIN_LO, sleeve = SLEEVE_LO}) => (
  <group position={pos} rotation={new THREE.Euler(deg(rot[0]), deg(rot[1]), deg(rot[2]), "YXZ")}>
    <Phone pos={[0, 0, 0]} ui={ui} />
    <Ball at={[0.04, -0.2, -0.2]} r={0.15} sy={1.1} surf={{c: skin}} />
    {[0, 1, 2].map((i) => (
      <Pole key={i} from={[-0.12, -0.04 - i * 0.1, -0.12]} to={[-0.19, -0.05 - i * 0.1, 0.01]} r={0.036} surf={{c: skin}} />
    ))}
    <Pole from={[0.2, -0.34, -0.06]} to={[0.12, -0.21, 0.035]} r={0.045} surf={{c: skin}} />
    <Pole from={[0.06, -0.3, -0.22]} to={[0.2, -1.2, 0.2]} r={0.1} surf={{c: skin}} />
    <Pole from={[0.16, -0.95, 0.1]} to={[0.32, -2.6, 0.7]} r={0.15} surf={{c: sleeve}} />
  </group>
);

/** A laptop (macro): base on `at`, lid open toward the camera, picture drawn by `draw`. */
const Laptop: React.FC<{at: V3; id: string; draw: Draw}> = ({at, id, draw}) => {
  const W2 = 1.36;
  const D2 = 0.92;
  return (
    <group position={at}>
      <Box at={[0, 0, 0]} size={[W2, 0.05, D2]} surf={{c: "#b9bec8"}} />
      <Box at={[0, 0.05, 0.05]} size={[W2 - 0.16, 0.006, D2 * 0.45]} surf={{c: "#2a2d35"}} ink={false} />
      <group position={[0, 0.05, -D2 / 2]} rotation={[deg(-14), 0, 0]}>
        <Box at={[0, 0, -0.02]} size={[W2, 0.86, 0.04]} surf={{c: "#b9bec8"}} />
        <Screen w={W2 - 0.08} h={0.78} id={id} draw={draw} pos={[0, 0.43, 0.0025]} px={760} />
      </group>
    </group>
  );
};

/** The right hand holding a mug (r 0.17) by its handle: fingers through the handle, thumb on top, forearm to the bottom right. */
const MugGrip: React.FC<{at: V3; skin?: string; sleeve?: string}> = ({at, skin = SKIN_LO, sleeve = SLEEVE_LO}) => {
  const [x, y, z] = at;
  const h = 0.17 * 2.3;
  const hx = x + 0.17 + 0.11;
  return (
    <group>
      {[0.62, 0.45, 0.3].map((k, i) => (
        <Pole key={i} from={[hx + 0.09, y + h * k, z - 0.05]} to={[hx - 0.04, y + h * k - 0.02, z + 0.07]} r={0.034} surf={{c: skin}} />
      ))}
      <Ball at={[hx + 0.17, y + h * 0.48, z + 0.02]} r={0.13} sy={1.25} surf={{c: skin}} />
      <Pole from={[hx + 0.12, y + h * 0.82, z + 0.04]} to={[hx - 0.02, y + h * 0.86, z + 0.06]} r={0.04} surf={{c: skin}} />
      <Pole from={[hx + 0.2, y + h * 0.35, z + 0.02]} to={[hx + 0.55, y - 0.6, z + 0.6]} r={0.1} surf={{c: skin}} />
      <Pole from={[hx + 0.45, y - 0.35, z + 0.45]} to={[hx + 0.95, y - 1.8, z + 1.2]} r={0.15} surf={{c: sleeve}} />
    </group>
  );
};

/* ---------- the clock ---------- */

/** Clock minutes of day at the start and end of each scene; `hold` = frames the clock stays frozen at the start. */
const CLOCK: {a: number; b: number; fast?: boolean; freeze?: boolean}[] = [
  {a: 420, b: 420},
  {a: 420, b: 422},
  {a: 460, b: 461},
  {a: 461, b: 463},
  {a: 463, b: 464},
  {a: 570, b: 615, fast: true},
  {a: 615, b: 648, fast: true},
  {a: 648, b: 660, fast: true},
  {a: 750, b: 750},
  {a: 750, b: 750, freeze: true},
  {a: 750, b: 751},
  {a: 1065, b: 1067},
  {a: 1067, b: 1070},
  {a: 1430, b: 1433},
  {a: 1433, b: 1436},
  {a: 1436, b: 1439},
];

const clockAt = (g: number) => {
  let i = SCENES.findIndex((s) => g < s.from + s.len);
  if (i < 0) i = SCENES.length - 1;
  const s = SCENES[i];
  const c = CLOCK[i];
  const last = i === SCENES.length - 1;
  // the last scene reaches 23:59 a second before the voice ends and stops there
  const span = last ? Math.max(1, s.len - 120) : s.len;
  const k = clamp01((g - s.from) / span);
  const stopped = c.freeze || (last && k >= 1);
  const min = last && k >= 1 ? c.b : Math.floor(c.fast ? lerp(c.a, c.b, k) : lerp(c.a, c.b, k * 0.999 + 0.0005));
  return {min, stopped, freeze: !!c.freeze};
};

const Clock: React.FC = () => {
  const g = useCurrentFrame();
  const {min, stopped, freeze} = clockAt(g);
  const hh = String(Math.floor(min / 60)).padStart(2, "0");
  const mm = String(min % 60).padStart(2, "0");
  const colon = stopped || Math.floor(g / 15) % 2 === 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 56,
        top: 170,
        padding: "8px 24px 10px",
        borderRadius: 20,
        background: "rgba(8,8,12,0.78)",
        border: `2px solid ${freeze ? "rgba(255,59,48,0.8)" : "rgba(255,255,255,0.14)"}`,
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 66,
        letterSpacing: 2,
        fontVariantNumeric: "tabular-nums",
        color: RED,
        textShadow: "0 0 14px rgba(255,59,48,0.75)",
      }}
    >
      {hh}
      <span style={{opacity: colon ? 1 : 0.15}}>:</span>
      {mm}
    </div>
  );
};

/* ---------- set A: the home desk (macro), morning and night ---------- */

const WOOD: Surf = {c: "#9a6a42", tex: "planks", tile: 1.6};

const HomeDesk: React.FC<{night?: boolean; children?: React.ReactNode}> = ({night = false, children}) => (
  <>
    <Box at={[0, -0.3, -1]} size={[9, 0.3, 5]} surf={WOOD} cast={false} />
    <Box at={[0, -0.3, -3.4]} size={[12, 8, 0.2]} surf={{c: night ? "#3c4466" : "#d9cbb4", tex: "plaster", tile: 2.5}} />
    <Window at={[-2.3, 0.9, -3.28]} w={2.6} h={3.0} glass={night ? "#18224a" : "#ffe3b0"} glow={night ? 0.25 : 1} />
    {/* books, a plant and a small speaker on the back of the desk */}
    {[0, 1, 2, 3].map((i) => (
      <Box key={i} at={[1.6 + i * 0.17, 0, -2.6]} size={[0.15, 0.9 + (i % 2) * 0.15, 0.62]} surf={{c: ["#c0392b", "#2e86c1", "#e0b14a", "#3d8a5a"][i]}} />
    ))}
    <Cyl at={[-1.25, 0, -2.4]} r={0.26} r2={0.3} h={0.42} surf={{c: "#c96f4a"}} />
    {[0, 1, 2, 3, 4].map((i) => (
      <Ball key={i} at={[-1.25 + Math.sin(i * 1.3) * 0.18, 0.62 + (i % 3) * 0.12, -2.4 + Math.cos(i * 1.3) * 0.12]} r={0.2} surf={{c: "#4f9a46"}} />
    ))}
    {night ? (
      <>
        <Pole from={[1.2, 0, -2.0]} to={[1.05, 1.5, -1.9]} r={0.05} surf={{c: "#2a2a30"}} />
        <Cyl at={[0.95, 1.36, -1.8]} r={0.34} r2={0.12} h={0.34} surf={{c: "#e0b14a"}} />
        <Lamp at={[0.95, 1.32, -1.75]} power={3.2} glow={0.6} />
      </>
    ) : (
      <Lamp at={[-2.3, 2.6, -2.8]} kind="none" color="#ffd9a0" power={5} glow={0} />
    )}
    {children}
  </>
);

/* S1: "Jam 07.00. | POV: hari ini | hari terakhir lo." */
const S1: React.FC = () => {
  const f = useSceneFrame();
  const {len} = useScene();
  return (
    <Stage
      look="kartun"
      light="siang"
      exposure={0.95}
      sky={["#ffd9a0", "#ffe9c8"]}
      cam={[
        {f: 0, pos: [-0.12, 1.75, 1.05], at: [-0.15, 0.1, -0.6]},
        {f: len, pos: [-0.1, 1.45, 0.75], at: [-0.12, 0.1, -0.6], ease: "io"},
      ]}
    >
      <HomeDesk>
        <Phone pos={[0.05, PD / 2 + 0.001, -0.55]} rot={PHONE_FLAT} ui={{kind: "alarm", time: "07:00"}} buzz={f < 40 ? 1 : 0} />
        <Mug at={[-0.42, 0, -0.85]} steam={1} />
        <Box at={[0.75, 0, -0.9]} size={[0.62, 0.05, 0.85]} surf={{c: "#f3efe6", tex: "paper", tile: 0.6}} />
      </HomeDesk>
    </Stage>
  );
};

/* S2: "Dan tangan lo | udah otomatis | buka Slack." */
const S2: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const lift = easeIO(ramp(f, 2, Math.max(10, cueAt(1) - 2)));
  const flat: V3 = [0.05, PD / 2 + 0.001, -0.55];
  const held: V3 = [0.1, 1.55, 0.55];
  const pos = lerp3(flat, held, lift);
  const rot: V3 = [lerp(-90, -8, lift), 0, lerp(0, -4, lift)];
  const ui: PhoneUI = f < cueAt(2) ? {kind: "lock", time: "07:01"} : {kind: "chat"};
  return (
    <Stage
      look="kartun"
      light="siang"
      exposure={0.95}
      sky={["#ffd9a0", "#ffe9c8"]}
      cam={[
        {f: 0, pos: [0.05, 2.45, 1.95], at: [0.05, 0.4, -0.4]},
        {f: cueAt(1), pos: [0.1, 1.95, 2.2], at: [0.1, 1.45, 0.4], ease: "io"},
        {f: len, pos: [0.1, 1.9, 1.9], at: [0.1, 1.48, 0.45], ease: "io"},
      ]}
    >
      <HomeDesk>
        {lift < 0.02 ? <Phone pos={flat} rot={PHONE_FLAT} ui={ui} /> : <HeldPhone pos={pos} rot={rot} ui={ui} />}
        <Mug at={[-0.62, 0, -0.75]} steam={0.95} />
      </HomeDesk>
    </Stage>
  );
};

/* ---------- set B: the narrator's desk next to yours (macro, office) ---------- */

const OfficeBack: React.FC = () => (
  <>
    <Box at={[0, -0.3, -1]} size={[9, 0.3, 5]} surf={{c: "#b9a68a", tex: "planks", tile: 2.2}} cast={false} />
    <Box at={[0, -0.3, -3.4]} size={[12, 8, 0.2]} surf={{c: "#9fb3c8", tex: "plaster", tile: 2.5}} />
    <Window at={[-1.8, 0.6, -3.28]} w={3.2} h={3.4} glass="#cfe6f5" glow={0.9} />
    {/* far city through the window */}
    {[0, 1, 2, 3].map((i) => (
      <Box key={i} at={[-3.1 + i * 0.7, 0.6, -3.25]} size={[0.5, 1.2 + (i % 2) * 0.9, 0.02]} surf={{c: "#8fa6bd", glow: 0.3}} ink={false} />
    ))}
    <Lamp at={[0, 3.2, -1]} kind="none" color="#f4f7ff" power={5} glow={0} />
  </>
);

const Keyboard: React.FC<{at: V3}> = ({at}) => (
  <group position={at}>
    <Box at={[0, 0, 0]} size={[1.5, 0.07, 0.5]} surf={{c: "#2b2e36"}} />
    {[0, 1, 2, 3].map((r) => (
      <Box key={r} at={[0, 0.07, -0.16 + r * 0.11]} size={[1.36, 0.02, 0.07]} surf={{c: "#4a4e5a"}} ink={false} />
    ))}
  </group>
);

/* S3: "Gua nggak lagi nakut-nakutin. | Gua sama kayak lo." */
const S3: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  const tap = (i: number) => Math.max(0, Math.sin(t * 13 + i * 1.7)) * 0.05;
  const same = f >= cueAt(1);
  return (
    <Stage
      look="kartun"
      light="siang"
      cam={[
        {f: 0, pos: [-0.3, 3.0, 2.3], at: [0.0, 0.5, -0.9]},
        {f: cueAt(1), pos: [0.2, 2.6, 1.6], at: [0.75, 0.1, -0.7], ease: "cut"},
        {f: len, pos: [0.4, 2.3, 1.3], at: [0.9, 0.05, -0.65], ease: "io"},
      ]}
    >
      <OfficeBack />
      {/* the narrator's monitor */}
      <Box at={[0.15, 0, -1.9]} size={[0.5, 0.05, 0.35]} surf={{c: "#22242c"}} />
      <Box at={[0.15, 0.05, -1.95]} size={[0.12, 0.6, 0.08]} surf={{c: "#22242c"}} />
      <Box at={[0.15, 0.55, -1.92]} size={[2.1, 1.25, 0.08]} surf={{c: "#16171d"}} />
      <Screen w={1.98} h={1.13} id="sheet" pos={[0.15, 1.175, -1.875]} px={640} draw={drawSheet} />
      {/* a sticky note on the monitor */}
      <Box at={[1.05, 1.42, -1.86]} size={[0.3, 0.3, 0.01]} surf={{c: "#ffe27a"}} />
      <Keyboard at={[0.15, 0, -0.75]} />
      <Hand at={[-0.2, 0.17 + tap(0), -0.2]} yaw={8} pitch={8} curl={0.45} skin={SKIN_NARR} sleeve={SLEEVE_NARR} left />
      <Hand at={[0.55, 0.17 + tap(2), -0.2]} yaw={-8} pitch={8} curl={0.45} skin={SKIN_NARR} sleeve={SLEEVE_NARR} />
      {/* his phone shows the same 47 */}
      <Phone pos={[1.0, PD / 2 + 0.001, -0.5]} rot={[-90, -12, 0]} ui={same ? {kind: "lock", time: "07:40"} : {kind: "off"}} buzz={same && f < cueAt(1) + 12 ? 1 : 0} />
      <Mug at={[-0.95, 0, -0.75]} c="#2f3a4f" steam={0.8} />
    </Stage>
  );
};

const drawSheet: Draw = (g, w, h) => {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#1f7a48";
  g.fillRect(0, 0, w, 44);
  text(g, "Target_Q4_final_v3.xlsx", 16, 22, 22, "#fff", 700);
  g.strokeStyle = "#d8dce3";
  g.lineWidth = 1;
  for (let x = 0; x < w; x += 90) {
    g.beginPath();
    g.moveTo(x, 44);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 44; y < h; y += 30) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  g.fillStyle = "#3a3f4a";
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 7; c++) {
      if ((r * 7 + c) % 3) g.fillRect(10 + c * 90, 52 + r * 30, 30 + ((r * 13 + c * 7) % 40), 12);
    }
  }
};

/* ---------- set C: the office desk of Dimas (normal scale) ---------- */

const DX = 0.0;
const DESK_H = 0.75;

const DimasDesk: React.FC<{memory: boolean; f: number}> = ({memory, f}) => {
  const sway = Math.sin(f / 30 * 1.4) * (memory ? 0 : 4);
  return (
    <>
      <Room w={7} d={4} h={3.2} wall={{c: memory ? "#d8c7a8" : "#a9b8c8", tex: "plaster", tile: 2}} floor={{c: "#8a8f98", tex: "tiles", tile: 0.6}} sides="" />
      <Box at={[0, -0.1, 3]} size={[9, 0.1, 6]} surf={{c: "#8a8f98", tex: "tiles", tile: 0.6}} cast={false} />
      <Window at={[-2.1, 0.9, -1.88]} w={1.4} h={1.5} glass={memory ? "#ffe0a8" : "#cfe6f5"} glow={0.9} />
      {/* partition and desk */}
      <Box at={[DX, 0, -1.25]} size={[1.9, 1.25, 0.06]} surf={{c: "#6d7f96", tex: "cloth", tile: 0.4}} />
      <Box at={[DX, DESK_H - 0.04, -0.85]} size={[1.7, 0.04, 0.75]} surf={{c: "#e8e2d6"}} />
      <Box at={[DX - 0.8, 0, -0.85]} size={[0.05, DESK_H - 0.04, 0.7]} surf={{c: "#5a5f6a"}} />
      <Box at={[DX + 0.8, 0, -0.85]} size={[0.05, DESK_H - 0.04, 0.7]} surf={{c: "#5a5f6a"}} />
      {/* monitor */}
      <Box at={[DX + 0.1, DESK_H, -1.05]} size={[0.22, 0.02, 0.16]} surf={{c: "#22242c"}} />
      <Box at={[DX + 0.1, DESK_H + 0.02, -1.08]} size={[0.05, 0.2, 0.03]} surf={{c: "#22242c"}} />
      <Box at={[DX + 0.1, DESK_H + 0.17, -1.07]} size={[0.62, 0.38, 0.03]} surf={{c: "#16171d"}} />
      {memory ? <Screen w={0.57} h={0.33} id="sheet-m" pos={[DX + 0.1, DESK_H + 0.36, -1.053]} px={512} draw={drawSheet} /> : null}
      {/* the wall calendar: Q4 */}
      <Box at={[DX + 1.35, 1.35, -1.9]} size={[0.5, 0.6, 0.02]} surf={{c: "#f6f2ea"}} />
      <Box at={[DX + 1.35, 1.8, -1.885]} size={[0.5, 0.15, 0.02]} surf={{c: "#c0392b"}} ink={false} />
      {memory ? (
        <>
          <Cyl at={[DX - 0.45, DESK_H, -0.8]} r={0.045} h={0.1} surf={{c: "#e0703a"}} />
          <Cyl at={[DX + 0.6, DESK_H, -1.0]} r={0.06} r2={0.07} h={0.08} surf={{c: "#c96f4a"}} />
          <Ball at={[DX + 0.6, DESK_H + 0.15, -1.0]} r={0.09} surf={{c: "#4f9a46"}} />
        </>
      ) : (
        <>
          {/* the empty chair, pushed in, his lanyard over the backrest */}
          <Box at={[DX - 0.15, 0, -0.35]} size={[0.06, 0.45, 0.06]} surf={{c: "#2a2a30"}} />
          <Box at={[DX - 0.15, 0.45, -0.35]} size={[0.5, 0.07, 0.48]} surf={{c: "#33363f", tex: "cloth", tile: 0.3}} />
          <Box at={[DX - 0.15, 0.5, -0.12]} size={[0.5, 0.55, 0.07]} surf={{c: "#33363f", tex: "cloth", tile: 0.3}} />
          <group position={[DX - 0.15, 1.05, -0.07]} rotation={[deg(sway * 0.2), 0, deg(sway)]}>
            <Pole from={[-0.08, 0, 0]} to={[-0.02, -0.3, 0.03]} r={0.007} surf={{c: "#c0392b"}} ink={false} />
            <Pole from={[0.08, 0, 0]} to={[0.02, -0.3, 0.03]} r={0.007} surf={{c: "#c0392b"}} ink={false} />
            <Box at={[0, -0.43, 0.025]} size={[0.096, 0.136, 0.006]} surf={{c: "#1d1d24"}} ink={false} />
            <Box at={[0, -0.425, 0.03]} size={[0.084, 0.124, 0.006]} surf={{c: "#f6f6f6"}} ink={false} />
            <Box at={[0, -0.36, 0.034]} size={[0.084, 0.03, 0.002]} surf={{c: "#5b4bd6"}} ink={false} />
            <Box at={[0, -0.4, 0.034]} size={[0.04, 0.045, 0.002]} surf={{c: "#9aa5b5"}} ink={false} />
          </group>
        </>
      )}
      <Lamp at={[0, 2.9, 0.5]} kind="none" color={memory ? "#ffd9a0" : "#eef3ff"} power={4} glow={0} />
    </>
  );
};

/* S4: "Tiga bulan lalu, | temen satu tim gua, Dimas, | 29 tahun, bilang: | "Santai, NANTI abis Q4."" */
const S4: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  const nanti = cueAt(3);
  return (
    <Stage
      look="kartun"
      light="kenangan"
      cam={[
        {f: 0, pos: [0.3, 1.5, 3.4], at: [0.1, 1.15, -0.3]},
        {f: nanti, pos: [0.2, 1.48, 2.9], at: [0.05, 1.2, -0.3], ease: "io"},
        {f: len, pos: [0.15, 1.45, 2.6], at: [0.0, 1.25, -0.3], ease: "io"},
      ]}
    >
      <DimasDesk memory f={f} />
      <Toon who={DIMAS} x={-0.25} z={-0.3} pose={f < nanti ? P.talk(t, 5) : P.shrug(t, 5)} expr={f < nanti ? "happy" : "smug"} item={f < nanti ? "cup" : "none"} />
    </Stage>
  );
};

/* S5: "Q4-nya dateng. | Dimasnya nggak." */
const S5: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  return (
    <Stage
      look="kartun"
      light="dalam"
      exposure={0.85}
      sky={["#8a97a8", "#c9d2dc"]}
      cam={[
        {f: 0, pos: [0.45, 1.45, 2.4], at: [0.2, 1.05, -0.9]},
        {f: cueAt(1), pos: [0.3, 1.25, 1.6], at: [-0.1, 0.85, -0.3], ease: "cut"},
        {f: len, pos: [0.22, 1.2, 1.2], at: [-0.12, 0.8, -0.2], ease: "io"},
      ]}
    >
      <DimasDesk memory={false} f={f} />
    </Stage>
  );
};

/* ---------- set D: your desk at the office, the meeting (macro) ---------- */

const drawMeeting =
  (sec: number, slide: boolean): Draw =>
  (g, w, h) => {
    g.fillStyle = "#1c1d24";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#2a2c36";
    g.fillRect(0, 0, w, 50);
    text(g, '"Quick sync" mingguan', 18, 26, 24, "#fff", 700);
    const hh = Math.floor(sec / 3600);
    const mm = Math.floor((sec % 3600) / 60);
    const ss = Math.floor(sec % 60);
    g.fillStyle = RED;
    rr(g, w - 150, 10, 132, 32, 16);
    g.fill();
    text(g, `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`, w - 84, 27, 22, "#fff", 800, "center");
    const names = ["Bos", "Rina", "Klien", "Andre", "Sari", "Lo"];
    const cols = ["#e0703a", "#3e7cb1", "#6a6f7a", "#27ae60", "#8e44ad", "#d68910"];
    if (!slide) {
      names.forEach((n, i) => {
        const x = 18 + (i % 3) * ((w - 36) / 3);
        const y = 62 + Math.floor(i / 3) * ((h - 74) / 2);
        const tw = (w - 36) / 3 - 10;
        const th = (h - 74) / 2 - 10;
        g.fillStyle = "#30323d";
        rr(g, x, y, tw, th, 12);
        g.fill();
        g.fillStyle = cols[i];
        g.beginPath();
        g.arc(x + tw / 2, y + th / 2 - 10, 46, 0, Math.PI * 2);
        g.fill();
        text(g, n[0], x + tw / 2, y + th / 2 - 8, 44, "#fff", 800, "center");
        text(g, n === "Klien" ? "Klien (kamera mati)" : n, x + 12, y + th - 18, 20, "#ffffffcc", 600);
      });
    } else {
      // the shared slide, nobody looking
      g.fillStyle = "#f6f6f2";
      rr(g, 18, 62, w - 210, h - 80, 8);
      g.fill();
      text(g, "UPDATE MINGGUAN v7 FINAL (2)", 40, 100, 28, "#1d1d24", 800);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = "#9aa1ad";
        g.fillRect(48, 140 + i * 40, 160 + ((i * 97) % 260), 14);
      }
      g.fillStyle = "#3e7cb1";
      [70, 110, 60, 140, 90].forEach((v, i) => g.fillRect(380 + i * 40, h - 40 - v, 26, v));
      names.slice(0, 4).forEach((n, i) => {
        const y = 62 + i * 92;
        g.fillStyle = "#30323d";
        rr(g, w - 180, y, 162, 84, 10);
        g.fill();
        g.fillStyle = cols[i];
        g.beginPath();
        g.arc(w - 140, y + 42, 24, 0, Math.PI * 2);
        g.fill();
        text(g, n, w - 106, y + 42, 20, "#fff", 700);
      });
      g.fillStyle = "#111";
      rr(g, 30, h - 64, 330, 40, 10);
      g.fill();
      text(g, "Dilihat klien: 0 kali", 46, h - 44, 22, "#ff8a80", 700);
    }
  };

const MeetingDesk: React.FC<{sec: number; slide: boolean; steam: number; children?: React.ReactNode}> = ({sec, slide, steam, children}) => (
  <>
    <OfficeBack />
    <Laptop at={[0, 0, -1.0]} id={`meet|${Math.floor(sec)}|${slide}`} draw={drawMeeting(sec, slide)} />
    <Mug at={[-1.05, 0, -0.55]} steam={steam} />
    <Box at={[1.0, 0, -0.45]} size={[0.55, 0.04, 0.75]} surf={{c: "#f3efe6", tex: "paper", tile: 0.6}} />
    {children}
  </>
);

/** The meeting timer runs fast while the clock jumps (scenes 6-8 cover 09:30 to 11:00 = 90 minutes). */
const meetSec = (scene: number, f: number, len: number) => {
  const c = CLOCK[scene];
  return (lerp(c.a, c.b, clamp01(f / len)) - 570) * 60 + ((f * 7) % 60);
};

/* S6: "Jam 9. | Meeting "quick sync" | sembilan puluh menit." */
const S6: React.FC = () => {
  const f = useSceneFrame();
  const {len} = useScene();
  return (
    <Stage look="kartun" light="siang" cam={[{f: 0, pos: [0.0, 1.55, 1.9], at: [0.0, 0.62, -1.3]}, {f: len, pos: [0.0, 1.35, 1.35], at: [0.0, 0.62, -1.3], ease: "io"}]}>
      <MeetingDesk sec={meetSec(5, f, len)} slide={false} steam={0.6} />
    </Stage>
  );
};

/* S7: "Slide yang klien aja | nggak buka." */
const S7: React.FC = () => {
  const f = useSceneFrame();
  const {len} = useScene();
  return (
    <Stage look="kartun" light="siang" cam={[{f: 0, pos: [0.0, 1.2, 1.5], at: [0.0, 0.64, -1.3]}, {f: len, pos: [0.0, 1.15, 1.25], at: [0.0, 0.64, -1.3], ease: "io"}]}>
      <MeetingDesk sec={meetSec(6, f, len)} slide steam={0.35} />
    </Stage>
  );
};

/* S8: "Lo yakin ini | yang mau lo kerjain | di jam-jam terakhir?" */
const S8: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  return (
    <Stage
      look="kartun"
      light="siang"
      cam={[
        {f: 0, pos: [0.1, 2.5, 2.6], at: [-0.3, 0.4, -0.8]},
        {f: cueAt(2), pos: [-0.4, 1.6, 1.5], at: [-0.9, 0.35, -0.55], ease: "io"},
        {f: len, pos: [-0.55, 1.3, 1.05], at: [-1.0, 0.35, -0.55], ease: "io"},
      ]}
    >
      <MeetingDesk sec={meetSec(7, f, len)} slide steam={0} />
    </Stage>
  );
};

/* ---------- the call (macro, same desk) ---------- */

/* S9: "Jam 12. | Nyokap telepon. | Lo reject." */
const S9: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const ring = cueAt(1);
  const rej = cueAt(2);
  const swipe = easeIO(ramp(f, rej, 12));
  const ui: PhoneUI = f < rej + 12 ? {kind: "call", p: swipe} : {kind: "declined", p: 0};
  const handIn = easeIO(ramp(f, rej - 14, 14));
  const tip: V3 = [lerp(0.12, -0.08, swipe), 0.13, -0.15];
  return (
    <Stage look="kartun" light="siang" cam={[{f: 0, pos: [0.12, 1.3, 0.25], at: [0.05, 0.0, -0.45]}, {f: len, pos: [0.08, 1.12, 0.12], at: [0.05, 0.0, -0.45], ease: "io"}]}>
      <MeetingDesk sec={meetSec(7, len, len)} slide={false} steam={0}>
        <Phone pos={[0.05, PD / 2 + 0.001, -0.45]} rot={PHONE_FLAT} ui={f < ring ? {kind: "off"} : ui} buzz={f >= ring && f < rej ? 1 : 0} />
        {handIn > 0 ? <Hand at={lerp3([0.5, 0.25, 1.4], [tip[0] + 0.1, tip[1] + 0.06, tip[2] + 0.5], handIn)} yaw={-6} pitch={14} curl={0.8} point /> : null}
      </MeetingDesk>
    </Stage>
  );
};

/* S10: ""NANTI gua telepon balik."" (silence, clock frozen) */
const S10: React.FC = () => {
  const f = useSceneFrame();
  const {len} = useScene();
  return (
    <Stage look="kartun" light="siang" cam={[{f: 0, pos: [0.05, 1.55, -0.2], at: [0.05, 0.0, -0.5], fov: 40}, {f: len, pos: [0.05, 1.35, -0.25], at: [0.05, 0.0, -0.5], fov: 40, ease: "io"}]}>
      <MeetingDesk sec={meetSec(7, 1, 1)} slide={false} steam={0}>
        <Phone pos={[0.05, PD / 2 + 0.001, -0.45]} rot={PHONE_FLAT} ui={{kind: "declined", p: ramp(f, 4, 10)}} />
      </MeetingDesk>
    </Stage>
  );
};

/* S11: "Itu kata paling mahal | yang pernah lo ucapin." */
const S11: React.FC = () => {
  const f = useSceneFrame();
  const {len} = useScene();
  return (
    <Stage
      look="kartun"
      light="siang"
      filter={`saturate(${lerp(1, 0.45, ramp(f, 0, len))})`}
      cam={[{f: 0, pos: [0.6, 1.1, 0.4], at: [0.05, 0.0, -0.5], fov: 40}, {f: len, pos: [0.35, 0.8, 0.1], at: [0.05, 0.0, -0.5], fov: 40, ease: "io"}]}
    >
      <MeetingDesk sec={meetSec(7, 1, 1)} slide={false} steam={0}>
        <Phone pos={[0.05, PD / 2 + 0.001, -0.45]} rot={PHONE_FLAT} ui={{kind: "declined", p: 1}} />
      </MeetingDesk>
    </Stage>
  );
};

/* ---------- set E: the traffic jam at dusk (normal scale) ---------- */

const Car: React.FC<{at: V3; c: string; brake?: number}> = ({at, c, brake = 1}) => {
  const [x, y, z] = at;
  return (
    <group>
      <Box at={[x, y + 0.25, z]} size={[1.8, 0.65, 4.3]} surf={{c}} />
      <Box at={[x, y + 0.9, z + 0.25]} size={[1.6, 0.55, 2.3]} surf={{c: "#28324a"}} />
      <Box at={[x, y + 1.43, z + 0.25]} size={[1.62, 0.06, 2.1]} surf={{c}} />
      {[-0.95, 0.95].flatMap((sx) => [-1.35, 1.35].map((sz) => <Ball key={`${sx}${sz}`} at={[x + sx * 0.9, y + 0.3, z + sz]} r={0.3} surf={{c: "#1a1a1e"}} />))}
      {[-0.62, 0.62].map((sx) => (
        <Box key={sx} at={[x + sx, y + 0.68, z + 2.15]} size={[0.34, 0.13, 0.04]} surf={{c: "#ff2a1a", glow: 0.6 + 0.4 * brake}} ink={false} />
      ))}
    </group>
  );
};

const JAM: {x: number; z: number; c: string}[] = [
  {x: 0, z: 0, c: "#c0392b"},
  {x: 0, z: -6, c: "#2e86c1"},
  {x: 0, z: -12, c: "#d9d4c8"},
  {x: 0, z: -18, c: "#3d8a5a"},
  {x: 2.6, z: -3, c: "#e0b14a"},
  {x: 2.6, z: -9, c: "#5a5f6a"},
  {x: 2.6, z: -15, c: "#8e44ad"},
  {x: -2.6, z: -2, c: "#f2f0ea"},
  {x: -2.6, z: -8, c: "#c96f4a"},
  {x: -2.6, z: -14, c: "#2f3346"},
];

const Traffic: React.FC<{skip?: number}> = ({skip = -1}) => (
  <>
    <Box at={[0, -0.1, -20]} size={[9.5, 0.1, 80]} surf={{c: "#4a4c55", tex: "dirt", tile: 3}} cast={false} />
    {[-1.3, 1.3].map((lx) =>
      [...Array(14)].map((_, i) => <Box key={`${lx}${i}`} at={[lx, 0, -i * 4]} size={[0.12, 0.01, 1.6]} surf={{c: "#e8e2d0"}} ink={false} cast={false} />),
    )}
    {JAM.map((c, i) => (i === skip ? null : <Car key={i} at={[c.x, 0, c.z]} c={c.c} />))}
    {[-1, 1].map((sd) =>
      [...Array(7)].map((_, i) => (
        <Box key={`${sd}${i}`} at={[sd * (7 + (i % 2)), 0, -6 - i * 7]} size={[3.5, 6 + ((i * 5) % 7) * 1.6, 4]} surf={{c: ["#5a4a6a", "#6a5a72", "#4a3f5c"][i % 3], tex: "plaster", tile: 2}} />
      )),
    )}
    {/* street lamps */}
    {[0, 1, 2].map((i) => (
      <group key={i}>
        <Pole from={[4.8, 0, -4 - i * 10]} to={[4.8, 5, -4 - i * 10]} r={0.08} surf={{c: "#2a2a30"}} />
        <Pole from={[4.8, 5, -4 - i * 10]} to={[3.8, 5.1, -4 - i * 10]} r={0.06} surf={{c: "#2a2a30"}} />
        <Lamp at={[3.8, 4.95, -4 - i * 10]} color="#ffcf8a" power={5} glow={0.8} />
      </group>
    ))}
  </>
);

/* S12: "Memento mori | itu bukan nyuruh lo resign." */
const S12: React.FC = () => {
  const {len} = useScene();
  return (
    <Stage
      look="kartun"
      light="senja"
      sun={[0, 2, -8]}
      shadowSize={14}
      cam={[{f: 0, pos: [1.4, 2.6, 8.5], at: [0.6, 1.2, -6]}, {f: len, pos: [1.2, 2.3, 7.0], at: [0.5, 1.1, -6], ease: "io"}]}
    >
      <Traffic />
    </Stage>
  );
};

/* S13: "Cuma ngingetin: | hidup lo punya deadline, | dan itu satu-satunya | yang nggak bisa di-extend." */
const CarSide: React.FC<{f: number}> = ({f}) => {
  const t = f / 30;
  const c = "#c0392b";
  return (
    <>
      <Traffic skip={0} />
      {/* our car seen from its right side: the door, the window frame, the driver */}
      <group position={[0.95, 0, 0.5]}>
        <Box at={[0, 0.25, -0.2]} size={[0.06, 0.72, 2.6]} surf={{c}} />
        <Box at={[0, 1.45, -0.2]} size={[0.06, 0.08, 2.4]} surf={{c}} />
        <Pole from={[0, 0.97, -1.45]} to={[0, 1.47, -1.05]} r={0.05} surf={{c}} />
        <Pole from={[0, 0.97, 0.75]} to={[0, 1.47, 0.75]} r={0.05} surf={{c}} />
        {/* dashboard and the cold coffee on it */}
        <Box at={[-0.6, 0.85, -1.0]} size={[1.2, 0.14, 0.4]} surf={{c: "#2a2a30"}} />
        <Cyl at={[-0.2, 0.99, -0.95]} r={0.05} h={0.13} surf={{c: "#f3efe6"}} />
        <Cyl at={[-0.2, 1.12, -0.95]} r={0.053} h={0.015} surf={{c: "#3a2a1e"}} />
      </group>
      <Toon who={LO} x={0.15} z={0.1} y={-0.18} pose={{...P.idle(t, 7), armL: [55, 70], armR: [55, 70], blink: 0.35 + 0.3 * Math.max(0, Math.sin(t * 0.9))}} expr="tired" />
      {/* the glass: a faint sunset reflection over the face */}
      <GlassPane at={[0.98, 0.97, 0.3]} w={2.2} h={0.48} />
      <Lamp at={[0.3, 1.1, -0.6]} kind="none" color="#ffb36b" power={1.2} glow={0} />
    </>
  );
};

const GlassPane: React.FC<{at: V3; w: number; h: number}> = ({at, w, h}) => {
  const st = useStage();
  if (st.probe !== null) return null;
  return (
    <group position={[at[0], at[1] + h / 2, at[2]]} rotation={[0, Math.PI / 2, 0]}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#ffb880" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <mesh position={[-0.3, 0, 0.001]} rotation={[0, 0, deg(-35)]}>
        <planeGeometry args={[0.1, h * 1.6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
};

const S13: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  return (
    <Stage
      look="kartun"
      light="senja"
      sun={[6, 2.5, 3]}
      cam={[
        {f: 0, pos: [3.4, 1.25, -0.2], at: [0.15, 1.12, -0.2]},
        {f: cueAt(2), pos: [3.2, 1.22, -0.16], at: [0.15, 1.12, -0.16], ease: "io"},
        {f: len, pos: [2.95, 1.2, -0.12], at: [0.15, 1.12, -0.12], ease: "io"},
      ]}
    >
      <CarSide f={f} />
    </Stage>
  );
};

/* ---------- night at home (macro) ---------- */

/* S14: "Sebelum jam 12 malem: | telepon nyokap lo." */
const S14: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const lift = easeIO(ramp(f, cueAt(1) - 6, 16));
  const flat: V3 = [0.05, PD / 2 + 0.001, -0.55];
  const held: V3 = [0.1, 1.55, 0.55];
  return (
    <Stage
      look="kartun"
      light="malam"
      exposure={1.05}
      cam={[
        {f: 0, pos: [0.05, 2.5, 1.9], at: [0.0, 0.35, -0.6]},
        {f: cueAt(1), pos: [0.05, 2.4, 1.8], at: [0.0, 0.4, -0.5], ease: "io"},
        {f: len, pos: [0.1, 1.95, 2.1], at: [0.1, 1.42, 0.4], ease: "io"},
      ]}
    >
      <HomeDesk night>
        {lift < 0.02 ? (
          <Phone pos={flat} rot={PHONE_FLAT} ui={{kind: "off"}} />
        ) : (
          <HeldPhone pos={lerp3(flat, held, lift)} rot={[lerp(-90, -8, lift), 0, lerp(0, -4, lift)]} ui={{kind: "dial"}} />
        )}
        <Mug at={[-0.62, 0, -0.75]} c="#e8c56a" steam={0.45} />
      </HomeDesk>
    </Stage>
  );
};

/* S15: "Sekarang, | bukan NANTI." */
const S15: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const on = cueAt(1) - 6;
  return (
    <Stage look="kartun" light="malam" exposure={1.05} cam={[{f: 0, pos: [0.1, 1.85, 1.75], at: [0.1, 1.48, 0.45]}, {f: len, pos: [0.1, 1.8, 1.5], at: [0.1, 1.5, 0.45], ease: "io"}]}>
      <HomeDesk night>
        <HeldPhone pos={[0.1, 1.55, 0.55]} rot={[-8, 0, -4]} ui={f < on ? {kind: "dial"} : {kind: "connected", p: 1 + (f - on) / 30}} />
        <Mug at={[-0.62, 0, -0.75]} c="#e8c56a" steam={0.45} />
      </HomeDesk>
    </Stage>
  );
};

/* S16: "Kopinya masih anget. | Minum." then the closing line */
const S16: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const lift = easeIO(ramp(f, cueAt(1) - 4, 26));
  const mug: V3 = lerp3([-0.25, 0, -0.55], [-0.1, 0.9, 0.55], lift);
  const endAt = len - 80;
  const k = ramp(f, endAt, 18);
  return (
    <Stage
      look="kartun"
      light="malam"
      exposure={1.05}
      cam={[{f: 0, pos: [0.0, 2.2, 1.9], at: [-0.2, 0.35, -0.5]}, {f: len, pos: [-0.05, 1.9, 1.7], at: [-0.15, 0.55, -0.3], ease: "io"}]}
      overlay={
        k > 0 ? (
          <AbsoluteFill style={{backgroundColor: `rgba(8,8,12,${0.88 * k})`, alignItems: "center", justifyContent: "center"}}>
            <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 84, lineHeight: 1.2, color: "#f6f1e6", textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 20}px)`, marginTop: -120}}>
              Hari ini pasti.
              <br />
              <span style={{color: "#ffb36b"}}>Besok belum tentu.</span>
            </div>
          </AbsoluteFill>
        ) : null
      }
    >
      <HomeDesk night>
        <Phone pos={[0.55, PD / 2 + 0.001, -0.75]} rot={[-90, -10, 0]} ui={{kind: "connected", p: 6 + f / 30}} />
        <Mug at={mug} c="#e8c56a" steam={0.45} />
        <MugGrip at={mug} />
      </HomeDesk>
    </Stage>
  );
};

export const HariTerakhir: React.FC<{narration?: string}> = ({narration}) => (
  <AbsoluteFill>
    <Film
      scenes={SCENES}
      cues={CUES}
      kinds={["cut", "fade", "fade", "fade", "fade", "cut", "cut", "cut", "cut", "cut", "fade", "cut", "fade", "cut", "cut"]}
      narration={narration}
      render={(i) => [<S1 key={0} />, <S2 key={1} />, <S3 key={2} />, <S4 key={3} />, <S5 key={4} />, <S6 key={5} />, <S7 key={6} />, <S8 key={7} />, <S9 key={8} />, <S10 key={9} />, <S11 key={10} />, <S12 key={11} />, <S13 key={12} />, <S14 key={13} />, <S15 key={14} />, <S16 key={15} />][i]}
    />
    <Clock />
  </AbsoluteFill>
);
