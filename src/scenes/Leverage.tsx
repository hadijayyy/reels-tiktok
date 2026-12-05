import React from "react";
import {AbsoluteFill} from "remotion";
import {Film, pop, useScene} from "../story/StoryKit";
import {useSceneFrame} from "../camera/Transitions";
import {FONT} from "../styles/palette";
import {Box, CamKey, Cyl, Fx, Ground, Label3D, Lamp, P, Pole, Pose, Room, SKIN, Shelf, Sign, Stage, Surf, Table, Toon, Tree, V3, Who, Window} from "../cartoon";
import {CUES, SCENES} from "./leverageTiming";

/*
 * "Lo Bisa Benar soal Bitcoin, tapi Tetap Bangkrut" (finance explainer, user's script).
 * Four sets: the trader's desk at night (hook, POV 1, closing), the market wall with a falling price line and
 * traders falling like dominoes (POV 2, with the 4 December 2026 liquidation figure), a rainy park where a spot
 * investor holds her coin under an umbrella (POV 3), and a cliff with two climbers, one roped (risk management).
 * Coins are plain gold discs: no logos.
 */

/* ---------- cast ---------- */

const TRADER: Who = {name: "trader", skin: SKIN.tan, shirt: "#2f3346", pants: "#23252f", hair: "spiky", hairColor: "#1c1512", seed: 61};
const SPOT: Who = {name: "investor spot", skin: SKIN.tan, shirt: "#5a8f7a", pants: "#3a3d52", skirt: "#3d5a6e", hat: "hijab", hatColor: "#d9a441", seed: 62};
const CLIMB_A: Who = {name: "pendaki bertali", skin: SKIN.light, shirt: "#e0703a", pants: "#3a4356", hat: "helmet", hatColor: "#f2c230", sash: "#2a2a30", seed: 63};
const CLIMB_B: Who = {name: "pendaki tanpa tali", skin: SKIN.brown, shirt: "#4a7fc0", pants: "#3a3d52", hat: "helmet", hatColor: "#e8e4dc", seed: 64};
const CROWD: Who[] = [
  {name: "trader 1", skin: SKIN.light, shirt: "#c0392b", pants: "#2a2d3a", hair: "short", hairColor: "#2a1d16", seed: 71},
  {name: "trader 2", skin: SKIN.tan, shirt: "#2e86c1", pants: "#2a2d3a", hair: "long", hairColor: "#3a2616", skirt: "#2a2d3a", seed: 72},
  {name: "trader 3", skin: SKIN.brown, shirt: "#27ae60", pants: "#2a2d3a", hair: "curly", hairColor: "#1a1210", seed: 73},
  {name: "trader 4", skin: SKIN.light, shirt: "#8e44ad", pants: "#2a2d3a", hair: "side", hairColor: "#5a3a22", glasses: true, seed: 74},
  {name: "trader 5", skin: SKIN.tan, shirt: "#d68910", pants: "#2a2d3a", hair: "spiky", hairColor: "#1c1512", seed: 75},
  {name: "trader 6", skin: SKIN.dark, shirt: "#16a085", pants: "#2a2d3a", hair: "short", hairColor: "#111", seed: 76},
];

/* ---------- helpers ---------- */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (f: number, a: number, len: number) => clamp01((f - a) / len);
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
const easeIn = (k: number) => k * k * k;

const GOLD: Surf = {c: "#f2b632"};
const GREEN = "#22c55e";
const RED = "#ef3b2d";

/* ---------- props ---------- */

/** A stack of n gold coins standing on `at` (scale k pops it in or out). */
const Stack: React.FC<{at: V3; n: number; k?: number; c?: string}> = ({at, n, k = 1, c}) => {
  if (k <= 0.02) return null;
  const r = 0.085 * k;
  const h = 0.024 * k;
  return (
    <group>
      {[...Array(n)].map((_, i) => (
        <Cyl key={i} at={[at[0] + Math.sin(i * 2.3) * 0.006, at[1] + i * h, at[2]]} r={r} h={h * 0.92} surf={{c: c ?? GOLD.c}} seg={18} />
      ))}
    </group>
  );
};

/** A candle chart drawn on a screen plane: prices[0..shown] as rising/falling bars. */
const Chart: React.FC<{at: V3; w: number; h: number; prices: number[]; shown: number; yaw?: number; line?: boolean; thick?: number}> = ({at, w, h, prices, shown, yaw = 0, line = false, thick = 0.012}) => {
  const n = prices.length;
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const Y = (p: number) => -h / 2 + 0.06 + ((p - lo) / Math.max(1e-6, hi - lo)) * (h - 0.12);
  const step = (w - 0.1) / (n - 1);
  const X = (i: number) => -w / 2 + 0.05 + i * step;
  const items: React.ReactNode[] = [];
  const full = Math.floor(shown);
  for (let i = 1; i <= Math.min(n - 1, full); i++) {
    const a = prices[i - 1];
    const b = prices[i];
    const up = b >= a;
    if (line) {
      items.push(<Pole key={i} from={[X(i - 1), Y(a), 0.03]} to={[X(i), Y(b), 0.03]} r={thick * w} surf={{c: up ? GREEN : RED, glow: 0.3}} ink={false} />);
    } else {
      const y0 = Math.min(Y(a), Y(b));
      const bh = Math.max(0.012, Math.abs(Y(b) - Y(a)));
      items.push(<Box key={i} at={[X(i), y0, 0.03]} size={[step * 0.62, bh, 0.012]} surf={{c: up ? GREEN : RED, glow: 0.3}} ink={false} />);
    }
  }
  return (
    <group position={at} rotation={[0, (yaw * Math.PI) / 180, 0]}>
      {items}
    </group>
  );
};

/** An arrow made of a shaft and a cone, pointing up (dir 1) or down (dir -1), base at `at`. */
const Arrow: React.FC<{at: V3; len: number; dir: 1 | -1; c: string; k?: number}> = ({at, len, dir, c, k = 1}) => {
  if (k <= 0.02) return null;
  const L = len * k;
  const shaft = L * 0.62;
  const surf = {c, glow: 0.35};
  return dir === 1 ? (
    <group>
      <Box at={at} size={[0.1 * k, shaft, 0.1 * k]} surf={surf} />
      <Cyl at={[at[0], at[1] + shaft, at[2]]} r={0.2 * k} r2={0.001} h={L - shaft} surf={surf} seg={4} rot={[0, 45, 0]} />
    </group>
  ) : (
    <group>
      <Box at={[at[0], at[1] + (L - shaft), at[2]]} size={[0.1 * k, shaft, 0.1 * k]} surf={surf} />
      <Cyl at={[at[0], at[1] + (L - shaft), at[2]]} r={0.2 * k} r2={0.001} h={L - shaft} surf={surf} seg={4} rot={[180, 45, 0]} />
    </group>
  );
};

/* ---------- price series ---------- */

const RISE = [10, 10.4, 10.2, 10.8, 11.1, 10.9, 11.5, 11.9, 11.7, 12.3, 12.6, 12.9];
/** Up, then the market turns: the last bars fall about 10 % below the trader's entry (12.9). */
const TURN = [10, 10.4, 10.2, 10.8, 11.1, 10.9, 11.5, 11.9, 12.3, 12.9, 12.4, 12.0, 11.6, 11.2];

/* ---------- 2D overlays ---------- */

const Stamp: React.FC<{f: number; at: number; text: string}> = ({f, at, text}) => {
  const k = pop(f, at);
  if (k <= 0) return null;
  return (
    <AbsoluteFill style={{alignItems: "center", justifyContent: "center"}}>
      <div
        style={{
          marginTop: -260, padding: "18px 42px", border: "12px solid #e2302b", borderRadius: 22, color: "#e2302b",
          fontFamily: FONT, fontWeight: 800, fontSize: 112, letterSpacing: 4, background: "rgba(255,255,255,0.86)",
          transform: `rotate(-12deg) scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 1.4),
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

const Flash: React.FC<{f: number; at: number; c?: string}> = ({f, at, c = "#fff"}) => {
  const d = f - at;
  return d < 0 || d > 6 ? null : <AbsoluteFill style={{backgroundColor: c, opacity: 0.6 * (1 - d / 6)}} />;
};

/* ---------- set 1: the trader's desk at night ---------- */

const TX = -0.32; // trader
const TZ = -0.95;
const DESK_Y = 0.78;
const MON: V3 = [0.42, DESK_Y, -0.72]; // monitor base
const MON_YAW = -18;
const SCREEN = {w: 0.82, h: 0.52, y: DESK_Y + 0.5};
const COINS_Z = -0.32;

type DeskProps = {
  prices?: number[];
  shown?: number;
  stacks?: {at: V3; n: number; k: number; c?: string}[];
  pose?: Pose;
  expr?: Parameters<typeof Toon>[0]["expr"];
  item?: Parameters<typeof Toon>[0]["item"];
  children?: React.ReactNode;
};

const DeskSet: React.FC<DeskProps> = ({prices = RISE, shown = RISE.length, stacks = [], pose, expr = "neutral", item = "none", children}) => (
  <>
    <Room w={6} d={3} h={3.4} wall={{c: "#3b3f5c", tex: "plaster", tile: 2}} floor={{c: "#5a4636", tex: "planks", tile: 1.2}} sides="" />
    <Box at={[0, -0.1, 4]} size={[9, 0.1, 6]} surf={{c: "#5a4636", tex: "planks", tile: 1.2}} cast={false} ink={false} />
    <Window at={[-1.35, 1.25, -1.38]} w={1.0} h={1.1} glass="#16213e" glow={0.2} />
    {/* city lights in the window */}
    {[...Array(9)].map((_, i) => (
      <Box key={i} at={[-1.75 + (i % 3) * 0.28 + Math.sin(i * 3.1) * 0.05, 1.35 + Math.floor(i / 3) * 0.28, -1.36]} size={[0.05, 0.07, 0.01]} surf={{c: "#ffd97a", glow: 1}} ink={false} />
    ))}
    <Shelf at={[1.55, 0, -1.25]} w={0.9} h={1.8} />
    <Table at={[0.05, 0, -0.55]} w={1.9} d={0.85} h={DESK_Y} surf={{c: "#6a4a32", tex: "planks", tile: 0.6}} />
    {/* monitor */}
    <group>
      <Box at={MON} size={[0.22, 0.03, 0.16]} surf={{c: "#22242c"}} />
      <Box at={[MON[0], MON[1] + 0.03, MON[2] - 0.02]} size={[0.05, 0.22, 0.04]} surf={{c: "#22242c"}} />
      <Box at={[MON[0], SCREEN.y - SCREEN.h / 2 - 0.03, MON[2]]} size={[SCREEN.w + 0.06, SCREEN.h + 0.06, 0.04]} rot={MON_YAW} surf={{c: "#16171d"}} />
      <Box at={[MON[0] + Math.sin((MON_YAW * Math.PI) / 180) * 0.022, SCREEN.y - SCREEN.h / 2, MON[2] + Math.cos((MON_YAW * Math.PI) / 180) * 0.022]} size={[SCREEN.w, SCREEN.h, 0.005]} rot={MON_YAW} surf={{c: "#0b1220", glow: 0.1}} ink={false} />
      <Chart at={[MON[0] + Math.sin((MON_YAW * Math.PI) / 180) * 0.03, SCREEN.y, MON[2] + Math.cos((MON_YAW * Math.PI) / 180) * 0.03]} w={SCREEN.w} h={SCREEN.h} prices={prices} shown={shown} yaw={MON_YAW} />
    </group>
    {/* desk lamp and monitor glow */}
    <Pole from={[-0.75, DESK_Y, -0.75]} to={[-0.7, DESK_Y + 0.45, -0.68]} r={0.015} surf={{c: "#2a2a30"}} />
    <Cyl at={[-0.69, DESK_Y + 0.38, -0.66]} r={0.1} r2={0.04} h={0.1} surf={{c: "#c0392b"}} />
    <Lamp at={[-0.69, DESK_Y + 0.37, -0.64]} power={1.6} glow={0.4} />
    <Lamp at={[MON[0] - 0.1, SCREEN.y, MON[2] + 0.4]} kind="none" color="#7fb3ff" power={0.8} glow={0} />
    <Cyl at={[-0.55, DESK_Y, -0.32]} r={0.05} h={0.1} surf={{c: "#e8e2d2"}} />
    {stacks.map((s, i) => (
      <Stack key={i} at={s.at} n={s.n} k={s.k} c={s.c} />
    ))}
    <Toon who={TRADER} x={TX} z={TZ} pose={pose} expr={expr} item={item} />
    {children}
  </>
);

/** Camera on the desk: medium two-shot of the trader and his monitor. */
const deskCam = (len: number, push = 0.35, x = 0.05): CamKey[] => [
  {f: 0, pos: [x, 1.6, 2.9], at: [x, 1.2, -0.7]},
  {f: len, pos: [x - 0.03, 1.55, 2.9 - push], at: [x, 1.2, -0.7], ease: "io"},
];

/** Ten coin stacks in two rows on the desk: index 0 is the trader's own money. */
const stackAt = (i: number): V3 => [-0.32 + (i % 5) * 0.2, DESK_Y, COINS_Z + (i < 5 ? 0 : 0.17)];

/* S1: "Ada satu hal yang ironis dari dunia kripto." */
const S1: React.FC = () => {
  const f = useSceneFrame();
  const {len} = useScene();
  const t = f / 30;
  return (
    <Stage look="kartun" light="malam" exposure={1.05} cam={[{f: 0, pos: [0.25, 1.75, 3.6], at: [0.05, 1.15, -0.7]}, {f: len, pos: [0.1, 1.6, 2.7], at: [0.05, 1.15, -0.7], ease: "io"}]}>
      <DeskSet shown={2 + (RISE.length - 2) * ramp(f, 0, len)} pose={{...P.idle(t, 1), lookX: 0.8, lookY: 0.1}} expr="happy" stacks={[{at: stackAt(0), n: 8, k: 1}]} />
    </Stage>
  );
};

/* S2: "Lo bisa benar | BTC naik lima tahun lagi, | tapi tetap kehilangan | seluruh modal lo hari ini." */
const S2: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  const up = pop(f, cueAt(1));
  const lose = cueAt(3);
  const gone = 1 - easeIn(ramp(f, lose, 10));
  return (
    <Stage
      look="kartun"
      light="malam"
      exposure={1.05}
      cam={[
        {f: 0, pos: [0.08, 1.8, 3.4], at: [0.08, 1.45, -0.7]},
        {f: cueAt(2), pos: [0.08, 1.75, 3.15], at: [0.08, 1.45, -0.7], ease: "io"},
        {f: cueAt(2) + 1, pos: [-0.12, 1.6, 2.35], at: [-0.12, 1.15, -0.6], ease: "cut"},
        {f: len, pos: [-0.12, 1.58, 2.15], at: [-0.12, 1.12, -0.6], ease: "io"},
      ]}
      shake={[[lose, 0.35]]}
    >
      <DeskSet
        pose={f < lose ? P.point(t, 1) : P.scared(t, 1)}
        expr={f < lose ? "smug" : "shock"}
        stacks={[{at: stackAt(0), n: 8, k: gone}, {at: stackAt(1), n: 6, k: gone}, {at: stackAt(2), n: 5, k: gone}]}
      >
        <Arrow at={[0.42, 1.62, -0.55]} len={0.55} dir={1} c={GREEN} k={up * (f < cueAt(2) ? 1 : 0)} />
        <Label3D text="5 TAHUN LAGI" at={[0.42, 2.3, -0.55]} size={0.1} bg="#1f7a48" k={f < cueAt(2) ? up : 0} />
        {f >= lose && f < lose + 22 ? <Fx kind="burst" at={[0.0, DESK_Y + 0.12, COINS_Z]} size={0.5} k={ramp(f, lose, 12)} color="#f2b632" /> : null}
      </DeskSet>
    </Stage>
  );
};

/* S3: "Bayangin seorang trader | punya modal US$1.000." */
const S3: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  return (
    <Stage look="kartun" light="malam" exposure={1.05} cam={deskCam(len, 0.3, -0.1)}>
      <DeskSet pose={{...P.idle(t, 1), armR: [60, 50], lookY: 0.6}} expr="happy" stacks={[{at: stackAt(0), n: 10, k: pop(f, cueAt(1))}]}>
        <Label3D text="US$1.000" at={[stackAt(0)[0], DESK_Y + 0.45, COINS_Z]} size={0.11} k={pop(f, cueAt(1) + 4)} />
      </DeskSet>
    </Stage>
  );
};

/* S4: "Dia pakai leverage sepuluh kali. | Artinya, dia mengendalikan posisi | senilai US$10.000." */
const S4: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  const grow = (i: number) => (i === 0 ? 1 : pop(f, 6 + i * 3));
  const total = f >= cueAt(2);
  return (
    <Stage look="kartun" light="malam" exposure={1.05} cam={[{f: 0, pos: [0.02, 1.95, 3.0], at: [0.02, 1.1, -0.5]}, {f: len, pos: [0.02, 1.9, 2.7], at: [0.02, 1.1, -0.5], ease: "io"}]}>
      <DeskSet pose={P.cheer(t, 1)} expr="joy" stacks={[...Array(10)].map((_, i) => ({at: stackAt(i), n: 10, k: grow(i), c: i === 0 ? GOLD.c : "#e8c56a"}))}>
        <Label3D text={total ? "US$10.000" : "10x"} at={[0.12, DESK_Y + 0.55, COINS_Z]} size={total ? 0.13 : 0.15} bg={total ? "#1f7a48" : "#b9770e"} k={total ? pop(f, cueAt(2)) : pop(f, 4)} />
      </DeskSet>
    </Stage>
  );
};

/* S5: "Dia yakin Bitcoin bakal naik. | Tapi pasar bergerak berlawanan." */
const S5: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  const turn = cueAt(1);
  const shown = f < turn ? 9 + ramp(f, 0, turn) * 1 : 10 + ramp(f, turn, len - turn) * 2.5;
  return (
    <Stage
      look="kartun"
      light="malam"
      exposure={1.05}
      cam={[
        {f: 0, pos: [-0.2, 1.5, 1.7], at: [-0.25, 1.3, -0.9], fov: 40},
        {f: turn, pos: [-0.2, 1.48, 1.55], at: [-0.25, 1.3, -0.9], fov: 40, ease: "io"},
        {f: turn + 1, pos: [0.6, 1.55, 0.85], at: [0.42, 1.3, -0.75], fov: 42, ease: "cut"},
        {f: len, pos: [0.58, 1.52, 0.6], at: [0.42, 1.3, -0.75], fov: 42, ease: "io"},
      ]}
    >
      <DeskSet prices={TURN} shown={shown} pose={f < turn ? P.point(t, 1) : P.scared(t, 1)} expr={f < turn ? "determined" : "shock"} stacks={[...Array(10)].map((_, i) => ({at: stackAt(i), n: 10, k: 1, c: i === 0 ? GOLD.c : "#e8c56a"}))} />
    </Stage>
  );
};

/* S6: "Harga turun sekitar sepuluh persen saja, | modalnya habis, | dan posisinya dilikuidasi." */
const S6: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  const own = 1 - easeIn(ramp(f, cueAt(1), 12)); // his own $1,000 goes first
  const liq = cueAt(2) + 6;
  const rest = 1 - easeIn(ramp(f, liq, 8));
  return (
    <Stage
      look="kartun"
      light="malam"
      exposure={1.05}
      cam={[
        {f: 0, pos: [0.02, 1.95, 3.0], at: [0.02, 1.1, -0.5]},
        {f: liq - 2, pos: [0.02, 1.9, 2.75], at: [0.02, 1.1, -0.5], ease: "io"},
        {f: liq + 4, pos: [-0.08, 1.75, 2.55], at: [-0.08, 1.12, -0.5], fov: 36, ease: "out"},
        {f: len, pos: [-0.08, 1.75, 2.5], at: [-0.08, 1.12, -0.5], fov: 36},
      ]}
      shake={[[liq, 0.6]]}
      overlay={<><Flash f={f} at={liq} c="#ff5a4a" /><Stamp f={f} at={liq + 2} text="LIKUIDASI" /></>}
    >
      <DeskSet
        prices={TURN}
        shown={TURN.length}
        pose={f < cueAt(1) ? P.scared(t, 1) : f < liq ? P.facepalm(t, 1) : P.slump(t, 1)}
        expr={f < liq ? "nervous" : "sad"}
        stacks={[...Array(10)].map((_, i) => ({at: stackAt(i), n: 10, k: i === 0 ? own : rest, c: i === 0 ? GOLD.c : "#e8c56a"}))}
      >
        <Label3D text="-10%" at={[0.3, DESK_Y + 0.62, -0.45]} size={0.14} bg="#b03a2e" k={f < liq ? pop(f, 4) : 0} />
        {f >= liq && f < liq + 20 ? <Fx kind="burst" at={[0.1, DESK_Y + 0.15, COINS_Z + 0.08]} size={0.8} k={ramp(f, liq, 14)} color="#e74c3c" /> : null}
      </DeskSet>
    </Stage>
  );
};

/* ---------- set 2: the market ---------- */

/** The market wall: a huge falling price line behind a row of traders on pedestals. */
const FALL = [20, 19.4, 19.7, 18.6, 18.9, 17.5, 16.2, 16.6, 14.8, 13.1, 13.5, 11.2, 9.6];

const MarketSet: React.FC<{shown: number; fallen: (i: number) => number; crowd?: boolean; children?: React.ReactNode}> = ({shown, fallen, crowd = true, children}) => {
  const st = useSceneFrame() / 30;
  return (
    <>
      <Ground surf={{c: "#2b2f3d", tex: "tiles", tile: 1.2}} />
      <Box at={[0, 0, -3]} size={[14, 7, 0.2]} surf={{c: "#141824"}} />
      {/* grid lines on the wall */}
      {[...Array(6)].map((_, i) => (
        <Box key={i} at={[0, 0.8 + i * 0.9, -2.88]} size={[13, 0.012, 0.01]} surf={{c: "#2a3350", glow: 0.4}} ink={false} />
      ))}
      <Chart at={[0, 2.7, -2.86]} w={8} h={3.6} prices={FALL} shown={shown} line />
      {crowd
        ? CROWD.map((who, i) => {
            const x = -1.0 + i * 0.42;
            const k = fallen(i);
            return <Toon key={i} who={who} x={x + k * 0.1} z={i % 2 ? -0.35 : 0.35} h={2.0} roll={k * 80} pose={k > 0.05 ? P.scared(st, i) : P.idle(st, i)} expr={k > 0.05 ? "shock" : "nervous"} />;
          })
        : null}
      <Lamp at={[-2, 6, 2]} kind="none" color="#ff8a7a" power={4} glow={0} />
      {children}
    </>
  );
};

/* S7: "Sekarang lihat pasarnya. | Begitu harga jatuh, | trader dengan leverage tinggi | mulai kena likuidasi." */
const S7: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const shown = 2 + (FALL.length - 3) * ramp(f, cueAt(1), len - cueAt(1));
  const first = cueAt(3);
  return (
    <Stage look="kartun" light="malam" exposure={1.1} sky={["#0d1020", "#1a1f33"]} cam={[{f: 0, pos: [0.25, 2.0, 10.6], at: [0.25, 1.2, -0.5]}, {f: len, pos: [0.25, 1.85, 9.8], at: [0.25, 1.05, -0.5], ease: "io"}]} shadowSize={8}>
      <MarketSet shown={shown} fallen={(i) => (i === 0 ? easeIn(ramp(f, first, 10)) : i === 1 ? easeIn(ramp(f, first + 8, 10)) : 0)} />
    </Stage>
  );
};

/* S8: "Posisi mereka ditutup paksa. | Tekanan jual bertambah, | dan efek domino | bikin harga makin tertekan." */
const S8: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const dom = cueAt(2);
  const fallen = (i: number) => (i < 2 ? 1 : easeIn(ramp(f, dom + (i - 2) * 6, 9)));
  return (
    <Stage
      look="kartun"
      light="malam"
      exposure={1.1}
      sky={["#0d1020", "#1a1f33"]}
      cam={[
        {f: 0, pos: [0.25, 2.3, 10.3], at: [0.25, 1.25, 0]},
        {f: dom, pos: [0.25, 2.2, 10.0], at: [0.25, 1.15, 0], ease: "io"},
        {f: len, pos: [0.25, 2.0, 9.8], at: [0.25, 1.0, 0], ease: "io"},
      ]}
      shake={[[dom + 18, 0.25]]}
    >
      <MarketSet shown={FALL.length - 1 + ramp(f, cueAt(3), 10)} fallen={fallen}>
        <Arrow at={[1.9, 2.2, -1.6]} len={1.4} dir={-1} c={RED} k={pop(f, cueAt(1))} />
      </MarketSet>
    </Stage>
  );
};

/* S9: "Tanggal 4 Desember 2026, | dalam 24 jam, | lebih dari US$2,8 miliar | posisi terlikuidasi, | kebanyakan posisi long." */
const S9: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const count = easeOut(ramp(f, cueAt(2), 24)) * 2.8;
  const shown = count < 2.79 ? `US$${count.toFixed(1).replace(".", ",")} MILIAR` : "US$2,8 MILIAR";
  return (
    <Stage look="kartun" light="malam" exposure={1.1} sky={["#0d1020", "#1a1f33"]} cam={[{f: 0, pos: [0, 2.4, 6.6], at: [0, 2.2, -1.5]}, {f: len, pos: [0, 2.35, 5.8], at: [0, 2.2, -1.5], ease: "io"}]}>
      <MarketSet shown={FALL.length} fallen={() => 1} crowd={false}>
        <Sign at={[0, 3.05, -2.7]} text="4 DES 2026 · 24 JAM" w={2.6} h={0.46} bg="#f2e2b8" />
        <Label3D text={shown} at={[-0.25, 2.05, -1.5]} size={0.55} bg="#b03a2e" k={pop(f, cueAt(2))} />
      </MarketSet>
    </Stage>
  );
};

/* ---------- set 3: the spot investor in the rain ---------- */

const RAIN = [...Array(46)].map((_, i) => ({x: -2.4 + ((i * 37) % 48) / 10, z: -1.5 + ((i * 17) % 30) / 10, s: 1.8 + (i % 5) * 0.3, o: (i * 0.37) % 1}));

const ParkSet: React.FC<{children?: React.ReactNode; pose: Pose; expr: Parameters<typeof Toon>[0]["expr"]; chart: number}> = ({children, pose, expr, chart}) => {
  const st = useSceneFrame() / 30;
  return (
    <>
      <Ground surf={{c: "#5e8a4e", tex: "grass", tile: 2}} />
      <Box at={[0, 0.001, 0.6]} size={[1.4, 0.01, 8]} surf={{c: "#a89a84", tex: "cobble", tile: 0.6}} cast={false} ink={false} />
      <Tree at={[-2.0, 0, -2.2]} s={1.2} leaf="#4a7a42" />
      <Tree at={[2.3, 0, -3.0]} s={1.4} leaf="#3f6e3a" seed={3} />
      {/* bench */}
      <Box at={[1.1, 0.42, -0.9]} size={[1.3, 0.06, 0.4]} surf={{c: "#8a5a32", tex: "planks", tile: 0.5}} />
      <Box at={[0.6, 0, -0.9]} size={[0.06, 0.42, 0.36]} surf={{c: "#2a2a30"}} />
      <Box at={[1.6, 0, -0.9]} size={[0.06, 0.42, 0.36]} surf={{c: "#2a2a30"}} />
      {/* her portfolio, falling, on a floating panel */}
      <Box at={[0.95, 1.25, -1.3]} size={[1.1, 0.72, 0.04]} surf={{c: "#2a2d38"}} />
      <Box at={[0.95, 1.29, -1.275]} size={[1.0, 0.64, 0.01]} surf={{c: "#f4f1ea", glow: 0.2}} ink={false} />
      <Chart at={[0.95, 1.61, -1.26]} w={0.96} h={0.6} prices={FALL} shown={chart} line thick={0.028} />
      {/* umbrella */}
      <Pole from={[0.1, 1.0, 0.14]} to={[0.04, 2.1, 0.1]} r={0.015} surf={{c: "#2a2a30"}} />
      <Cyl at={[-0.22, 1.9, 0.1]} r={0.8} r2={0.02} h={0.3} surf={{c: "#c0392b"}} seg={8} />
      <Toon who={SPOT} x={-0.42} z={0} pose={pose} expr={expr} item="coin" />
      {RAIN.map((d, i) => {
        const y = 3.2 - (((st * d.s + d.o) % 1) * 3.2);
        const under = Math.abs(d.x + 0.22) < 0.8 && Math.abs(d.z - 0.1) < 0.8 && y < 2.05;
        return under ? null : <Box key={i} at={[d.x, y, d.z]} size={[0.012, 0.16, 0.012]} surf={{c: "#b8c8e0", glow: 0.3}} ink={false} cast={false} />;
      })}
      {children}
    </>
  );
};

const PARK_SKY: [string, string] = ["#6d7887", "#aab3bf"];

/* S10: "Sementara itu, | orang yang beli Bitcoin tanpa leverage | menghadapi situasi berbeda." */
const S10: React.FC = () => {
  const f = useSceneFrame();
  const {len} = useScene();
  const t = f / 30;
  return (
    <Stage look="kartun" light="siang" sky={PARK_SKY} exposure={0.92} cam={[{f: 0, pos: [0.6, 2.6, 6.4], at: [0.2, 1.3, -0.4]}, {f: len, pos: [0.35, 2.1, 4.9], at: [0.15, 1.3, -0.4], ease: "io"}]}>
      <ParkSet pose={{...P.idle(t, 2), armR: [40, 60]}} expr="neutral" chart={3} />
    </Stage>
  );
};

/* S11: "Portofolionya mungkin turun drastis. | Tapi dia nggak otomatis dipaksa menjual | cuma karena harga melawan prediksinya." */
const S11: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  return (
    <Stage
      look="kartun"
      light="siang"
      sky={PARK_SKY}
      exposure={0.92}
      cam={[
        {f: 0, pos: [0.7, 1.5, 1.8], at: [0.9, 1.4, -1.3]},
        {f: cueAt(1), pos: [0.7, 1.5, 1.6], at: [0.9, 1.4, -1.3], ease: "io"},
        {f: cueAt(1) + 1, pos: [-0.2, 1.65, 3.3], at: [-0.2, 1.3, 0], ease: "cut"},
        {f: len, pos: [-0.2, 1.62, 3.0], at: [-0.2, 1.3, 0], ease: "io"},
      ]}
    >
      <ParkSet pose={f < cueAt(1) ? {...P.idle(t, 2), lookX: 0.8} : P.crossed(t, 2)} expr={f < cueAt(1) ? "nervous" : "determined"} chart={3 + ramp(f, 0, cueAt(1)) * (FALL.length - 3)} />
    </Stage>
  );
};

/* S12: "Dia masih punya pilihan: | bertahan, atau menjual." */
const S12: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  return (
    <Stage look="kartun" light="siang" sky={PARK_SKY} exposure={0.92} cam={[{f: 0, pos: [-0.22, 1.95, 5.6], at: [-0.22, 1.45, 0]}, {f: len, pos: [-0.22, 1.9, 5.3], at: [-0.22, 1.45, 0], ease: "io"}]}>
      <ParkSet pose={P.think(t, 2)} expr="think" chart={FALL.length}>
        <Sign at={[-0.88, 0, 0.35]} text="TAHAN" w={0.62} h={0.3} post={1.55} bg="#cfe9d8" />
        <Sign at={[0.3, 0, 0.35]} text="JUAL" w={0.62} h={0.3} post={1.55} bg="#f5d0c8" />
        <Fx kind="question" at={[-0.1, 2.05, 0]} size={0.32} k={pop(f, cueAt(1))} />
      </ParkSet>
    </Stage>
  );
};

/* ---------- set 4: the cliff ---------- */

const CliffSet: React.FC<{slip: number; f: number}> = ({slip, f}) => {
  const t = f / 30;
  const aDrop = easeOut(clamp01(slip * 2)) * 0.45; // roped climber drops a little and hangs
  const bDrop = easeIn(slip) * 6; // the other one falls out of the picture
  const rope: V3 = [-0.55, 1.42 - aDrop, 0.05];
  return (
    <>
      <Ground surf={{c: "#7a9a5a", tex: "grass", tile: 2}} y={-4} />
      <Box at={[0, -4, -0.55]} size={[7, 8.4, 1]} surf={{c: "#8d7f6e", tex: "stone", tile: 1.2}} />
      {[...Array(7)].map((_, i) => (
        <Box key={i} at={[-1.8 + i * 0.62, -1 + ((i * 1.7) % 4), -0.06]} size={[0.24, 0.07, 0.12]} surf={{c: "#a8988a"}} />
      ))}
      {/* anchor and rope */}
      <Box at={[-0.55, 3.2, -0.08]} size={[0.12, 0.12, 0.1]} surf={{c: "#9aa0a8"}} />
      <Pole from={[-0.55, 3.26, -0.03]} to={rope} r={0.012} surf={{c: "#e0703a"}} ink={false} />
      <Pole from={rope} to={[-0.55, -2, 0.02]} r={0.012} surf={{c: "#e0703a"}} ink={false} />
      <Toon who={CLIMB_A} x={-0.55} z={0.08} y={0.3 - aDrop} h={1.8} pose={slip > 0 ? P.scared(t, 3) : P.pull(t, 3)} expr={slip > 0 ? "scared" : "determined"} />
      <Toon who={CLIMB_B} x={0.3} z={0.08} y={0.35 - bDrop} h={1.8} roll={slip * 40} pose={slip > 0 ? P.scared(t, 4) : P.pull(t, 4)} expr={slip > 0 ? "shock" : "smug"} />
      {/* the summit and its flag */}
      <Pole from={[0.0, 4.4, -0.3]} to={[0.0, 5.1, -0.3]} r={0.02} surf={{c: "#2a2a30"}} />
      <Box at={[0.18, 4.86, -0.3]} size={[0.34, 0.22, 0.02]} surf={{c: GREEN}} />
    </>
  );
};

const CLIFF_SKY: [string, string] = ["#6fb4e8", "#cfe8f6"];

/* S13: "Di pasar kripto, | punya prediksi yang benar | saja nggak cukup." */
const S13: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  return (
    <Stage
      look="kartun"
      light="siang"
      sky={CLIFF_SKY}
      cam={[
        {f: 0, pos: [0.0, 3.3, 8.2], at: [0.0, 2.95, -0.4]},
        {f: cueAt(1), pos: [0.0, 3.0, 7.4], at: [0.0, 2.6, -0.4], ease: "io"},
        {f: len, pos: [-0.05, 1.8, 5.4], at: [-0.05, 1.4, -0.2], ease: "io"},
      ]}
    >
      <CliffSet slip={0} f={f} />
    </Stage>
  );
};

/* S14: "Lo juga butuh manajemen risiko. | Karena pasar nggak peduli | seberapa yakin lo sama analisis sendiri." */
const S14: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const hit = cueAt(1);
  const slip = ramp(f, hit, 16);
  return (
    <Stage
      look="kartun"
      light="siang"
      sky={CLIFF_SKY}
      cam={[
        {f: 0, pos: [-0.05, 1.8, 5.6], at: [-0.05, 1.4, -0.2]},
        {f: hit - 2, pos: [-0.05, 1.75, 5.3], at: [-0.05, 1.4, -0.2], ease: "io"},
        {f: hit + 6, pos: [-0.05, 1.6, 5.8], at: [-0.05, 1.2, -0.2], ease: "out"},
        {f: len, pos: [-0.3, 1.45, 3.9], at: [-0.45, 1.05, -0.2], ease: "io"},
      ]}
      shake={[[hit, 0.5]]}
    >
      <CliffSet slip={slip} f={f} />
      {f >= hit && f < hit + 16 ? <Fx kind="bang" at={[0.3, 1.9, 0.2]} size={0.6} k={ramp(f, hit, 12)} /> : null}
    </Stage>
  );
};

/* ---------- closing at the desk ---------- */

/* S15: "Pertanyaannya bukan cuma, | "Bitcoin bakal naik atau turun?"" */
const S15: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  const q = cueAt(1);
  const wob = Math.sin(t * 4) * 0.04;
  return (
    <Stage look="kartun" light="malam" exposure={1.05} cam={deskCam(len, 0.35, 0.0)}>
      <DeskSet prices={TURN} shown={TURN.length} pose={P.think(t, 1)} expr="think" stacks={[{at: stackAt(0), n: 6, k: 1}]}>
        <Arrow at={[0.2, 1.62 + wob, -0.8]} len={0.42} dir={1} c={GREEN} k={pop(f, q)} />
        <Arrow at={[0.62, 1.62 - wob, -0.8]} len={0.42} dir={-1} c={RED} k={pop(f, q + 6)} />
      </DeskSet>
    </Stage>
  );
};

/* S16: "Tapi, | "Kalau prediksi lo salah, | kondisi keuangan lo masih bisa bertahan?"" */
const S16: React.FC = () => {
  const f = useSceneFrame();
  const {len, cueAt} = useScene();
  const t = f / 30;
  const wrong = cueAt(1);
  return (
    <Stage
      look="kartun"
      light="malam"
      exposure={1.05}
      cam={[
        {f: 0, pos: [-0.1, 1.62, 2.0], at: [-0.25, 1.3, -0.95], fov: 40},
        {f: len, pos: [-0.2, 1.55, 1.35], at: [-0.28, 1.3, -0.95], fov: 40, ease: "io"},
      ]}
    >
      <DeskSet prices={TURN} shown={TURN.length} pose={f < wrong ? P.idle(t, 1) : {...P.think(t, 1), lookX: 0, lookY: 0}} expr={f < wrong ? "think" : "nervous"} stacks={[{at: stackAt(0), n: 6, k: 1}]}>
        <Fx kind="drop" at={[-0.12, 1.72, -0.9]} size={0.12} k={ramp(f, wrong + 10, 20)} />
      </DeskSet>
    </Stage>
  );
};

export const LeverageBitcoin: React.FC<{narration?: string}> = ({narration}) => (
  <Film
    scenes={SCENES}
    cues={CUES}
    kinds={["cut", "cut", "cut", "cut", "cut", "fade", "cut", "cut", "fade", "cut", "cut", "fade", "cut", "fade", "cut"]}
    narration={narration}
    render={(i) => [<S1 key={0} />, <S2 key={1} />, <S3 key={2} />, <S4 key={3} />, <S5 key={4} />, <S6 key={5} />, <S7 key={6} />, <S8 key={7} />, <S9 key={8} />, <S10 key={9} />, <S11 key={10} />, <S12 key={11} />, <S13 key={12} />, <S14 key={13} />, <S15 key={14} />, <S16 key={15} />][i]}
  />
);


