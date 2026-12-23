import numpy as np, subprocess, wave, re
from scipy.signal import butter, sosfilt
SR=44100; rng=np.random.default_rng(7)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)',s); k=N[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
    return 440*2**((k-69)/12)
def filt(x,lo=None,hi=None,o=2):
    if lo and hi: s=butter(o,[lo,hi],'bandpass',fs=SR,output='sos')
    elif lo: s=butter(o,lo,'highpass',fs=SR,output='sos')
    else: s=butter(o,hi,'lowpass',fs=SR,output='sos')
    return sosfilt(s,x)
def noise(n): return rng.standard_normal(n)
def T(n): return np.arange(n)/SR
def env(n,a,r,d=0,s=1.):
    e=np.ones(n)*s; a=max(1,min(int(a*SR),n//2)); e[:a]=np.linspace(0,1,a)
    if d: 
        m=n-a; e[a:]=s+(1-s)*np.exp(-T(m)/d)
    r=max(1,min(int(r*SR),n-a)); e[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2; return e
def table(amps):
    x=np.arange(4097)/4096*2*np.pi; t=sum(a*np.sin((k+1)*x+.37*k*k) for k,a in enumerate(amps)); return t/np.abs(t).max()
def osc(f,n,tab,ph=0.):
    p=(np.cumsum(np.broadcast_to(f,n))/SR+ph)%1*4096; i=p.astype(int); return tab[i]*(1-(p-i))+tab[i+1]*(p-i)
def amps(f,fn,kmax=40): return [fn(k) for k in range(1,max(2,min(kmax,int(15000/f)))+1)]
def vib(f,n,rate=5.2,depth=.004,delay=.25):
    t=T(n); return f*(1+depth*np.clip((t-delay)/.3,0,1)*np.sin(2*np.pi*rate*t+rng.random()*6))
def strings(f,d,b=1.3,att=.11):
    n=int((d+.3)*SR); tb=table(amps(f,lambda k:k**-b*(1.25 if k in(2,3,5) else 1)))
    x=sum(osc(vib(f*c,n,4.8+rng.random()),n,tb,rng.random()) for c in(.9965,1,1.0035))/3
    return filt(x+.012*filt(noise(n),1500,5000),hi=min(5200,f*14))*env(n,min(att,d/3),.3)
def cello(f,d): return strings(f,d,1.15,.09)
def brass(f,d,br=1.):
    n=int((d+.12)*SR); t=T(n); A=table(amps(f,lambda k:k**-2.1)); B=table(amps(f,lambda k:k**-.95,18))
    e=env(n,.045,.12,.35,.8); m=np.clip(e**2*br*.75,0,1); ff=vib(f,n,5,.003,.4)*(1-.012*np.exp(-t/.03))
    return (osc(ff,n,A)*(1-m)+osc(ff*1.0015,n,B,.0)*m)*e
def flute(f,d):
    n=int((d+.09)*SR); t=T(n); ff=vib(f,n,5.4,.007,.18)*(1-.035*np.exp(-t/.035))
    x=osc(ff,n,table([1,.32,.16,.05,.02])); br=filt(noise(n),f*.9,min(f*4,9000))
    return (x*(1+.12*np.sin(2*np.pi*5.4*t))+br*(.13+.5*np.exp(-t/.03)))*env(n,.035,.09)
def harmonium(f,d):
    n=int((d+.35)*SR); t=T(n); tb=table(amps(f,lambda k:k**-1.1*(1.3 if k%2 else .7),16))
    return (osc(f,n,tb)+osc(f*1.004,n,tb,.3)+.5*osc(f*2.003,n,tb,.6))/2.5*(1+.07*np.sin(2*np.pi*.7*t))*env(n,.18,.35)
def clarinet(f,d):
    n=int((d+.05)*SR); return osc(vib(f,n,5,.003,.3),n,table(amps(f,lambda k:(1 if k%2 else .12)*k**-1.25,14)))*env(n,.018,.05,.2,.75)
def bassoon(f,d):
    n=int((d+.05)*SR); tb=table(amps(f,lambda k:k**-.7*(.25+np.exp(-((k*f-480)/190)**2)+.5*np.exp(-((k*f-1150)/200)**2)),24))
    return osc(f,n,tb)*env(n,.015,.05,.15,.65)
VOW={'ah':((700,110),(1100,140),(2600,260)),'oh':((430,90),(800,110),(2500,250)),'oo':((320,80),(700,100),(2300,200))}
def choir(f,d,v='oh',nv=5):
    n=int((d+.4)*SR); F=VOW[v]; tb=table(amps(f,lambda k:k**-.6*(.05+sum(g*np.exp(-((k*f-c)/w)**2) for(c,w),g in zip(F,(1,.7,.22)))),40))
    x=sum(osc(vib(f*(1+rng.normal()*.0045),n,4.5+1.4*rng.random(),.006,.1),n,tb,rng.random()) for _ in range(nv))/nv**.7
    return (x+.02*filt(noise(n),600,3000))*env(n,min(.16,d/3),.4)
def pluck(f,d=1.6,b=1.,mute=1.):
    n=int(min(max(d,.5)+.9,3)*SR); t=T(n); x=0
    for k in range(1,int(min(18,14000/f))+1):
        a=abs(np.sin(np.pi*k*.21))/k**(1.35/b); x=x+a*np.sin(2*np.pi*f*k*(1+.00012*k*k)*t+k)*np.exp(-t*(1.3+.55*k)*(f/220)**.45*mute)
    x+=.25*filt(noise(n),900,4500)*np.exp(-t/.006); return x*env(n,.002,.15)*.8
def pizz(f,d=.4): return pluck(f,.4,.85,4.)
def bell(f,d=5):
    n=int(d*SR); t=T(n); return sum(a*np.sin(2*np.pi*f*r*t+i)*np.exp(-t/(d*c)) for i,(r,a,c) in enumerate(((.5,.55,.33),(1,.6,.24),(1.19,.5,.17),(1.5,.28,.13),(2,.65,.12),(2.52,.25,.07),(3.01,.2,.05),(4.1,.14,.035),(5.4,.09,.02))))*env(n,.002,.3)*.5
def grit(f,d):
    n=int((d+.3)*SR); t=T(n); tb=table(amps(f,lambda k:k**-.75,40)); w=1+.25*np.sin(2*np.pi*.31*t+rng.random()*6)
    x=osc(vib(f,n,.4,.004,0),n,tb)+osc(f*1.007,n,tb,.4)+.6*osc(f*1.5,n,tb,.2)
    return filt(np.tanh(1.4*x*w)+.05*filt(noise(n),300,2500),55,1900)*env(n,.35,.3)*.6
def carnyx(f,d):
    n=int((d+.2)*SR); t=T(n); ff=f*(1-.11*np.exp(-t/.13)-.09*np.clip((t-d+.25)/.3,0,1))*(1+.012*np.sin(2*np.pi*6.5*t))
    return np.tanh(2.2*osc(ff,n,table(amps(f,lambda k:k**-.8,24))))*env(n,.07,.2)*(1+.3*np.sin(2*np.pi*27*t))*.6
# drums
def drum(f0,d,click=.3,bend=.6,nz=.2):
    n=int(d*4*SR); t=T(n); ph=2*np.pi*np.cumsum(f0*(1+bend*np.exp(-t/.035)))/SR
    return (np.sin(ph)*np.exp(-t/d)+.35*np.sin(1.59*ph)*np.exp(-t/d*2.2)+nz*filt(noise(n),120,900)*np.exp(-t/d*2.5)+click*filt(noise(n),1200,5000)*np.exp(-t/.007))*env(n,.001,.05)
taiko=lambda:drum(58,.36,.35,.7,.35)
tom=lambda:drum(92,.24,.3,.5,.25)
flow=lambda:drum(84,.2,.18,.35,.3)
fhigh=lambda:drum(235,.06,.7,.15,.5)
kick=lambda:drum(50,.17,.5,1.4,.1)
def snare(roll=0):
    n=int(.22*SR); t=T(n); return (filt(noise(n),1100,8500)*np.exp(-t/.05)*.75+np.sin(2*np.pi*190*t)*np.exp(-t/.04)*.6)*env(n,.001,.03)
def bone():
    n=int(.09*SR); t=T(n); f=rng.uniform(820,1250); return (np.sin(2*np.pi*f*t)+.6*np.sin(2*np.pi*f*2.71*t))*np.exp(-t/.014)+.4*filt(noise(n),2000,7000)*np.exp(-t/.004)
def shaker():
    n=int(.09*SR); return filt(noise(n),5000,11000)*env(n,.03,.05)*.6
def anvil():
    n=int(1.1*SR); t=T(n); return sum(np.sin(2*np.pi*f*t+f)*np.exp(-t/c) for f,c in((523,.3),(1187,.22),(1893,.16),(2741,.1),(4120,.05)))*.3+.4*filt(noise(n),2000,9000)*np.exp(-t/.01)
def tick(hi=1):
    n=int(.05*SR); t=T(n); f=2100 if hi else 1500; return np.sin(2*np.pi*f*t)*np.exp(-t/.006)+.5*filt(noise(n),2500,8000)*np.exp(-t/.003)
def typew():
    n=int(.08*SR); t=T(n); return filt(noise(n),1400,6500)*(np.exp(-t/.005)+.35*np.exp(-np.abs(t-.028)/.004))+.5*np.sin(2*np.pi*rng.uniform(380,460)*t)*np.exp(-t/.012)
def cym(d=1.6,sw=0):
    n=int(d*SR); t=T(n); x=filt(noise(n),3500,12000); return x*((t/d)**2.2*env(n,.01,.06) if sw else np.exp(-t/(d*.25)))*.5
class Track:
    def __init__(s,name,beats,bpm,rev=2.2):
        s.name=name; s.b=60/bpm; s.n=int(round(beats*s.b*SR)); s.L={}; s.rev=rev
    def lay(s,l): return s.L.setdefault(l,[np.zeros((2,s.n)),np.zeros((2,s.n))])
    def add(s,x,beat,g=.3,pan=0,send=.25,l='base',hum=.006):
        st=int(round((beat*s.b+(rng.uniform(-hum,hum) if hum else 0))*SR)); ix=(st+np.arange(len(x)))%s.n
        th=(pan+1)*np.pi/4
        for buf,k in zip(s.lay(l),(1,send)):
            for c,gg in enumerate((np.cos(th),np.sin(th))): np.add.at(buf[c],ix,x*g*gg*k*1.41) if len(x)>s.n else buf[c].__setitem__(ix,buf[c][ix]+x*g*gg*k*1.41)
    def seq(s,ins,mel,start=0,g=.3,pan=0,send=.25,l='base',leg=.95,tr=1.,**k):
        b=start
        for tok in mel.replace('|',' ').split():
            nn,d=tok.split(':'); d=float(d)
            if nn!='R':
                for q in nn.split('+'): s.add(ins(hz(q)*tr,d*s.b*leg,**k),b,g*rng.uniform(.93,1.05),pan,send,l)
            b+=d
        return b
    def pat(s,ins,p,start,step,g=.3,pan=0,send=.2,l='base'):
        for i,c in enumerate(p.replace(' ','')):
            if c!='.': s.add(ins(),start+i*step,g*{'x':.7,'X':1,'o':.4,'-':.22}[c]*rng.uniform(.9,1.08),pan,send,l,.003)
    def done(s,rms=.13):
        rr=np.random.default_rng(3); m=int(s.rev*1.3*SR); t=T(m); ir=np.zeros((2,s.n))
        for c in(0,1):
            h=filt(rr.standard_normal(m),180,5200)*np.exp(-t*4.6/s.rev); h[:int(.018*SR)]=0; h/=np.sqrt((h**2).sum())
            np.add.at(ir[c],np.arange(m)%s.n,h)
        out={k:d+.85*np.fft.irfft(np.fft.rfft(w)*np.fft.rfft(ir),s.n) for k,(d,w) in s.L.items()}
        for k in out:
            F=np.fft.rfft(out[k]); fr=np.fft.rfftfreq(s.n,1/SR); F*=fr**2/(fr**2+42**2)*(1-.42/(1+(fr/140)**4))*(1+.75/(1+(1400/np.maximum(fr,1))**2)); out[k]=np.fft.irfft(F,s.n)
        g=rms/np.sqrt((sum(out.values())**2).mean())
        lim=lambda x:np.where(np.abs(x)<.6,x,np.sign(x)*(.6+.34*np.tanh((np.abs(x)-.6)/.34)))
        return {k:lim(v*g) for k,v in out.items()}
def save(path,x,br='128k'):
    x=np.atleast_2d(x); d=(np.clip(x,-1,1)*32767).astype('<i2').T.tobytes()
    if path.endswith('.wav'):
        with wave.open(path,'wb') as w: w.setnchannels(len(x)); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d)
    else: subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac',str(len(x)),'-i','-','-b:a',br,path],input=d,check=True)
