"""Vertonte Saetze (WAV) zu js/voice/<film>.<sprache>.js verpacken: python3 voice/build_voice.py <Ordner mit drop.0.ru.wav ...>
Stille an den Raendern kuerzen, Lautheit auf -16 LUFS, MP3 mono 48 kbit/s."""
import base64, json, os, subprocess, sys
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = sys.argv[1]; X = json.load(open(A + '/voice/texte.json')); os.makedirs(A + '/js/voice', exist_ok=True); n = b = 0
AF = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11'
for k, v in X.items():
    for l, T in v.items():
        F = [f'{D}/{k}.{i}.{l}.wav' for i in range(len(T))]
        if not all(map(os.path.exists, F)): print('fehlt', k, l); continue
        M = [subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', AF, '-ac', '1', '-ar', '44100', '-b:a', '48k', '-map_metadata', '-1', '-f', 'mp3', '-'], capture_output=True, check=True).stdout for f in F]
        open(f'{A}/js/voice/{k}.{l}.js', 'w').write(f"KFZ.VOICE['{k}.{l}'] = " + json.dumps([base64.b64encode(m).decode() for m in M], indent=0) + ';\n'); n += len(M); b += sum(map(len, M))
print(n, 'Saetze,', b // 1024, 'KB')
