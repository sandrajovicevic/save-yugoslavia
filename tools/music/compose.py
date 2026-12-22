"""Original soundtrack, synthesised in the style of a 16-bit console. python compose.py outdir
Seamless loops: each file is [last .25s][loop][first .25s]; the game loops the middle."""
import numpy as np, sys, re, subprocess, json, os
SR=32000; OUT=sys.argv[1]; rng=np.random.default_rng(45)
NM=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def midi(n): m=re.match(r'([A-G])([#b]?)(\d)',n); return 12*(int(m[3])+1)+NM[m[1]]+{'#':1,'b':-1,'':0}[m[2]]
hz=lambda m:440*2**((m-69)/12)
def env(n,a,d,s,r,hold):
    t=np.arange(n)/SR; e=np.where(t<a,t/a,s+(1-s)*np.exp(-(t-a)/d)); return e*np.clip((hold+r-t)/r,0,1)
def lp(x,fc):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/fc)**4)**.5,len(x))
def osc(kind,f,n,vib=0,vr=5.5,det=0):
    t=np.arange(n)/SR; ph=f*(1+det)*t+vib*f/(2*np.pi*vr)*(1-np.cos(2*np.pi*vr*t))*np.clip(t/.25,0,1); y=np.zeros(n)
    K=max(1,min(24,int(SR*.42/f)))
    for k in range(1,K+1):
        a={'saw':1/k,'sq':(1/k if k%2 else 0),'pulse':np.sin(np.pi*k*.25)/k*1.6,'tri':((-1)**(k//2)/k**2 if k%2 else 0)}[kind]
        if a: y+=a*np.sin(2*np.pi*k*ph)
    return y
def note(ins,m,dur):
    f=hz(m); rel=dict(harm=.08,lead=.09,bell=.8,bass=.05,tamb=.15,str=.35,brass=.1,organ=.12,ep=.4)[ins]; n=int((dur+rel)*SR); E=lambda a,d,s:env(n,a,d,s,rel,dur)
    if ins=='harm': y=(osc('pulse',f,n,.005,5,.004)+osc('saw',f,n,.005,5,-.005)*.7+osc('pulse',2*f,n,0,5,.002)*.25)*.33; return lp(y,3800)*E(.035,.6,.8)
    if ins=='lead': return lp(osc('sq',f,n,.007,6),4200)*.42*E(.008,.35,.55)
    if ins=='bell': t=np.arange(n)/SR; return np.sin(2*np.pi*f*t+1.8*np.exp(-t*5)*np.sin(2*np.pi*3.5*f*t))*.5*np.exp(-t*3.2)*np.clip((dur+rel-t)/rel,0,1)
    if ins=='ep': t=np.arange(n)/SR; return np.sin(2*np.pi*f*t+1.1*np.exp(-t*3)*np.sin(2*np.pi*f*t))*.4*E(.004,.9,.3)
    if ins=='bass': return lp(osc('tri',f,n)*.8+osc('sq',f,n)*.22,1200)*E(.005,.25,.6)
    if ins=='tamb':
        t=np.arange(n)/SR; y=sum(np.sin(2*np.pi*k*f*t*(1+.0003*k*k))*np.exp(-t*(3+1.6*k))/k**.9 for k in range(1,min(14,int(SR*.45/f)))); return y*.42*np.clip((dur+rel-t)/rel,0,1)*np.clip(t/.002,0,1)
    if ins=='str': return lp(osc('saw',f,n,.004,5,.004)+osc('saw',f,n,.004,4.6,-.004),2300)*.2*E(.14,2,.85)
    if ins=='brass': return lp(osc('saw',f,n,.004)*.5,3000)*E(.03,.18,.55)
    if ins=='organ': return (osc('sq',f,n)*.2+np.sin(2*np.pi*2*f*np.arange(n)/SR)*.15+np.sin(2*np.pi*.5*f*np.arange(n)/SR)*.25)*E(.03,3,.9)
def drum(k):
    if k=='k': n=int(.22*SR);t=np.arange(n)/SR; return np.sin(2*np.pi*(48*t+32*(1-np.exp(-t*28))/28*4))*np.exp(-t*16)*.95
    if k=='s': n=int(.2*SR);t=np.arange(n)/SR; return (rng.normal(0,1,n)*np.exp(-t*21)*.4+np.sin(2*np.pi*185*t)*np.exp(-t*26)*.45)
    if k=='h': n=int(.05*SR);t=np.arange(n)/SR; x=rng.normal(0,1,n); return np.diff(x,prepend=0)*np.exp(-t*85)*.2
    if k=='o': n=int(.2*SR);t=np.arange(n)/SR; x=rng.normal(0,1,n); return np.diff(x,prepend=0)*np.exp(-t*17)*.16
    if k=='d': n=int(.3*SR);t=np.arange(n)/SR; return np.sin(2*np.pi*(82*t+26*(1-np.exp(-t*20))/20*2))*np.exp(-t*11)*.9       # tapan, low
    if k=='t': n=int(.09*SR);t=np.arange(n)/SR; return np.sin(2*np.pi*400*t)*np.exp(-t*45)*.35+rng.normal(0,1,n)*np.exp(-t*60)*.16  # tapan, stick
class Song:
    def __init__(s,bpm,beats): s.b=60/bpm; s.L=int(round(beats*s.b*SR)); s.buf=np.zeros((2,s.L+4*SR))
    def add(s,y,t,g=1,pan=0):
        i=int(t*s.b*SR); y=y[:s.buf.shape[1]-i]; s.buf[0,i:i+len(y)]+=y*g*np.cos((pan+1)*np.pi/4)*1.2; s.buf[1,i:i+len(y)]+=y*g*np.sin((pan+1)*np.pi/4)*1.2
    def line(s,ins,seq,t0,g=1,pan=0,tr=0,gate=.92,scale=1,harm=None):
        t=t0
        for tok in seq.split():
            if tok=='|': continue
            n,d=tok.split(':'); d=float(d)*scale
            if n!='r':
                s.add(note(ins,midi(n)+tr,d*s.b*gate),t,g,pan)
                if harm: s.add(note(ins,harm(midi(n))+tr,d*s.b*gate),t,g*.55,-pan)
            t+=d
        return t
    def drums(s,pat,t0,step,reps,g=1):
        for r in range(reps):
            for i,c in enumerate(pat):
                for ch in c if isinstance(c,(list,tuple)) else [c]:
                    if ch!='.': s.add(drum(ch),t0+(r*len(pat)+i)*step,g*(1 if i%4==0 else .85),{'h':.3,'o':.3,'t':-.25}.get(ch,0))
    def save(s,name,echo=.27,fb=.3,wet=.2):
        d=int(echo*SR); x=s.buf; w=np.zeros_like(x); src=np.stack([lp(x[0],3400),lp(x[1],3400)])
        for k in range(1,6):
            a=np.roll(src if k%2 else src[::-1],d*k,axis=1); a[:,:d*k]=0; w+=a*fb**(k-1)
        x=x+w*wet; loop=x[:,:s.L].copy(); tail=x[:,s.L:]; loop[:,:tail.shape[1]]+=tail
        loop=np.tanh(loop/np.percentile(np.abs(loop),99.7)*.85)*.8
        p=SR//4; full=np.concatenate([loop[:,-p:],loop,loop[:,:p]],1); raw=(full.T*32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','128k',f'{OUT}/{name}.mp3'],input=raw,check=True)
        print(name,round(s.L/SR,2),'s peak',round(float(np.abs(loop).max()),2),'rms',round(float(np.sqrt((loop**2).mean())),3)); return s.L/SR
CH={'E':'E3 G#3 B3','Dm':'D3 F3 A3','Gm':'G3 Bb3 D4','A7':'A3 C#4 E4 G4','Bb':'Bb3 D4 F4','F':'F3 A3 C4','C':'C4 E4 G4','Eo':'E3 G3 Bb3 D4','G':'G3 B3 D4','Em':'E3 G3 B3','Am':'A3 C4 E4','D':'D3 F#3 A3','D7':'D3 F#3 A3 C4','Bm':'B3 D4 F#4','Cm':'C4 Eb4 G4','Eb':'Eb3 G3 Bb3'}
def third(scale):
    pcs=[NM[x[0]]+{'#':1,'b':-1}.get(x[1:],0) for x in scale]
    def f(m):
        k=0
        while k<2:
            m-=1
            if m%12 in [p%12 for p in pcs]: k+=1
        return m
    return f
meta={}
# --- 1. Plavi voz (title) : nostalgic, D minor, harmonika + tamburica
A="A4:1 D5:1.5 E5:.5 F5:1 | G5:1 F5:.5 E5:.5 D5:2 | C#5:1 E5:1 G5:1 F5:.5 E5:.5 | F5:1 D5:2 r:1 | D5:.5 F5:.5 Bb5:1.5 A5:.5 G5:1 | A5:1.5 G5:.5 F5:1 C5:1 | G5:.75 F5:.25 E5:.5 D5:.5 C#5:1 E5:1 | D5:3 r:1"
B="C5:.5 F5:.5 A5:2 G5:.5 F5:.5 | G5:1.5 E5:.5 C5:2 | Bb4:.5 D5:.5 G5:2 F5:.5 E5:.5 | F5:1.5 D5:.5 A4:2 | D5:1 F5:1 Bb5:1 A5:1 | C6:1.5 A5:.5 F5:2 | G5:1 Bb5:1 A5:.5 G5:.5 F5:.5 E5:.5 | E5:2 C#5:1 A4:1"
cA=['Dm','Gm','A7','Dm','Bb','F','Gm/A7','Dm']; cB=['F','C','Gm','Dm','Bb','F','Eo','A7']; TH=third(['D','E','F','G','A','Bb','C'])
def back(s,ch,t0,bpb,style,g=1):
    for i,c in enumerate(ch):
        for j,cc in enumerate(c.split('/')):
            n=c.count('/')+1; L=bpb/n; T=t0+i*bpb+j*L; ns=[midi(x) for x in CH[cc].split()]; root=ns[0]-12 if ns[0]>=52 else ns[0]
            if root>45: root-=12
            if style=='waltzy':
                k=0
                while k<L:
                    s.add(note('bass',root if k%2==0 else root+7-(12 if root>38 else 0),.8*s.b),T+k,.62*g); 
                    [s.add(note('tamb',m+12,.3*s.b),T+k+.5+q*.02,.2*g,.35) for q,m in enumerate(ns)]; k+=1
                [s.add(note('str',m+(12 if m<55 else 0),L*s.b),T,.3*g,-.2) for m in ns]
            if style=='disco':
                k=0
                while k<L:
                    s.add(note('bass',root,.3*s.b),T+k,.62*g); s.add(note('bass',root+12,.25*s.b),T+k+.5,.5*g)
                    [s.add(note('ep',m+12,.2*s.b),T+k+(.5 if int(k)%2==0 else .25),.2*g,.4) for m in ns]; k+=1
                [s.add(note('str',m+12,L*s.b),T,.26*g,-.35) for m in ns]
            if style=='slow':
                [s.add(note('organ',m,L*s.b),T,.42*g,q*.2-.3) for q,m in enumerate(ns)]; s.add(note('bass',root,L*s.b),T,.5*g)
            if style=='seven':
                for k,acc in((0,1),(2,.8),(4,.9),(5,0),(6,.55)):
                    if acc: s.add(note('bass',root if k in(0,4) else root+7-(12 if root>38 else 0),1.3*s.b if k!=6 else .7*s.b),T+k,.6*g*acc)
                    if k in(2,5,6,4): [s.add(note('tamb',m+12,.5*s.b),T+k,.17*g,.35) for m in ns]
s=Song(98,32*4)
back(s,cA,0,4,'waltzy',.9); s.line('tamb',A,0,.62,-.1,12,harm=TH)
back(s,cA,32,4,'waltzy'); s.line('harm',A,32,.8,-.05,harm=TH); s.drums('h.h.s.h.',32,.5,8,.55); s.drums('k...k...',32,.5,8,.6)
back(s,cB,64,4,'waltzy'); s.line('harm',B,64,.8,-.05); s.line('bell',B,64,.25,.3,12); s.drums([('k','h'),'h',('s','h'),'h',('k','h'),'k',('s','h'),'h'],64,.5,8,.6)
back(s,cA,96,4,'waltzy'); s.line('harm',A,96,.8,-.05,harm=TH); s.line('bell',A,96,.2,.4,12); s.drums([('k','h'),'h',('s','h'),'h',('k','h'),'k',('s','h'),'h'],96,.5,8,.6)
meta['plavi-voz']=s.save('plavi-voz')
# --- 2. Petoletka (map) : seventies schlager-disco, G major
A2="r:.5 B4:.5 D5:.5 G5:1 F#5:.5 E5:1 | D5:.5 E5:1 B4:2.5 | r:.5 C5:.5 E5:.5 A5:1 G5:.5 E5:1 | F#5:.5 E5:1 D5:2.5 | r:.5 B4:.5 D5:.5 G5:1 F#5:.5 E5:1 | G5:.5 B5:1 G5:.5 E5:2 | C5:.5 E5:.5 G5:1 F#5:.5 A5:.5 C6:.5 A5:.5 | B5:1 G5:2 r:1"
B2="E5:1.5 G5:.5 C6:2 | D6:1 C6:.5 A5:.5 F#5:2 | D5:1.5 F#5:.5 B5:2 | G5:1 F#5:.5 E5:.5 B4:2 | C5:.5 E5:.5 A5:1 B5:.5 A5:.5 G5:1 | F#5:.5 A5:.5 D6:1 C6:1 A5:1 | B5:2 G5:1 D5:1 | A5:1 F#5:1 D5:1 r:1"
c1=['G','Em','Am','D7','G','Em','C/D','G']; c2=['C','D','Bm','Em','Am','D','G','D7']; TG=third(['G','A','B','C','D','E','F#'])
disco=[('k','h'),'h',('o',),'h',('k','s'),'h',('o',),'h']
s=Song(116,40*4)
for i,(m,c,ins,g) in enumerate(((None,c1,None,0),(A2,c1,'lead',.55),(B2,c2,'brass',.8),(A2,c1,'lead',.55),(B2,c2,'harm',.7))):
    back(s,c,i*32,4,'disco',.95); s.drums(disco,i*32,.5,8,.62)
    if m: s.line(ins,m,i*32,g,-.05,harm=TG if ins!='brass' else None)
    if i==0: s.line('bell','G5:.5 D6:.5 B5:.5 G5:.5 D6:.5 B5:.5 G5:.5 D5:.5 | '*1+'G5:.5 B5:.5 E6:.5 B5:.5 G5:.5 E5:.5 G5:.5 B5:.5 | A5:.5 C6:.5 E6:.5 C6:.5 A5:.5 E5:.5 A5:.5 C6:.5 | F#5:.5 A5:.5 D6:.5 A5:.5 F#5:.5 D5:.5 F#5:.5 A5:.5 | G5:.5 D6:.5 B5:.5 G5:.5 D6:.5 B5:.5 G5:.5 D5:.5 | G5:.5 B5:.5 E6:.5 B5:.5 G5:.5 E5:.5 G5:.5 B5:.5 | E5:.5 G5:.5 C6:.5 G5:.5 F#5:.5 A5:.5 D6:.5 A5:.5 | G5:1 D5:1 G5:2',0,.4,.2)
    if ins=='brass': s.line('bell',m,i*32,.2,.35,12)
meta['petoletka']=s.save('petoletka',echo=.258)
# --- 3. Sedam osmina (crisis) : 7/8, D hijaz, tapan
A3="D5:2 Eb5:2 F#5:3 | G5:1 F#5:1 Eb5:2 D5:3 | C5:2 Eb5:1 D5:1 C5:1 Bb4:1 C5:1 | D5:4 r:3 | D5:2 F#5:2 G5:3 | A5:1 Bb5:1 A5:2 G5:1 F#5:1 G5:1 | A5:2 G5:1 F#5:1 Eb5:1 F#5:1 Eb5:1 | D5:6 r:1"
B3="G5:2 A5:2 Bb5:3 | Bb5:1 C6:1 Bb5:1 A5:1 G5:3 | Eb5:2 G5:2 C6:1 Bb5:1 G5:1 | A5:4 F#5:3 | Bb5:2 G5:2 Eb5:3 | F#5:1 G5:1 A5:2 F#5:3 | G5:1 F#5:1 Eb5:1 D5:1 C5:1 D5:1 Eb5:1 | D5:6 r:1"
k1=['D','D','Cm','D','D','Gm','Eb','D']; k2=['Gm','Gm','Cm','D','Eb','D','Cm','D']; seven=['d','t','t','.','d','t','t']
s=Song(330,7*40)
for i,(m,c,ins,g) in enumerate(((None,k1,None,0),(A3,k1,'tamb',.75),(A3,k1,'harm',.72),(B3,k2,'harm',.72),(A3,k1,'lead',.45))):
    back(s,c,i*56,7,'seven',.95); s.drums(seven,i*56,1,8,.62)
    if m: s.line(ins,m,i*56,g,0,0)
    if i>=2: [s.add(note('str',midi('D3'),7*s.b),i*56+k*7,.22,-.3) for k in range(8)]
meta['sedam-osmina']=s.save('sedam-osmina',echo=.36,wet=.24)
# --- 4. Epilogue: the title tune, slowed to a hymn
s=Song(60,16*4); back(s,cA,0,4,'slow'); s.line('bell',A,0,.5,0); back(s,cB,32,4,'slow'); s.line('str',B,32,1.3,0); s.line('bell',B,32,.25,.2)
meta['epilog']=s.save('epilog',echo=.5,fb=.45,wet=.35)
# --- 5. Novi val (map, 1980-86) : new-wave eighths, chorus guitar, E minor
CH.update({'B7':'B3 D#4 F#4 A4'}); TE=third(['E','F#','G','A','B','C','D'])
A5="E5:1 E5:.5 G5:.5 F#5:1 D5:1 | E5:1.5 B4:.5 B4:2 | C5:1 C5:.5 E5:.5 D5:1 B4:1 | A4:1.5 B4:.5 A4:2 | E5:1 E5:.5 G5:.5 F#5:1 D5:1 | G5:1.5 A5:.5 B5:2 | C6:1 B5:.5 A5:.5 G5:1 F#5:1 | F#5:1.5 E5:.5 E5:2"
B5="B5:1.5 A5:.5 G5:1 D5:1 | A5:1.5 G5:.5 F#5:2 | G5:1 E5:1 C5:1 E5:1 | G5:1 F#5:1 D#5:2 | B5:1.5 A5:.5 G5:1 D5:1 | A5:1 B5:1 C6:1 A5:1 | B5:1 G5:.5 E5:.5 G5:1 E5:1 | F#5:2 D#5:1 B4:1"
c5=['Em','G','C','D','Em','G','C','B7']; d5=['G','D','C','B7','G','Am','Em','B7']
def wave(s,ch,t0,g=1,pad=True):
    for i,c in enumerate(ch):
        ns=[midi(x) for x in CH[c].split()]; root=ns[0]-12 if ns[0]>=52 else ns[0]; root-=12 if root>45 else 0; T=t0+i*4
        for k in range(8): s.add(note('bass',root+(12 if k in(3,6) else 0),.42*s.b),T+k*.5,.56*g)
        for k in range(8): s.add(note('tamb',ns[(0,2,1,2,0,2,1,2)[k]%len(ns)]+12,.45*s.b),T+k*.5,.2*g,.5 if k%2 else -.5)
        if pad: [s.add(note('str',m+(12 if m<55 else 0),4*s.b),T,.24*g,-.2) for m in ns]
beat=[('k','h'),'h',('s','h'),'h','k',('k','h'),('s','h'),'o']
s=Song(144,40*4)
for i,(m,c,ins,g) in enumerate(((None,c5,None,0),(A5,c5,'lead',.5),(B5,d5,'harm',.66),(A5,c5,'ep',1.1),(B5,d5,'lead',.5))):
    wave(s,c,i*32,.95,i>0); s.drums(beat,i*32,.5,8,.66)
    if m: s.line(ins,m,i*32,g,-.05,harm=TE if i in(2,4) else None)
meta['novi-val']=s.save('novi-val',echo=.208)
# --- 6. Restrikcije (map, 1987) : the disco of the seventies in minor, slower, with the lights going out
A6="r:.5 B4:.5 E5:.5 G5:1 F#5:.5 E5:1 | D5:.5 C5:1 B4:2.5 | r:.5 C5:.5 E5:.5 A5:1 G5:.5 E5:1 | F#5:.5 D#5:1 B4:2.5 | r:.5 B4:.5 E5:.5 G5:1 F#5:.5 E5:1 | G5:.5 B5:1 A5:.5 G5:2 | A5:.5 G5:.5 E5:1 F#5:.5 D#5:.5 B4:1 | E5:3 r:1"
c6=['Em','C','Am','B7','Em','G','Am/B7','Em']
half=[('k','h'),'.','h','.',('s','h'),'.','h','k']
s=Song(88,24*4)
for i,(ins,g) in enumerate(((None,0),('harm',.72),('bell',.42))):
    back(s,c6,i*32,4,'slow',.7); s.drums(half,i*32,.5,8,.5)
    for k,c in enumerate(c6):
        r0=midi(CH[c.split('/')[0]].split()[0]); r0-=12 if r0>=52 else 0; r0-=12 if r0>45 else 0
        for q in range(4): s.add(note('bass',r0,.6*s.b),i*32+k*4+q,.34)
    if ins: s.line(ins,A6,i*32,g,0,0,harm=TE if ins=='harm' else None)
meta['restrikcije']=s.save('restrikcije',echo=.34,fb=.42,wet=.32)
# --- 7. Balvan (map, 1988-91) : a military march that cannot keep its pulse; 7/8 against the snare, A minor
A7="A4:.5 C5:.5 E5:1 D5:.5 C5:1 | B4:.5 C5:.5 D5:1 C5:.5 B4:1 | A4:.5 C5:.5 E5:1 F5:.5 E5:1 | D5:1 C5:.5 B4:2 | F5:.5 E5:.5 D5:1 C5:.5 D5:1 | E5:.5 D5:.5 C5:1 B4:.5 C5:1 | B4:.5 C5:.5 D5:1 B4:.5 G#4:1 | A4:3.5"
c7=['Am','G','Am','E','Dm','C','E','Am']
march=[('k','h'),'h','s','s',('k','h'),'h','s']
s=Song(116,3.5*32)
for i,(ins,g) in enumerate(((None,0),('harm',.62),('str',.95),('harm',.62))):
    for k,c in enumerate(c7):
        ns=[midi(x) for x in CH[c].split()]; r0=ns[0]-12 if ns[0]>=52 else ns[0]; r0-=12 if r0>45 else 0; t0=i*28+k*3.5
        for q,d in((0,1),(1,1),(2,1.5)): s.add(note('bass',r0+(7 if q==2 else 0),d*.8*s.b),t0+q,.5)
        if i!=1: [s.add(note('tamb',m+12,.4*s.b),t0+q*.5,.13,(-.5,.5)[q%2]) for q in range(7) for m in ns[q%3:q%3+1]]
    s.drums(march,i*28,.5,8,.4)
    if ins: s.line(ins,A7,i*28,g,0)
meta['balvan']=s.save('balvan',echo=.26,fb=.3,wet=.24)
# --- 8. Podrum (map, war) : one bell and a held string, long gaps; nothing that could be called a tune about war
A8="A4:3 C5:1 | B4:4 | r:4 | E4:2 G4:2 | A4:4 | r:4 | F4:3 E4:1 | E4:4"
c8=['Am','E','Am','C','F','Dm','F','E']
s=Song(50,4*16)
for i in range(2):
    for k,c in enumerate(c8):
        ns=[midi(x) for x in CH[c].split()]; [s.add(note('str',m-(12 if m>57 else 0),4*s.b),i*32+k*4,.3,(-.3,0,.3)[j%3]) for j,m in enumerate(ns[:2 if i==0 else 3])]
    s.line('bell',A8,i*32,.36,.1)
meta['podrum']=s.save('podrum',echo=.55,fb=.5,wet=.42)
json.dump(meta,open(os.path.join(OUT,'loops.json'),'w'))
