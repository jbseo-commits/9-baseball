"""Create the 36-second battle loop from verified Great Labyrinth FLAC with FFmpeg."""
import array
import subprocess
import sys

sample_rate = 44100
channels = 2
length = 36 * sample_rate * channels
fade = round(0.09 * sample_rate) * channels
pcm = array.array("f")
pcm.frombytes(subprocess.check_output([
    "ffmpeg", "-v", "error", "-ss", "8.25", "-t", "36.09",
    "-i", sys.argv[1], "-f", "f32le", "-ar", str(sample_rate), "-ac", str(channels), "-",
]))
assert len(pcm) >= length + fade
for sample in range(fade):
    blend = (sample // channels) / (fade // channels - 1)
    pcm[sample] = pcm[length + sample] * (1 - blend) + pcm[sample] * blend
subprocess.run([
    "ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(sample_rate), "-ac", str(channels), "-i", "-",
    "-af", "volume=-2dB", "-c:a", "libmp3lame", "-b:a", "80k", sys.argv[2],
], input=pcm[:length].tobytes(), check=True)
