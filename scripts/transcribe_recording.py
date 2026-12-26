import sys
from pathlib import Path
import os
import imageio_ffmpeg

ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
os.environ['PATH'] = str(Path(ffmpeg).parent) + os.pathsep + os.environ.get('PATH', '')
import whisper
import subprocess
import numpy as np

src = Path(sys.argv[1])
print('Decoding audio...', flush=True)
cmd = [ffmpeg, '-nostdin', '-threads', '0', '-i', str(src), '-f', 's16le', '-ac', '1', '-acodec', 'pcm_s16le', '-ar', '16000', '-']
raw = subprocess.run(cmd, capture_output=True, check=True).stdout
audio = np.frombuffer(raw, np.int16).flatten().astype(np.float32) / 32768.0
out = Path(sys.argv[2])
model_name = sys.argv[3] if len(sys.argv) > 3 else 'small'
print(f'Loading model {model_name}...', flush=True)
model = whisper.load_model(model_name, download_root=os.environ.get('WHISPER_DOWNLOAD_ROOT', r'E:\whisper-cache'))
print('Transcribing...', flush=True)
result = model.transcribe(audio, language='vi', task='transcribe', fp16=False, verbose=False, condition_on_previous_text=True)
lines = []
for seg in result.get('segments', []):
    start = seg['start']; end = seg['end']; text = seg['text'].strip()
    lines.append(f'[{int(start//60):02d}:{start%60:05.2f} - {int(end//60):02d}:{end%60:05.2f}] {text}')
out.write_text('\n'.join(lines) + '\n', encoding='utf-8')
print(f'Wrote {len(lines)} segments to {out}', flush=True)
