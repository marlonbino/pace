import math, wave, struct, pathlib
raw=pathlib.Path("android/app/src/main/res/raw")
raw.mkdir(parents=True,exist_ok=True)
rate=44100
with wave.open(str(raw/"pace_chime.wav"),"wb") as out:
    out.setparams((1,2,rate,0,'NONE','NONE'))
    samples=bytearray()
    for i in range(rate*15):
        sample=0
        for onset,hz in [(0,659.25),(.32,880),(.7,1108.73),(1.18,880)]:
            t=(i/rate)%3-onset
            if t>=0:
                sample+=min(1,t*100)*math.exp(-3.2*t)*math.sin(2*math.pi*hz*t)
        samples.extend(struct.pack('<h',int(31800*math.tanh(1.65*sample))))
    out.writeframes(samples)
