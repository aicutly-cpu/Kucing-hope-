"""HOPE — audio mix: the untouched voice-over + a synthesised music pad + synthesised sound effects.

usage: python scripts/hope/mix_hope.py   (run from the project root; needs numpy and ffmpeg on PATH)
reads  public/audio/hope_voiceover_master.wav, projects/hope/shotlist.json, sfx/*.wav (the skill's sound pack)
writes public/audio/hope_mix.wav (48 kHz mono, exactly as long as the voice-over: 107.65 s = 3230 frames)
       projects/hope/sound_cues.json (what was placed where)

The voice is NOT edited, cut, stretched or re-timed: it is added to the mix sample for sample from t = 0.
Rain, thunder, footsteps, scratching, creaks and the purr are SYNTHESISED here (no recordings were available
offline); they are stand-ins and can be replaced by real recordings with the same names in sfx/.
Pack sounds used as they are: clock_tick, money, camera_shutter, riser_fear, riser_burst, riser, whoosh_air,
transition, click."""
import json, os, subprocess, wave
import numpy as np

SR = 48000
ROOT = os.getcwd()
def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0

voice = load("public/audio/hope_voiceover_master.wav")
N = len(voice)
shots = {s["id"]: s for s in json.load(open("projects/hope/shotlist.json", encoding="utf-8"))}
T = lambda sid, off=0.0: shots[sid]["start"] / 30 + off
E = lambda sid: shots[sid]["end"] / 30
rng = np.random.default_rng(7)

def lp(x, k):  # moving-average low-pass
    return np.convolve(x, np.ones(k) / k, mode="same")
def env(d, a=0.005, r=0.1):
    n = int(d * SR); t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

# ---------------------------------------------------------------- synthesised sounds
def rain(d):
    n = int(d * SR); w = rng.standard_normal(n)
    hiss = w - lp(w, 6); body = lp(w, 40) * 0.6
    drops = np.zeros(n)
    for i in rng.integers(0, n, int(d * 40)): drops[i:i + 200] += np.hanning(400)[200:] * rng.uniform(0.2, 0.8)
    return hiss * 0.5 + body + drops * 0.3
def thunder():
    d = 3.5; n = int(d * SR); t = np.arange(n) / SR; w = rng.standard_normal(n)
    rumble = lp(lp(w, 300), 200) * 40 * np.exp(-t / 1.2) * (1 + 0.5 * np.sin(2 * np.pi * 1.3 * t))
    crack = (w - lp(w, 8)) * np.exp(-t / 0.08) * 0.8
    return rumble + crack
def step(wet=False):
    n = int(0.18 * SR); t = np.arange(n) / SR; w = rng.standard_normal(n)
    thump = np.sin(2 * np.pi * 70 * t) * np.exp(-t / 0.03)
    splash = (w - lp(w, 5)) * np.exp(-t / 0.05) * (0.6 if wet else 0.1)
    return thump * 0.8 + splash
def scratch():
    n = int(0.11 * SR); w = rng.standard_normal(n)
    band = lp(w, 3) - lp(w, 14)
    return band * np.hanning(n) * 2.2
def creak(d=0.9, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    f = f0 + 40 * np.sin(2 * np.pi * 2.5 * t) + 30 * t
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
    grit = (rng.random(n) < 0.02).astype(float)
    return lp(saw * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)), 6) * np.hanning(n) * 0.8 + grit * 0.3
def purr(d):
    n = int(d * SR); t = np.arange(n) / SR; w = lp(lp(rng.standard_normal(n), 60), 60) * 30
    am = 0.5 + 0.5 * np.sin(2 * np.pi * 26 * t)
    breath = 0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)
    fade = np.minimum(1, np.minimum(t / 0.3, (d - t) / 0.3))
    return w * am * breath * fade
def pack(name):
    p = os.path.join("sfx", name + ".wav")
    return load(p) if os.path.exists(p) else None

# ---------------------------------------------------------------- music pad: warm until night, darker after
def pad(t0, t1, chords, level):
    n0, n1 = int(t0 * SR), min(N, int(t1 * SR)); t = np.arange(n1 - n0) / SR; out = np.zeros(n1 - n0)
    for ci, ch in enumerate(chords):
        e = np.clip(1 - np.abs(((t / 6.0 - ci + 0.5) % len(chords)) - 0.5), 0, 1) ** 1.5
        for f in ch: out += e * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t + 0.4))
    fade = np.minimum(1, np.minimum(t / 1.5, (t[-1] - t) / 1.5 + 1e-3))
    out *= fade / (np.sqrt((out ** 2).mean()) + 1e-9) * level
    return n0, out

mix_fx = np.zeros(N); mix_bed = np.zeros(N); cues = []
def place(x, t, gain_db, name, bed=False):
    i0 = int(t * SR)
    if i0 >= N or x is None: return
    x = x[: N - i0] * 10 ** (gain_db / 20)
    (mix_bed if bed else mix_fx)[i0:i0 + len(x)] += x
    cues.append({"t": round(t, 2), "sound": name, "gain_db": gain_db})
def norm(x, peak=0.3):
    return x / (np.abs(x).max() + 1e-9) * peak

WARM = [(130.81, 196.0, 261.63, 329.63), (110.0, 164.81, 220.0, 277.18), (116.54, 174.61, 233.08, 293.66), (98.0, 146.83, 196.0, 246.94)]
DARK = [(73.42, 110.0, 146.83, 174.61), (69.3, 103.83, 138.59, 164.81), (65.41, 98.0, 130.81, 155.56)]
n0, p = pad(0, T("S22_rumah_malam") + 1.0, WARM, 0.05); mix_bed[n0:n0 + len(p)] += p
n0, p = pad(T("S22_rumah_malam"), N / SR, DARK, 0.06); mix_bed[n0:n0 + len(p)] += p

# act 1: rain outside (loud), then muffled through the window in act 2
place(norm(rain(E("S05_pulang")), 0.16), 0.0, 0, "rain (synth)")
place(norm(lp(rain(E("S11_memanggil_hope") - T("S06_sendirian_foto")), 30), 0.06), T("S06_sendirian_foto"), 0, "rain behind window (synth)")
place(norm(thunder(), 0.35), 0.05, 0, "thunder (synth)")
for k in range(6): place(norm(step(True), 0.12), T("S02_kakek_berjalan") + 0.2 + k * 0.42, 0, "wet footstep (synth)")
place(pack("transition"), T("S06_sendirian_foto") - 0.2, -10, "transition")
# act 3: scratching on and off for the scratch shots and the time-lapse
t = T("S16_menggaruk_pintu")
while t < E("S18_berjam_jam"):
    place(norm(scratch(), 0.16), t, 0, "scratch (synth)"); t += 0.19 if int(t * 3) % 4 else 0.45
place(pack("clock_tick"), T("S18_berjam_jam"), -8, "clock_tick")
place(norm(creak(1.1, 120), 0.18), T("S19_pintu_dibuka", 0.25), 0, "door creak (synth)")
place(pack("riser_fear"), T("S21_di_bawah_lantai") - 0.2, -9, "riser_fear")
# act 4: night
place(norm(creak(1.3, 95), 0.18), T("S23_pencuri_masuk", 0.1), 0, "front door creak (synth)")
for k in range(5): place(norm(step(False), 0.1), T("S24_langsung_menuju") + 0.15 + k * 0.4, 0, "footstep (synth)")
place(norm(creak(0.7, 210), 0.2), T("S26_mencongkel_papan", 1.4), 0, "floorboard creak (synth)")
place(pack("money"), T("S27_kotak_uang", 0.8), -4, "money")
place(norm(purr(E("S29_mengelus_akrab") - T("S29_mengelus_akrab", 0.3)), 0.07), T("S29_mengelus_akrab", 0.3), 0, "purr (synth)")
place(pack("click"), T("S30_melepas_kalung") + (E("S30_melepas_kalung") - T("S30_melepas_kalung")) * 0.45, -2, "click (buckle)")
place(pack("camera_shutter"), T("S31_kamera_terungkap", 0.66), -2, "camera_shutter")
bs = pack("riser_burst")
if bs is not None: place(bs, T("S33_whip_berdampingan") - len(bs) / SR, -8, "riser_burst")
place(pack("whoosh_air"), T("S33_whip_berdampingan") - 0.1, -4, "whoosh_air")
place(pack("click"), T("S35_rekaman_kalung"), -4, "click (REC)")
place(norm(thunder(), 0.32), T("S36_siluet_petir", 0.8), 0, "thunder (synth)")
place(norm(thunder(), 0.25), T("S36_siluet_petir", 2.6), 0, "thunder (synth)")
place(pack("transition"), T("S37_kakek_tidur") - 0.2, -10, "transition")
rs = pack("riser")
if rs is not None: place(rs, N / SR - len(rs) / SR - 0.05, -8, "riser (ending)")

fx = np.tanh(mix_fx / 0.4) * 0.4
mix = voice + mix_bed + fx
peak = np.abs(mix).max()
if peak > 0.89: mix *= 0.89 / peak
with wave.open("public/audio/hope_mix.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump(cues, open("projects/hope/sound_cues.json", "w", encoding="utf-8"), indent=1)
print(f"wrote public/audio/hope_mix.wav: {N / SR:.3f} s, {len(cues)} sound cues, peak {peak:.2f}")
