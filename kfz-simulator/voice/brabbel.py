"""Kauderwelsch der Figuren vertonen: brabbel.py <Zielordner>. Acht frei entworfene Stimmen (Qwen3-TTS VoiceDesign, Apache 2.0) sprechen Silben ohne Bedeutung.
Danach brabbel_pack.py <Zielordner> schneidet Wortgruppen und schreibt js/voice/brabbel.js"""
import json, os, random, re, sys, time
SILBEN = 'ba be bo bi da do di la lo li le ma mo mi me na no ni ra ro ri re ta to ti te va vo vi wa wo ja jo ga go gi po pa fa fo sa so si lu mu nu ru tu du bu gu bim bam dol mal nol wim tam pom lam rol bal tol gal min don'.split()
# Silbenfolgen, die auf Russisch oder Deutsch anstößig oder als Wort verständlich wären
WEG = re.compile(r'hu|pi|zd|eba|ebi|ebo|jeb|suk|muda|mudi|bla|ger|nega|nigg|niga|fik|foz|tit|sau|kak|dirn|nut|puta|gavn|govn|sral|ssat|mada|vagin|nazi|mama|papa|auto|motor|da da|nein|nado|voda|baba|bomba|sado|homo|pedi|dodi|loli|tama|napom|pomni|allah|jidi|jido')
def wort(r, n):
    while True:
        w = ''.join(r.choice(SILBEN) for _ in range(n))
        if not WEG.search(w) and not re.search(r'(.)\1', w): return w
def satz(r, ende):
    n = r.choice([3, 4, 4, 5]); W = [wort(r, r.choice([1, 2, 2, 3])) for _ in range(n)]
    if WEG.search(''.join(W)) or len(set(W)) < n: return satz(r, ende)
    if n > 3: W[1] += ','
    return ' '.join(W).capitalize() + ende
def text(s): r = random.Random(s); return ' '.join(satz(r, e) for e in '.?.!.?.!.')
STIL = 'Cartoon character speaking a playful invented nonsense language, animated and expressive, lively pitch movement, clear short sentences with a short pause after each one. Clean close studio recording, no music, no effects.'
STIMMEN = { 'm_jung': 'A young man in his twenties, light, cheerful, slightly cheeky, bouncy voice.', 'm_mitte': 'A man of about forty, friendly, round, warm, slightly comical voice.', 'm_tief': 'A big older man, deep, gravelly, grumpy but kind-hearted cartoon voice, slow.', 'm_nase': 'A skinny middle-aged man, high, nasal, fussy, comical voice.',
  'w_jung': 'A young woman in her twenties, bright, quick, bubbly cartoon voice.', 'w_mitte': 'A woman of about forty, warm, melodic, confident, slightly comical voice.', 'w_alt': 'An old lady, thin, slightly trembling, sweet and mischievous cartoon grandmother voice.', 'w_schrill': 'A woman with a high, theatrical, exaggerated, dramatic cartoon voice.' }
if __name__ == '__main__':
    D = sys.argv[1]; os.makedirs(D, exist_ok=True); N = list(STIMMEN); X = {n: text(100 + i) for i, n in enumerate(N)}; json.dump(X, open(D + '/texte.json', 'w'), indent=1); print(json.dumps(X, indent=1), flush=True)
    if '--text' in sys.argv: sys.exit()
    import torch, soundfile as sf; from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(4); m = Qwen3TTSModel.from_pretrained(os.environ.get('MODELL', 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'), device_map='cpu', dtype=torch.bfloat16)
    for a in range(0, len(N), 4):
        B = N[a:a + 4]; torch.manual_seed(7 + a); t = time.time(); w, sr = m.generate_voice_design(text=[X[n] for n in B], language=['Italian'] * len(B), instruct=[STIMMEN[n] + ' ' + STIL for n in B])
        for n, y in zip(B, w): sf.write(f'{D}/{n}.wav', y, sr); print(n, round(len(y) / sr, 1), 's', flush=True)
        print('Rechenzeit', round(time.time() - t), flush=True)
