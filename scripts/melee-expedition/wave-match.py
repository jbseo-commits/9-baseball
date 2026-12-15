"""Find the game's actual attack waveform in each post-compressor battle.wav.

Run after CAPTURE_MIX=1 with Python, numpy and a full FFmpeg decoder.
Use --out or OUT to point at one set of recorded expeditions.
The only source is the local game bank, never the reference trailer.
"""
from pathlib import Path
import argparse
import os
import shutil
import hashlib
import json
import subprocess
import wave

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RATE = 48000
N = 2200
RADIUS = 1440
RATES = {"hero": 1, "karna": .86, "liv": 1.06, "ines": 1.15, "sera": .92}


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def match(directory, bank):
    key = directory.name
    fighter = directory.name.split("-")[0]
    a = load_json(directory / "audio.json")
    c = load_json(directory / "capture.json")
    p = next(x for x in c["cues"] if x.get("flourish"))
    i = next(i for i, x in enumerate(c["frames"]) if x["pose"] == p["pose"])
    wall = c["frames"][i]["wall"]
    sfx = [x for x in a["notes"] if x["type"] == "sfx" and x.get("mastery")
           and abs(x["t"] - p["t"]) < .00001]
    cue = sfx[-1]["id"]
    sid = "counter" if cue == "counterCrit" else cue
    pitch = RATES[fighter] * (.9 if cue == "counterCrit" else 1)
    if fighter == "ines" and p["flourish"] != "strike":
        sid, pitch = "slash", 1.34
    # Keep secondary layers out even when the same sample plays again, as in Sera.
    events = [x for x in a["events"] if x["id"] == sid and abs(x["rate"] - pitch) < .001
              and abs(x["scheduledWall"] - wall) < 180]
    if not events:
        raise ValueError("missing primary contact sample")
    e = min(events, key=lambda x: abs(x["scheduledWall"] - wall))
    with wave.open(str(directory / "battle.wav"), "rb") as f:
        if (f.getframerate(), f.getnchannels(), f.getsampwidth()) != (RATE, 2, 2):
            raise ValueError("requires stereo 48 kHz PCM16")
        f.setpos(e["sample"] - RADIUS)
        data = np.frombuffer(f.readframes(N + 2 * RADIUS), "<i2")
    mix = data.reshape(-1, 2).mean(axis=1) / 32768
    if len(mix) != N + 2 * RADIUS:
        raise ValueError("truncated window")
    start = round(e["offset"] * RATE)
    segment = bank[start:start + round(e["rate"] * N) + 2]
    template = np.interp(np.arange(N) * e["rate"], np.arange(len(segment)), segment)
    x, y = np.diff(mix), np.diff(template)
    raw = np.correlate(x, y, mode="valid")
    at = int(raw.argmax())
    excerpt = x[at:at + len(y)]
    corr = float(np.corrcoef(excerpt, y)[0, 1]) if excerpt.std() and y.std() else 0.
    lag = at - RADIUS
    found = e["sample"] + lag
    delay = a["startWall"] + found * 1000 / RATE - wall
    gaps = [g for g in a["gaps"] if g["sample"] < found + N and
            g["sample"] + abs(g["count"]) > found]
    return dict(key=key, frame=i, cue=cue, sound=sid, rate=round(e["rate"], 4),
                scheduledMs=round(e["scheduledWall"] - wall, 2), delayMs=round(delay, 2),
                lagSamples=lag, lagMs=round(lag * 1000 / RATE, 3), sample=found,
                coefficient=round(corr, 4), matched=bool(np.isfinite(corr) and corr > .15
                and not gaps and abs(lag) < RADIUS), gaps=gaps)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path(os.environ.get("OUT", "artifacts/kinetic")))
    parser.add_argument("--ffmpeg", type=Path)
    parser.add_argument("--bank", type=Path)
    args = parser.parse_args()
    ff = args.ffmpeg or shutil.which("ffmpeg")
    if not ff:
        parser.error("Provide --ffmpeg path to the full ffmpeg executable")
    mp3 = args.bank or ROOT / "assets" / "melee" / "sfx" / "combat.mp3"
    bank = np.frombuffer(subprocess.check_output([str(ff), "-v", "error", "-i", str(mp3),
                         "-ar", str(RATE), "-ac", "1", "-f", "f32le", "pipe:1"]), "<f4")
    rows, pending, errors = [], [], []
    for folder in sorted(args.out.glob("*-*")):
        if not folder.is_dir():
            continue
        key = folder.name
        if not all((folder / name).exists() for name in ("capture.json", "audio.json", "battle.wav")):
            pending.append(key)
            continue
        try:
            row = match(folder, bank)
            rows.append(row)
            print(f"{key:18} {row['sound']:14} {row['scheduledMs']:+7.2f} -> "
                  f"{row['delayMs']:+7.2f} ms   r={row['coefficient']:.3f}"
                  f"{'' if row['matched'] else '   REVIEW'}")
        except Exception as err:
            print(key, "ERROR", repr(err))
            errors.append(dict(key=key, error=repr(err)))
    results = dict(rate=RATE, templateSamples=N, searchRadiusSamples=RADIUS,
                   bankSha256=hashlib.sha256(mp3.read_bytes()).hexdigest(),
                   method="Max dot product of first-difference bank and recorded mono mix, "
                   "coefficient = Pearson r at that offset. delayMs = located waveform origin "
                   "minus first painted contact frame wall time. Negative means audio leads. "
                   "Not speaker latency or a measurement of trailer audio.",
                   rows=rows, pending=pending, errors=errors)
    if not rows:
        parser.error("No full recordings under " + str(args.out))
    dest = args.out / "signal.json"
    temp = dest.with_suffix(".json.partial")
    temp.write_text(json.dumps(results, indent=2, allow_nan=False), encoding="utf-8")
    temp.replace(dest)
    print(f"{len(rows)} measured, {len(pending)} pending, {len(errors)} errors")
    if pending or errors or any(not row["matched"] or abs(row["delayMs"]) > 1000 / 30 for row in rows):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
