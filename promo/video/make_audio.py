"""Lay the six narration clips onto a single timeline matching the video scenes."""
import wave, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(HERE, "audio")
DUR = [4.6, 6.9, 3.5, 4.0, 4.2, 5.4]
SR = 22050

total = int(sum(DUR) * SR)
buf = np.zeros(total, dtype=np.int16)
t = 0.0
for i, d in enumerate(DUR, 1):
    w = wave.open(os.path.join(AUDIO, "scene%d.wav" % i))
    assert w.getframerate() == SR and w.getnchannels() == 1 and w.getsampwidth() == 2
    data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.int32)
    data = np.clip(data * 1.5, -32768, 32767).astype(np.int16)  # make speech a bit louder
    start = int(t * SR)
    end = min(total, start + len(data))
    buf[start:end] = data[: end - start]
    t += d

out = wave.open(os.path.join(AUDIO, "narration.wav"), "wb")
out.setnchannels(1); out.setsampwidth(2); out.setframerate(SR)
out.writeframes(buf.tobytes()); out.close()
print("narration.wav", round(len(buf) / SR, 2), "s")
