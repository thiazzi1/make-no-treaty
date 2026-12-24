# The ship sounds for Letters of Marque. Needs numpy and ffmpeg.
import numpy as np, subprocess, os
SR=44100; rng=np.random.default_rng(4); out=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'sfx','')
T=lambda s: np.arange(int(SR*s))/SR
def lp(x,f):
    # one pole twice, f may be an array
    a=1-np.exp(-2*np.pi*np.broadcast_to(np.asarray(f,float),x.shape)/SR); y=np.empty_like(x); z=0.; w=0.
    for i in range(len(x)): z+=a[i]*(x[i]-z); w+=a[i]*(z-w); y[i]=w
    return y
hp=lambda x,f: x-lp(x,f); bp=lambda x,a,b: hp(lp(x,b),a); N=lambda s: rng.standard_normal(int(SR*s))
env=lambda t,a,d: np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/d)
def sweep(f): return np.sin(2*np.pi*np.cumsum(f)/SR)
def add(a,b,at=0):
    i=int(at*SR); n=max(len(a),i+len(b)); o=np.zeros(n); o[:len(a)]+=a; o[i:i+len(b)]+=b; return o
def verb(x,s=.5,m=.25):
    ir=rng.standard_normal(int(SR*s))*np.exp(-T(s)[:int(SR*s)]/(s/4)); ir=lp(ir,3500); n=len(x)+len(ir); w=np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(ir,n),n); w/=np.abs(w).max()+1e-9; o=np.zeros(n); o[:len(x)]=x; return o+m*np.abs(x).max()*w
S={}
t=T(1.3); f=95+38*np.sin(t*5)+30*t; g=np.sign(sweep(f))*(.6+.4*np.sin(2*np.pi*23*t)); S['creak']=verb(bp(g,180,900)*np.sin(np.pi*t/1.3)**.7,.6)
t=T(1.1); S['splash']=add(bp(N(1.1),350,2600)*env(t,.02,.22),lp(N(1.1),700)*env(t,.05,.3)*1.4,.05)
t=T(1.5); x=lp(N(1.5),1800)*env(t,.004,.12)*2+lp(N(1.5),220)*env(t,.01,.4)*3; 
for f0 in (311,487,733,1130): x+=.25*np.sin(2*np.pi*f0*t+rng.random()*6)*np.exp(-t/.35)
S['crash']=verb(x,.8)
t=T(2.4); S['bell']=sum(a*np.sin(2*np.pi*620*r*t)*np.exp(-t/d) for r,a,d in ((1,1,.9),(2.01,.6,.6),(2.76,.45,.4),(5.4,.2,.15),(.5,.35,1.2)))
t=T(.5); S['hit']=lp(N(.5),2600)*env(t,.002,.05)+.8*np.sin(2*np.pi*(150*np.exp(-t/.09)+48)*t)*env(t,.002,.14)+.2*np.sin(2*np.pi*905*t)*np.exp(-t/.09)
t=T(1.2); f=420*np.exp(-t/.4)+28; S['power-down']=lp(np.sign(sweep(f)),1400)*env(t,.01,.6)
t=T(1.0); f=60+420*(1-np.exp(-t/.28)); S['power-up']=lp(np.sign(sweep(f)),1700)*np.minimum(1,t/.05)*np.exp(-np.maximum(0,t-.6)/.12)
x=np.zeros(1)
for k in range(5):
    q=T(.13); x=add(x,np.sin(2*np.pi*(900+500*k%700+900*q)*q)*np.exp(-q/.035),k*.17+rng.random()*.05)
S['drip']=verb(x,.6,.4)
x=np.zeros(1)
for k in range(3):
    q=T(.34); x=add(x,lp(np.sign(sweep(430+260*q/.34)),2200)*np.minimum(1,q/.02)*np.minimum(1,(.34-q)/.03),k*.38)
S['alarm']=x
t=T(1.9); S['ship-horn']=verb(lp(sum(np.sign(np.sin(2*np.pi*f0*t+.2*np.sin(2*np.pi*5*t))) for f0 in (98,123.5,147)),620)*np.minimum(1,t/.12)*np.minimum(1,(1.9-t)/.25),1.1,.35)
t=T(.6); S['clunk']=lp(N(.6),900)*env(t,.002,.04)*1.6+np.sin(2*np.pi*88*t)*env(t,.002,.12)+.3*np.sin(2*np.pi*410*t)*np.exp(-t/.07)
t=T(.9); f=190+90*np.minimum(1,t/.3); S['crane']=add(lp(np.sign(sweep(f)),900)*np.minimum(1,t/.05)*np.minimum(1,np.maximum(0,(.75-t))/.08)*.6,S['clunk']*.9,.7)
x=np.zeros(1); at=0
for c in '... --- ...':
    if c==' ': at+=.12; continue
    d=.06 if c=='.' else .17; q=T(d); x=add(x,np.sin(2*np.pi*760*q)*np.minimum(1,q/.004)*np.minimum(1,(d-q)/.004),at); at+=d+.055
S['sos']=bp(x+.03*N(len(x)/SR+.001)[:len(x)],400,1500)
x=np.zeros(1); at=0
for k in range(9):
    d=.03 if rng.random()<.6 else .075; q=T(d); x=add(x,np.sin(2*np.pi*1040*q)*np.minimum(1,q/.003)*np.minimum(1,(d-q)/.003),at); at+=d+.035
S['tele']=x
t=T(3.2); S['thunder']=lp(N(3.2),180+900*np.exp(-t/.25))*(env(t,.02,.35)*1.3+env(np.maximum(0,t-.4),.2,.7)*(t>.4)*.9)
t=T(.22); S['radio-click']=add(bp(N(.22),900,3200)*env(t,.002,.03),bp(N(.12),900,3600)*.35,.04)
t=T(1.1); S['ping']=verb(np.sin(2*np.pi*1180*t)*env(t,.004,.16)+.2*np.sin(2*np.pi*2360*t)*env(t,.004,.07),.9,.4)
t=T(.4); S['jam']=lp(np.sign(sweep(520+380*np.sign(np.sin(2*np.pi*38*t)))),2400)*np.minimum(1,(.4-t)/.05)
for k,x in S.items():
    x=x-x.mean(); n=int(SR*.01); x[-n:]*=np.linspace(1,0,n); x=np.tanh(x/np.abs(x).max()*1.3); x=x/np.abs(x).max()*.8
    raw=(x*32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-codec:a','libmp3lame','-b:a','80k',out+k+'.mp3'],input=raw,check=True); print(k,round(len(x)/SR,2),round(float(np.sqrt((x**2).mean())),3),os.path.getsize(out+k+'.mp3'))
