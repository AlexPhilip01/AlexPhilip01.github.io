# Makes the narration of the introduction: rhul/assets/intro/narration.mp3 and narration.json (the time of every phrase).
#
# The voice is SYNTHETIC. It is "bf_emma", a British English voice of Kokoro (hexgrad, version 0.19, Apache License 2.0), run on this
# computer; nobody was recorded and no online service was used. The words are Alex Philip's script, unchanged.
#   model:   https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-en-v0_19.tar.bz2   (unpacked: MODEL below)
#   needs:   pip install onnxruntime misaki num2words spacy soundfile numpy scipy ; spaCy's en_core_web_sm ; ffmpeg
#   run:     python3 make_narration.py <model folder> <output folder>
# The sentences are spoken whole, so that the melody is right. Only the silences between phrases are lengthened, where the model itself is silent.
import json, subprocess, sys, warnings
import numpy as np, onnxruntime as ort, soundfile as sf
from misaki import en
warnings.filterwarnings('ignore')
MODEL, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
VOICE, SPEED, RATE = 7, 0.9, 24000   # 7 is bf_emma

SCRIPT = [
    'Welcome to RHUL Digital Campus.',
    'Explore a detailed interactive representation of Royal Holloway, University of London.',
    'Discover its iconic architecture, campus landmarks, academic buildings, library and surrounding environment.',
    'Drive through the campus, explore on foot and discover the places that make this university distinctive.',
    'This independent digital campus experience was designed and developed by Alex Philip.',
    'Welcome to RHUL Digital Campus.',
    'Your exploration begins here.',
]
# phrases that get a mark of their own, and the pause after each (seconds). The pictures change in these pauses.
PHRASES = {
    1: [('Explore a detailed interactive representation of', 0), ('Royal Holloway, University of London.', 0.9)],
    2: [('Discover its iconic architecture, campus landmarks,', 1.8), ('academic buildings,', 2.1), ('library and surrounding environment.', 1.5)],
    3: [('Drive through the campus,', 0), ('explore on foot and discover the places that make this university distinctive.', 1.0)],
}
CUT = {1: [2.95], 2: [3.53, 4.76], 3: [1.49]}   # about where the model falls silent between those phrases
PAUSE = {0: 0.9, 4: 1.1, 5: 0.45, 6: 1.3}
LEAD = 0.8

SAY = {'Holloway': 'hˈɒləwˌA', 'RHUL': 'ˌɑː ˌAʧ jˌuː ˈɛl', 'Alex': 'ˈalɪks', 'Philip': 'fˈɪlɪp'}
LONG = {'A': 'eɪ', 'I': 'aɪ', 'W': 'aʊ', 'Y': 'ɔɪ', 'Q': 'əʊ', 'ʤ': 'dʒ', 'ʧ': 'tʃ', 'ᵊ': 'ə'}

def phonemes(text, g2p):
    for w, p in SAY.items(): text = text.replace(w, f'[{w}](/{p}/)')
    p = ''.join(LONG.get(c, c) for c in g2p(text)[0])
    return p.replace('ɪksplˈɔː ', 'ɪksplˈɔːɹ ')   # "explore a", "explore on": the r is heard before a vowel

def quiet(x, near):   # the silent stretch around or nearest to a moment
    n = 120; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)) < 0.006
    runs, a = [], None
    for k, v in enumerate(list(e) + [False]):
        if v and a is None: a = k
        if not v and a is not None: runs.append((a * n, k * n)); a = None
    return min((r for r in runs if r[1] - r[0] >= 0.05 * RATE), key=lambda r: max(0, r[0] - near * RATE, near * RATE - r[1]))

def main():
    tok = {}
    for l in open(MODEL + 'tokens.txt', encoding='utf8'):
        k, v = l.rstrip('\n').rsplit(' ', 1); tok[k or ' '] = int(v)
    voices = np.fromfile(MODEL + 'voices.bin', dtype=np.float32).reshape(11, -1, 1, 256)
    net, g2p = ort.InferenceSession(MODEL + 'model.onnx'), en.G2P(trf=False, british=True, fallback=None)
    out, marks, t = [np.zeros(int(LEAD * RATE))], [], LEAD
    def put(x, text, sentence, pause):
        nonlocal t
        a = quiet(x, 0)[1] if np.abs(x[:240]).max() < 0.006 else 0; b = quiet(x, len(x) / RATE)[0] if np.abs(x[-240:]).max() < 0.006 else len(x)
        a, b = max(0, a - 480), min(len(x), b + 1200); y = x[a:b].copy()
        y[:120] *= np.linspace(0, 1, 120); y[-240:] *= np.linspace(1, 0, 240)
        marks.append({'t': round(t, 3), 'end': round(t + len(y) / RATE, 3), 'sentence': sentence, 'text': text})
        out.append(y); out.append(np.zeros(int(pause * RATE))); t += len(y) / RATE + int(pause * RATE) / RATE
    for i, s in enumerate(SCRIPT):
        p = phonemes(s, g2p); ids = [0] + [tok[c] for c in p] + [0]
        x = net.run(None, {'tokens': np.array([ids], dtype=np.int64), 'style': voices[VOICE, len(ids) - 2], 'speed': np.array([SPEED], dtype=np.float32)})[0].reshape(-1).astype(np.float64)
        if i not in PHRASES: put(x, s, i, PAUSE[i]); continue
        cuts = [sum(quiet(x, c)) // 2 for c in CUT[i]]; parts = np.split(x, cuts)
        for part, (text, pause) in zip(parts, PHRASES[i]): put(part, text, i, pause) if pause or len(parts) == 1 else put(part, text, i, 0.12)
    y = np.concatenate(out); sf.write('/tmp/narration_raw.wav', y, RATE)
    # no compression and no effects: the rumble below speech is taken off, and one gain sets the level (-20 LUFS, peaks below -3 dB)
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', '/tmp/narration_raw.wav', '-af', 'highpass=f=65,ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    lufs = float([l for l in m.split('\n') if l.strip().startswith('I:')][-1].split()[1]); peak = float([l for l in m.split('\n') if l.strip().startswith('Peak:')][-1].split()[1])
    gain = min(-20 - lufs, -3 - peak); print('loudness', lufs, 'peak', peak, 'gain', round(gain, 2))
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', '/tmp/narration_raw.wav', '-af', f'highpass=f=65,volume={gain}dB,aresample=44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k',
                    '-metadata', 'title=RHUL Digital Campus: introduction', '-metadata', 'comment=Synthetic voice: Kokoro 0.19 bf_emma (Apache-2.0). Script by Alex Philip.', OUT + 'narration.mp3'], check=True)
    json.dump({'voice': 'Synthetic British English voice: Kokoro 0.19, bf_emma (Apache License 2.0)', 'length': round(len(y) / RATE, 3), 'phrases': marks}, open(OUT + 'narration.json', 'w'), indent=1)
    for k in marks: print(k)
    print('length', round(len(y) / RATE, 2))
main()
