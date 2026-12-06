"""Sound bed for "Gimana Kalau Hari Ini Hari Terakhirmu?": public/audio/hariterakhir-musik.wav.

    python scripts/make_hariterakhir_sfx.py

Everything follows src/scenes/hariterakhirTiming.ts (scenes and caption cues), so run it again after the narration
changes. scripts/mix_audio.sh then lays the narration on top. Plain numpy, no samples.

  07:00  phone alarm (cut while it buzzes), then quiet; a wall-clock tick every second from here on.
         A flurry of notification pings when the phone wakes, a short buzz when the narrator's phone lights up.
  07:40  a low drone fades in (and stays through the meeting).
  09:30  the clock races: ticks three times a second while the corner clock jumps.
  12:30  everything cuts out; only the phone vibrating on the desk. After the reject: nothing at all
         (the corner clock is frozen). One low piano note on "Itu kata paling mahal", ticks resume.
  17:45  slow minor piano over a distant traffic rumble.
  23:50  the piano turns warm and major with a pad swelling under it; a ringback tone, a soft blip when the call
         connects; the ticking stops at 23:59 on a held C major chord that rings out under the closing text.
"""

import json
import os
import re

import numpy as np
import soundfile as sf

SR = 44100
FPS = 30
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(23)

src = open(os.path.join(ROOT, "src", "scenes", "hariterakhirTiming.ts")).read()
FRAMES = int(re.search(r"FRAMES = (\d+)", src).group(1))
SCENES = json.loads(re.search(r"SCENES = (\[.*?\]);", src, re.S).group(1))
CUES = json.loads(re.search(r"CUES = (\[.*\]);", src, re.S).group(1))
SECONDS = FRAMES / FPS


def start(i: int) -> int:
    return SCENES[i]["from"]


def end(i: int) -> int:
    return SCENES[i]["from"] + SCENES[i]["len"]


def cue(i: int, j: int) -> int:
    """Global frame of phrase j of scene i (same rule as cueAt in StoryKit)."""
    s = SCENES[i]
    frames = [c["from"] for c in CUES if s["from"] - 2 <= c["from"] < s["from"] + s["len"]]
    return frames[min(j, len(frames) - 1)] if frames else s["from"]


N = int(SECONDS * SR) + SR
fx = np.zeros(N)      # effects (alarm, ticks, buzz, pings, phone tones)
bed = np.zeros(N)     # drone, traffic, piano, pad


def put(buf: np.ndarray, frame: float, sig: np.ndarray, gain: float) -> None:
    i = int(frame / FPS * SR)
    e = min(len(buf), i + len(sig))
    if 0 <= i < len(buf):
        buf[i:e] += sig[: e - i] * gain


def ramp_env(n: int, a: float, r: float) -> np.ndarray:
    k = np.arange(n)
    return np.minimum(1, k / max(1, a * SR)) * np.minimum(1, (n - k) / max(1, r * SR))


def movavg(x: np.ndarray, w: int) -> np.ndarray:
    """Centred moving average (a cheap low-pass), same length as x."""
    c = np.cumsum(np.concatenate([np.zeros(1), np.pad(x, (w // 2, w - w // 2 - 1), mode="edge")]))
    return (c[w:] - c[:-w]) / w


def hz(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


# ---- effects -------------------------------------------------------------------------------------------------


def alarm(seconds: float) -> np.ndarray:
    """Phone alarm: groups of four quick beeps."""
    t = np.arange(int(seconds * SR)) / SR
    beep = np.tanh(2.5 * np.sin(2 * np.pi * 1760 * t)) * 0.7 + 0.3 * np.sin(2 * np.pi * 3520 * t)
    ph = t % 0.72
    on = (ph < 0.48) & ((ph % 0.12) < 0.065)
    gate = np.convolve(on.astype(float), np.ones(80) / 80, mode="same")
    return beep * gate


def tick(tock: bool) -> np.ndarray:
    """A wall-clock tick: a sharp click plus a small wooden body."""
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    click = rng.standard_normal(n) * np.exp(-t * 900)
    click = click - np.convolve(click, np.ones(4) / 4, mode="same")
    body = np.sin(2 * np.pi * (1250 if tock else 1550) * t) * np.exp(-t * 110)
    return click * 0.6 + body * 0.8


def buzz(seconds: float, on: float = 0.75, off: float = 0.4) -> np.ndarray:
    """A phone vibrating on a desk: a rough 160 Hz motor plus table rattle, pulsed."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    motor = np.tanh(3 * np.sin(2 * np.pi * 160 * t)) + 0.4 * np.sin(2 * np.pi * 320 * t)
    rattle = rng.standard_normal(n) * (np.sin(2 * np.pi * 160 * t) > 0.6)
    rattle = rattle - np.convolve(rattle, np.ones(8) / 8, mode="same")
    gate = ((t % (on + off)) < on).astype(float)
    gate = np.convolve(gate, np.ones(400) / 400, mode="same")
    return (motor * 0.55 + rattle * 0.35) * gate * ramp_env(n, 0.01, 0.03)


def ping(pitch: float = 1.0) -> np.ndarray:
    t = np.arange(int(0.25 * SR)) / SR
    return (np.sin(2 * np.pi * 1319 * pitch * t) + 0.6 * np.sin(2 * np.pi * 1976 * pitch * t) * (t > 0.05)) * np.exp(-t * 18)


def tap() -> np.ndarray:
    t = np.arange(int(0.03 * SR)) / SR
    return np.sin(2 * np.pi * 900 * t) * np.exp(-t * 220)


def ringback(seconds: float = 1.0) -> np.ndarray:
    """Indonesian ringback tone, 425 Hz, heard faintly from the earpiece."""
    t = np.arange(int(seconds * SR)) / SR
    return (np.sin(2 * np.pi * 425 * t) + 0.2 * np.sin(2 * np.pi * 850 * t)) * ramp_env(len(t), 0.02, 0.04)


def horn(seconds: float = 0.4) -> np.ndarray:
    t = np.arange(int(seconds * SR)) / SR
    sig = sum(np.sign(np.sin(2 * np.pi * f * t)) * 0.3 + np.sin(2 * np.pi * f * t) for f in (392, 494))
    sig = np.convolve(sig, np.ones(30) / 30, mode="same")  # far away: dull
    return sig * ramp_env(len(t), 0.02, 0.08)


# ---- music ---------------------------------------------------------------------------------------------------


def piano_note(freq: float, length: float, vel: float) -> np.ndarray:
    t = np.arange(int(length * SR)) / SR
    out = np.zeros_like(t)
    for k, amp in enumerate([1.0, 0.45, 0.22, 0.12, 0.06], start=1):
        f = freq * k * (1 + 0.0004 * k * k)
        if f > SR / 2:
            break
        out += amp * np.sin(2 * np.pi * f * t) * np.exp(-t * (0.9 + 0.5 * k) * (freq / 440) ** 0.3)
    return out * np.minimum(1, t / 0.006) * (0.65 * np.exp(-t * 0.7) + 0.35 * np.exp(-t * 4.0)) * vel


def note(at_frame: float, midi: int, length: float, vel: float) -> None:
    put(bed, at_frame, piano_note(hz(midi), length, vel), 1.0)


def drone(seconds: float) -> np.ndarray:
    n = int(seconds * SR)
    t = np.arange(n) / SR
    lfo = 0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t)
    tone = (np.sin(2 * np.pi * 49 * t) + 0.8 * np.sin(2 * np.pi * 49.5 * t) + 0.45 * np.sin(2 * np.pi * 98.3 * t)
            + 0.35 * np.sin(2 * np.pi * 147 * t) + 0.25 * np.sin(2 * np.pi * 196.6 * t)
            + 0.14 * (np.sin(2 * np.pi * 294 * t) + np.sin(2 * np.pi * 295.3 * t)))  # upper partials: audible on phones
    air = np.cumsum(rng.standard_normal(n))
    air = air - movavg(air, 2000)
    air = air / (np.abs(air).max() + 1e-9)
    return (tone * 0.5 + air * 0.25) * lfo


def rumble(seconds: float) -> np.ndarray:
    n = int(seconds * SR)
    x = np.cumsum(rng.standard_normal(n))
    x = movavg(x - movavg(x, 4000), 60)
    return x / (np.abs(x).max() + 1e-9)


def pad(chord: list, seconds: float) -> np.ndarray:
    t = np.arange(int(seconds * SR)) / SR
    sig = sum(np.sin(2 * np.pi * hz(m) * d * t) for m in chord for d in (0.996, 1.004))
    return sig * np.sin(np.pi * np.clip(t / seconds, 0, 1)) ** 1.2


def main() -> None:
    last = len(SCENES) - 1
    clock_stop = end(last) - 120  # the corner clock reaches 23:59 and stops (clockAt in HariTerakhir.tsx)

    # 07:00 alarm while the phone buzzes (S1, frames 0..40), then quiet
    put(fx, 0, alarm(40 / FPS) * ramp_env(int(40 / FPS * SR), 0.005, 0.02), 0.55)
    put(fx, 0, buzz(40 / FPS, on=1.4, off=0.1), 0.18)
    # the phone wakes in the hand: a flurry of notification pings (47 messages), a tap when the chat opens
    for k in range(7):
        put(fx, start(1) + 6 + k * 3.5, ping(1 + 0.03 * (k % 3)), 0.16 * (1 - k * 0.08))
    put(fx, cue(1, 2), tap(), 0.25)
    # the narrator's own phone lights up at 07:40
    put(fx, cue(2, 1), buzz(12 / FPS, on=1, off=0.1), 0.22)

    # wall-clock ticks: every second, three a second while the clock races (S6-S8), none from 12:00 until the
    # freeze ends (S9-S10), and the last one at 23:59
    f, n = 40.0, 0
    while f < clock_stop:
        i = next(k for k, s in enumerate(SCENES) if f < s["from"] + s["len"])
        if i in (8, 9):
            f = start(10)
            continue
        fast = i in (5, 6, 7)
        gain = 0.07 if fast else 0.1
        put(fx, f, tick(n % 2 == 1), gain)
        n += 1
        f += 10 if fast else 30
    put(fx, clock_stop, tick(True), 0.14)

    # 07:40 .. 12:00: a low drone, cut dead when the phone starts to ring at 12:00
    a, b = start(2), start(8)
    d = drone((b - a) / FPS) * ramp_env(int((b - a) / FPS * SR), 2.0, 0.03)
    k = np.arange(len(d)) / len(d)
    put(bed, a, d * (0.8 + 0.5 * k), 0.22)  # a little heavier through the meeting

    # 12:00: only the vibrating phone, until the reject; then nothing
    ring, rej = cue(8, 1), cue(8, 2)
    put(fx, ring, buzz((rej - ring) / FPS), 0.3)
    put(fx, rej + 6, tap(), 0.3)
    # "Itu kata paling mahal": one low note
    note(start(10) + 2, 33, 5.0, 0.4)
    note(start(10) + 2, 45, 5.0, 0.25)

    # 17:45: slow minor piano over a distant traffic jam
    # bar lengths are stretched so each section holds a whole number of bars (about 64 bpm)
    def bars(a: int, b: int) -> float:
        return (b - a) / max(2, round((b - a) / (4 * 60 / 64 * FPS)))

    bar = bars(start(11), start(13))
    beat = bar / 4
    minor = [(45, [57, 60, 64], 76), (41, [57, 60, 65], 72), (48, [55, 60, 64], 71), (40, [56, 59, 64], 68)]
    f, j = float(start(11)), 0
    while f < start(13) - beat:
        bass, chord, mel = minor[j % len(minor)]
        note(f, bass, 5.0, 0.42)
        for q, m in enumerate(chord):
            note(f + beat * 2 + q * 1.2, m, 4.0, 0.13)
        note(f, mel, 4.0, 0.2)
        note(f + beat * 2.5, chord[1] + 12, 3.0, 0.1)
        f += bar
        j += 1
    a, b = start(11), start(13)
    r = rumble((b - a) / FPS + 1.0) * ramp_env(int(((b - a) / FPS + 1.0) * SR), 0.6, 1.0)
    inside = np.ones(len(r))
    inside[int((start(12) - a) / FPS * SR):] = 0.55  # muffled from inside the car
    put(bed, a, r * inside, 0.16)
    put(bed, a + 30, horn(0.35), 0.035)
    put(bed, a + 52, horn(0.25), 0.025)

    # 23:50: warm and major, rising to 23:59, then one held chord under the closing text
    warm = [(41, [57, 60, 64], 72), (43, [59, 62, 67], 74), (40, [55, 59, 64], 76), (45, [57, 60, 64], 79)]
    f, j = float(start(13)), 0
    span = clock_stop - start(13)
    bar = bars(start(13), clock_stop)
    while f < clock_stop - bar * 0.5:
        x = (f - start(13)) / max(1, span)  # 0..1 through the ending
        bass, chord, mel = warm[j % len(warm)]
        note(f, bass, 5.0, 0.4 + 0.15 * x)
        note(f, bass + 12, 4.0, 0.18 + 0.1 * x)
        steps = 2 if x < 0.4 else 4
        for q in range(steps):
            m = chord[q % len(chord)] + (12 if q >= len(chord) else 0)
            note(f + q * bar / steps, m, 3.5, (0.09 + 0.05 * x))
        note(f, mel, 4.0, 0.16 + 0.08 * x)
        put(bed, f, pad([m - 12 for m in chord[:3]], bar * 1.3 / FPS), 0.025 + 0.035 * x)
        f += bar
        j += 1
    # 23:59: ticking stops on C major, left to ring under "Hari ini pasti. Besok belum tentu."
    hold = (end(last) - clock_stop) / FPS + 1.0
    for m, v in [(36, 0.5), (48, 0.3), (55, 0.2), (60, 0.22), (64, 0.2), (67, 0.16), (72, 0.2)]:
        note(clock_stop, m, hold + 2.0, v)
    put(bed, clock_stop, pad([48, 55, 60, 64], hold + 1.0), 0.09)

    # phone tones over the ending: ringback once the phone is at the ear, a soft blip when the call connects
    lifted = cue(13, 1) + 14
    connect = cue(14, 1) - 6
    t = lifted
    while t + FPS < connect:
        put(fx, t, ringback(1.0), 0.05)
        t += 2.5 * FPS
    put(fx, connect, ping(0.75)[: int(0.12 * SR)] * ramp_env(int(0.12 * SR), 0.003, 0.05), 0.12)

    out = (fx + bed)[: int(SECONDS * SR)]
    fade = int(SR * 1.2)
    out[-fade:] *= np.linspace(1, 0, fade) ** 1.5
    out = np.tanh(out * 1.1) / 1.1  # gentle safety limiter
    peak = np.abs(out).max()
    out = out / peak * 0.85
    path = os.path.join(ROOT, "public", "audio", "hariterakhir-musik.wav")
    sf.write(path, out.astype(np.float32), SR)
    print(f"{path}: {SECONDS:.2f}s, peak before scaling {peak:.2f}, clock stops at frame {clock_stop}")


if __name__ == "__main__":
    main()
