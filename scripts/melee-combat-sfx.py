"""Build the combat MP3 sprite and its cue table from the CC0 files in the NOTICE."""
import array
import json
from pathlib import Path
import subprocess
import sys

RATE = 24000
# Each layer is source, playback rate, low-pass Hz and relative level.
CUES = {
    "guard": (0.23, .63, [
        ("impactMetal_heavy_003.ogg", .96, 3700, .79),
        ("clink1_0.wav", .90, 4100, .27),
    ]),
    "guardHeavy": (0.31, .78, [
        ("impactMetal_heavy_001.ogg", .87, 3300, .57),
        ("impactMetal_heavy_004.ogg", .91, 2500, .70),
    ]),
    "parry": (0.29, .68, [
        ("bing1.wav", .92, 4700, .68),
        ("impactMetal_heavy_002.ogg", 1.01, 2700, .52),
    ]),
    "parryPrecise": (0.42, .76, [
        ("bong1.wav", .95, 5500, .54),
        ("clink1_0.wav", 1.02, 5800, .57),
        ("impactMetal_heavy_002.ogg", .94, 2300, .50),
    ]),
    "hit": (0.26, .62, [
        ("impactPunch_medium_002.ogg", .98, 3000, .88),
        ("thud3.wav", .86, 2500, .28),
    ]),
    "slash": (0.24, .43, [
        ("knifeSlice.ogg", .88, 4850, 1),
    ]),
    "counter": (0.22, .60, [
        ("impactPunch_heavy_001.ogg", 1.04, 3400, .85),
        ("thud3.wav", 1.03, 4800, .30),
    ]),
    "heavyCounter": (0.38, .82, [
        ("impactPunch_heavy_001.ogg", .90, 3800, .75),
        ("impactMetal_heavy_001.ogg", .87, 5200, .46),
        ("thud2.wav", .84, 4050, .44),
    ]),
    "finisher": (0.67, .94, [
        ("knifeSlice2.ogg", .84, 5100, .44),
        ("bong1.wav", .72, 3750, .62),
        ("impactPunch_heavy_001.ogg", .83, 3300, 1),
        ("thud2.wav", .78, 3000, .51),
    ]),
}


def layer(root, filename, rate, cutoff):
    filters = f"aresample={RATE},asetrate={round(RATE * rate)},aresample={RATE},highpass=f=65,lowpass=f={cutoff}"
    result = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(root / filename), "-af", filters,
        "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-",
    ])
    pcm = array.array("f")
    pcm.frombytes(result)
    peak = max(map(abs, pcm))
    onset = next(i for i, sample in enumerate(pcm) if abs(sample) >= peak * .035)
    return [sample / peak for sample in pcm[max(0, onset - int(.002 * RATE)):]]


def build(root, out):
    sprite = array.array("f")
    markers = {}
    pad = [0.0] * round(.055 * RATE)
    for name, (seconds, peak, layers) in CUES.items():
        sprite.extend(pad)
        samples = round(seconds * RATE)
        mixed = [0.0] * samples
        for filename, rate, cutoff, level in layers:
            for i, sample in enumerate(layer(root, filename, rate, cutoff)[:samples]):
                mixed[i] += sample * level
        fade = round(min(.11, seconds * .25) * RATE)
        for i in range(samples):
            mixed[i] *= min(1, i / 30, (samples - 1 - i) / fade)
        gain = peak / max(map(abs, mixed))
        markers[name] = [round(len(sprite) / RATE, 3), seconds]
        sprite.extend(sample * gain for sample in mixed)
    sprite.extend(pad)
    out.mkdir(parents=True, exist_ok=True)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-",
        "-c:a", "libmp3lame", "-b:a", "48k", str(out / "combat.mp3"),
    ], input=sprite.tobytes(), check=True)
    (out / "combat.json").write_text(json.dumps(markers, indent=2) + "\n")


if __name__ == "__main__":
    build(Path(sys.argv[1]), Path(sys.argv[2]))
