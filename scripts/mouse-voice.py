#!/usr/bin/env python3
"""Turn one of the mouse's raw recordings into the clip the app plays.

Her designed voice sounded too close to Milo's, so every line is raised four semitones
(pitch and formants together, which makes it small and squeaky), played 8% faster, and
brought to Milo's loudness. Use this for every mouse line so that they stay alike.

    python3 scripts/mouse-voice.py raw.wav public/audio/mouse-line.mp3
"""
import re
import subprocess
import sys

SEMITONES = 4
TEMPO = 1.08
# Milo's clips measure about -19 LUFS. At the same reading her thin, high voice was heard
# as faint beside his, so she is set 3 dB above him.
LOUDNESS = -16.0
PEAK = 0.89


def ffmpeg(*arguments):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *arguments], check=True,
                          capture_output=True, text=True).stderr


def loudness(source, filters):
    report = ffmpeg('-i', source, '-af', f'{filters},ebur128', '-f', 'null', '-')
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', report)[-1])


def convert(source, target):
    ratio = 2 ** (SEMITONES / 12)
    effect = f'aresample=48000,asetrate={48000 * ratio:.0f},aresample=48000,atempo={TEMPO / ratio:.5f}'
    gain = LOUDNESS - loudness(source, effect)
    ffmpeg('-y', '-i', source, '-af', f'{effect},volume={gain:.2f}dB,alimiter=limit={PEAK}:level=false',
           '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', '128k', '-ar', '48000', '-ac', '1', target)
    return gain


if __name__ == '__main__':
    print(f'gain {convert(sys.argv[1], sys.argv[2]):+.1f} dB')
