"""Place sounds and interface effects, all synthesised. python ambience.py outdir
Loops use the same wrap-around as the music: [last .25s][loop][first .25s]."""
import numpy as np, subprocess, json, sys, os
SR=44100; OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); rng=np.random.default_rng(1945); L=16*SR; T=np.arange(L)/SR; meta={}
def band(x,lo,hi):                                 # circular, so loops stay seamless
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); f[0]=1e-6; return np.fft.irfft(X/(1+(lo/f)**4)**.5/(1+(f/hi)**4)**.5,len(x))
def N(): return rng.normal(0,1,L)
def slow(per,lo=0,hi=1):                           # smooth random curve that meets itself
    n=max(2,int(16/per)); a=np.zeros(L); 
    for k in range(1,n+1): a+=rng.normal()*np.sin(2*np.pi*k*T/16+rng.uniform(0,6.28))/k**.3
    a=(a-a.min())/(a.max()-a.min()); return lo+(hi-lo)*a
def put(b,y,at,g=1,pan=0):
    i=(int(at*SR)+np.arange(len(y)))%L; np.add.at(b[0],i,y*g*np.cos((pan+1)*np.pi/4)*1.3); np.add.at(b[1],i,y*g*np.sin((pan+1)*np.pi/4)*1.3)
def two(f): return np.stack([f(),f()])
def write(x,name,rate='96k'):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac',str(len(x)),'-i','-','-b:a',rate,f'{OUT}/{name}.mp3'],input=(np.clip(x.T,-1,1)*32767).astype('<i2').tobytes(),check=True)
def loop(name,b,level):
    b=b/np.sqrt((b**2).mean())*level; b=np.tanh(b); p=SR//4; write(np.concatenate([b[:,-p:],b,b[:,:p]],1),name); meta[name]=16; print(name,'peak',round(float(abs(b).max()),2))
t=lambda d:np.arange(int(d*SR))/SR
def bird(kind):
    if kind=='tit': d=t(.42); f=np.where((d%.14)<.07,4100,3100); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.abs(np.sin(np.pi*d/.07))*.5
    if kind=='trill': d=t(.7); f=3300+500*np.sin(2*np.pi*17*d)+400*d; return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*d/.7)**.6*(.6+.4*np.sin(2*np.pi*17*d))*.4
    d=t(.9); f=np.where(d<.38,680,560); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.where(d<.3,np.sin(np.pi*np.clip(d/.3,0,1)),np.where(d>.42,np.sin(np.pi*np.clip((d-.42)/.42,0,1)),0))*.5   # cuckoo
def voice(seed,d=2.2):                             # a murmur: formants over an uneven pulse train, no words
    r=np.random.default_rng(seed); q=t(d); f0=r.choice([105,125,190,215])*(1+.08*np.sin(2*np.pi*r.uniform(.6,1.3)*q+r.uniform(0,6))); ph=np.cumsum(f0)/SR; src=sum(np.sin(2*np.pi*k*ph)/k for k in range(1,16)); syl=np.clip(np.sin(2*np.pi*r.uniform(3.2,4.6)*q+r.uniform(0,6))+.35,0,1)
    F=np.fft.rfft(src*syl); fr=np.fft.rfftfreq(len(q),1/SR); res=sum(a/(1+((fr-c)/b)**2) for c,b,a in((r.uniform(350,700),90,1),(r.uniform(1000,1700),130,.5),(2500,200,.18))); return np.fft.irfft(F*res,len(q))*np.sin(np.pi*q/d)
def crowd(n,sd): 
    b=np.zeros((2,L)); r=np.random.default_rng(sd)
    for k in range(n): put(b,voice(sd*1000+k,r.uniform(1.4,3)),r.uniform(0,16),r.uniform(.4,1),r.uniform(-.9,.9))
    return b/np.sqrt((b**2).mean())
def sea():
    b=two(lambda:band(N(),60,500)*slow(4,.4,1)*.5)
    for k in range(4):
        e=np.exp(-(((T-k*4-1.6+8)%16-8)/1.05)**2); b+=two(lambda:band(N(),250,3600))*e*rng.uniform(.6,1); e2=np.exp(-(((T-k*4-2.9+8)%16-8)/.8)**2); b+=two(lambda:band(N(),2500,9000))*e2*.35
    for a,p in((3.1,-.5),(3.7,-.4),(11.4,.6)): d=t(.5); put(b,np.sin(2*np.pi*np.cumsum(1500-900*d+120*np.sin(2*np.pi*22*d))/SR)*np.sin(np.pi*d/.5),a,.12,p)
    return b
def field():
    b=two(lambda:band(N(),120,900)*slow(5,.25,1)*.35+band(N(),2500,7000)*.02); r=np.random.default_rng(3)
    for k in range(17): put(b,bird(r.choice(['tit','trill','trill','tit'])),r.uniform(0,16),r.uniform(.05,.22),r.uniform(-.9,.9))
    for a in(5.0,6.2,7.4): put(b,bird('cuckoo'),a,.09,.55)
    return b
def crickets():
    b=two(lambda:band(N(),80,500)*.25)
    for f,p,g in((4300,-.6,.10),(4750,.5,.08),(3900,.1,.05)): c=np.sin(2*np.pi*f*T)*np.clip(np.sin(2*np.pi*31*T),0,1)*(np.sin(2*np.pi*(18/16)*T+p*3)>-.2); put(b,c,0,g,p)
    return b
def city():
    b=two(lambda:band(N(),50,420)*slow(3,.5,1)*.8)+crowd(26,5)*.10
    for a,p in((2,-.8),(9.5,.8)): e=np.exp(-((((T-a+8)%16)-8)/1.3)**2); put(b,(band(N(),90,1400)+.5*np.sin(2*np.pi*88*T))*e,0,.7,p)
    for a in(6.1,6.42): d=t(1.4); put(b,sum(np.sin(2*np.pi*f*d)*g for f,g in((1870,1),(3110,.5),(4800,.25)))*np.exp(-d*5),a,.10,-.35)      # tram bell
    return b
def wind(): return two(lambda:band(N(),90,420)*slow(3,.2,1)+band(N(),480,760)*slow(2,0,.7)**2*.55)
def rain():
    b=two(lambda:band(N(),900,9000)*.28+band(N(),120,600)*.12)
    for _ in range(420): d=t(.03); put(b,np.sin(2*np.pi*rng.uniform(900,3200)*d)*np.exp(-d*190),rng.uniform(0,16),rng.uniform(.05,.35),rng.uniform(-1,1))
    return b
def hall(): return crowd(34,11)*.8+two(lambda:band(N(),70,300)*.12)
def square_(): return crowd(110,21)*.9+two(lambda:band(N(),250,1500)*slow(2,.3,1)*.35)
def train():
    b=two(lambda:band(N(),45,260)*.9+band(N(),900,3000)*.06)
    for k in range(20):
        for o in(0,.13): d=t(.12); put(b,(np.sin(2*np.pi*92*d)+band2(d))*np.exp(-d*38),k*.8+o,.95,0)
    return b
def band2(d): x=rng.normal(0,1,len(d)); return np.convolve(x,np.ones(18)/18,'same')*2.2
def works():
    b=two(lambda:band(N(),40,240)*.7+band(N(),1500,3500)*.05)+np.stack([np.sin(2*np.pi*50*T)*.3]*2)
    for k in range(8):
        d=t(.5); put(b,np.sin(2*np.pi*62*d)*np.exp(-d*12)*2.2+band2(d)*np.exp(-d*30),k*2,.8,-.3); put(b,sum(np.sin(2*np.pi*f*d) for f in(740,1190,1930))*np.exp(-d*14),k*2+1.02,.09,.5)
    return b
def quiet(): 
    b=two(lambda:band(N(),60,260)*.35)
    for k in range(16): d=t(.02); put(b,np.sin(2*np.pi*(2100 if k%2 else 1800)*d)*np.exp(-d*320),k,.5,.35)          # a wall clock
    return b
if __name__=='__main__':
    for n,f,l in(('sea',sea,.10),('field',field,.07),('crickets',crickets,.05),('city',city,.08),('wind',wind,.08),('rain',rain,.07),('hall',hall,.06),('square',square_,.09),('train',train,.10),('works',works,.09),('quiet',quiet,.04)): loop(n,f(),l)
    def fx(name,y,peak=.7): y=np.asarray(y,float); y=y/abs(y).max()*peak; y[-400:]*=np.linspace(1,0,400); write(np.stack([np.concatenate([np.zeros(200),y,np.zeros(1500)])]),'fx_'+name,'80k')
    X=lambda d:rng.normal(0,1,int(d*SR)); lo=lambda x,k:np.convolve(x,np.ones(k)/k,'same')
    d=t(.05); fx('click',np.sin(2*np.pi*1250*d)*np.exp(-d*150)+lo(X(.05),6)*np.exp(-d*380),.28)
    d=t(.42); th=lambda a:np.where(d>=a,1,0)*np.clip(d-a,0,9); fx('stamp',np.where(d<.14,0,1)*(np.sin(2*np.pi*(64*th(.14)+1.6*(1-np.exp(-th(.14)*40))))*np.exp(-th(.14)*20)*1.4+lo(X(.42),14)*np.exp(-th(.14)*55)*1.6)+lo(X(.42),30)*np.exp(-((d-.05)/.03)**2)*.5,.8)
    d=t(.38); fx('paper',(X(.38)-lo(X(.38),5))*np.sin(np.pi*d/.38)**2*(.4+.6*np.abs(np.sin(2*np.pi*13*d+np.sin(40*d)))),.22)
    d=t(1.5); s=lambda f,a,k=4:np.where(d>=a,np.sin(2*np.pi*f*np.clip(d-a,0,9)+1.4*np.exp(-np.clip(d-a,0,9)*7)*np.sin(2*np.pi*3.5*f*np.clip(d-a,0,9)))*np.exp(-np.clip(d-a,0,9)*k),0)
    fx('good',s(587,0)+s(880,.10)+.6*s(1175,.20),.42); fx('turn',s(392,0,5)+s(523,.11,5)+s(659,.22,4),.40)
    d=t(.9); g=lambda f,a:np.where(d>=a,sum(np.sin(2*np.pi*f*k*np.clip(d-a,0,9))/k for k in(1,2,3,5))*np.exp(-np.clip(d-a,0,9)*5),0); fx('bad',lo(g(196,0)+g(155.6,.16)+g(146.8,.16)*.5,8),.42)
    d=t(1.8); r=sum(np.sin(2*np.pi*f*d)*a for f,a in((1340,1),(1710,.8),(2690,.4)))*np.clip(np.sin(2*np.pi*22*d)+.4,0,1)*np.where((d<.75)|((d>1.0)&(d<1.7)),1,0); fx('phone',lo(r,3),.30)                  # a grey Iskra on a desk
    d=t(1.1); y=np.zeros(len(d))
    for a in np.cumsum(rng.uniform(.07,.14,9)): i=int(a*SR); q=t(.05); y[i:i+len(q)]+=(lo(rng.normal(0,1,len(q)),4)*np.exp(-q*170)+.4*np.sin(2*np.pi*2300*q)*np.exp(-q*240))
    fx('type',y,.32)
    d=t(1.6); y=X(1.6)*np.exp(-d*1.2)*.25*(.5+.5*np.sin(2*np.pi*3*d))+np.sin(2*np.pi*np.cumsum(500+1800*np.abs(np.sin(2*np.pi*.9*d)))/SR)*.35*np.exp(-d*1.6); fx('radio',lo(y,3),.26)
    json.dump(meta,open(OUT+'/loops.json','w'))
