"""HOPE — word timestamps WITHOUT a speech model (estimate).

usage: python scripts/hope/estimate_words.py public/audio/hope_voiceover_master.wav projects/hope/script.txt projects/hope/words.json

How: ffmpeg silencedetect finds the real pauses (>= 0.25 s under -38 dB). The script is cut into phrases at sentence
ends (and at the one comma where the narrator pauses), phrase k is matched to speech segment k, and inside a segment
each word gets time in proportion to its syllable count (vowel groups). Accuracy is about +-0.2 s per word, enough for
one-word captions. For exact times run scripts/align.py (faster-whisper, needs internet for the model) and
regenerate. The number of phrases must equal the number of detected segments, or the script stops."""
import json, re, subprocess, sys

wav, script_path, out = sys.argv[1:4]
log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af", "silencedetect=noise=-38dB:d=0.25", "-f", "null", "-"], capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", log)]
ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", log)]
dur = float(re.search(r"Duration: (\d+):(\d+):([0-9.]+)", log).group(3)) + 60 * int(re.search(r"Duration: (\d+):(\d+):", log).group(2))
pauses = [(s, e) for s, e in zip(starts, ends) if e < dur - 0.05]        # pauses inside the speech
tail = [s for s in starts if s > (pauses[-1][1] if pauses else 0)]
speech_end = tail[-1] if tail else dur
segs, t = [], 0.0
for s, e in pauses: segs.append((t, s)); t = e
segs.append((t, speech_end))

text = open(script_path, encoding="utf-8").read()
words = text.split()
# phrase breaks: after a word that ends a sentence, and after "furnitur," (the narrator pauses there)
phrases, cur = [], []
for w in words:
    cur.append(w)
    if re.search(r"[.!?]$", w) or w == "furnitur,":
        phrases.append(cur); cur = []
if cur: phrases.append(cur)
if len(phrases) != len(segs):
    sys.exit(f"{len(phrases)} phrases but {len(segs)} speech segments: adjust the phrase breaks")
syl = lambda w: max(1, len(re.findall(r"[aiueoAIUEO]+", w)))
res = []
for ph, (a, b) in zip(phrases, segs):
    weights = [syl(w) + 0.35 for w in ph]; tot = sum(weights); x = a
    for w, k in zip(ph, weights):
        d = (b - a) * k / tot; res.append({"w": w, "t": round(x, 3), "end": round(x + d, 3)}); x += d
json.dump({"speech_end": round(speech_end, 3), "method": "estimate: silencedetect segments + syllable weighting", "words": res}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(res)} words in {len(segs)} segments; speech ends at {speech_end:.2f} s of {dur:.2f} s")
