from synth import *
import json
meta=[]; reel=[]
def E(t,c): return np.exp(-t/c)
def mk(d): n=int(d*SR); return n,T(n)
def mix(d,*parts):
    o=np.zeros(int(d*SR))
    for x,at,g in parts:
        i=int(at*SR); x=x[:len(o)-i]; o[i:i+len(x)]+=x*g
    return o
def room(x,d=.5,g=.25,hi=4000):
    m=int(d*SR); h=filt(noise(m),200,hi)*E(T(m),d/5); h[:300]=0; h/=np.sqrt((h**2).sum()); y=np.pad(x,(0,m)); L=len(y)+m
    return y+g*np.fft.irfft(np.fft.rfft(y,L)*np.fft.rfft(h,L),L)[:len(y)]
def ship(name,x,group,use,peak=.85):
    x=np.tanh(x/np.abs(x).max()*1.15)
    if group!='Interface': x=filt(x,lo=30)
    on=np.nonzero(np.abs(x)>.01*np.abs(x).max())[0]; x=x[max(0,on[0]-40):on[-1]+200]; k=min(500,len(x)//4); x[-k:]*=np.linspace(1,0,k)
    x=x/np.abs(x).max()*peak; save(f'out/sfx/{name}.wav',x); meta.append(dict(id=name,file=name+'.wav',group=group,use=use,seconds=round(len(x)/SR,2))); reel.append((name,x))
def sweep(a,b,n,c=None): return a*(b/a)**np.linspace(0,1,n)
def tone(f,n): return np.sin(2*np.pi*np.cumsum(np.broadcast_to(f,n))/SR)
# guns
def shot(body=95,crack=.028,tail=.13,br=7500):
    n,t=mk(.6); return room(filt(noise(n),500,br)*E(t,crack)*1.2+filt(noise(n),90,900)*E(t,tail)*.9+tone(body*(1+1.6*E(t,.018)),n)*E(t,.06)*1.1,.7,.35)
g='Firearms'
for i,(b,c) in enumerate(((95,.028),(104,.024),(88,.031))): ship(f'rifle-{i+1}',shot(b,c),g,'Town Militiaman, Expeditionary Soldier')
ship('machine-gun-burst',mix(1.5,*[(shot(78+3*(i%2),.022,.07,6000),i*.092,.8+.2*(i%3==0)) for i in range(7)]),g,'Heavy Gunner')
ship('reload',mix(.6,(typew(),0,.8),(anvil()[:3000],.02,.12),(typew(),.24,1),(drum(170,.02,.6),.25,.5),(typew(),.4,.7)),g,'Between bursts')
n,t=mk(.35); ship('bullet-cover',filt(noise(n),700,5000)*E(t,.018)+.5*filt(noise(n),2000,7000)*E(np.abs(t-.06),.03)*(rng.random(n)>.9)*3,g,'Shot hits a wall or wreck',.6)
n,t=mk(.4); ship('ricochet',tone(sweep(3400,1300,n),n)*E(t,.1)*(1+.4*np.sin(2*np.pi*38*t))+.5*filt(noise(n),2000,9000)*E(t,.008),g,'Occasional miss',.5)
def boom(d=1.6,f=52):
    n,t=mk(d); return room(tone(f*(1+1.5*E(t,.05)),n)*E(t,.3)*1.3+filt(noise(n),60,700)*E(t,.33)*2+filt(noise(n),700,6000)*E(t,.06)+.35*filt(noise(n),1500,6000)*(rng.random(n)>.985)*5*E(t,.4),.9,.3,2500)
ship('explosion',boom(),g,'Grenades and mortar shells')
n,t=mk(.45); ship('mortar-launch',tone(135*(1+.7*E(t,.03)),n)*E(t,.09)+.6*filt(noise(n),200,1400)*E(t,.05),g,'Mortar teams')
n,t=mk(.9); ship('shell-falling',tone(sweep(1900,620,n),n)*(t/.9)**.7*env(n,.1,.03)+.15*filt(noise(n),900,2500)*t,g,'Warning before an impact',.5)
# archaic
g='Blades and bows'
def whoosh(d,a,b,q=.35):
    n,t=mk(d); x=noise(n); k=24; o=np.zeros(n); e=np.sin(np.pi*np.linspace(0,1,n))**1.6
    for i in range(k):
        c=i/(k-1); f=a*(b/a)**c; w=np.exp(-((np.linspace(0,1,n)-c)/.09)**2); o+=filt(x,f*(1-q),f*(1+q))*w
    return o*e
def thud(f=80,c=.06): 
    n,t=mk(.3); return tone(f*(1+.8*E(t,.02)),n)*E(t,c)+.6*filt(noise(n),150,1200)*E(t,.025)
n,t=mk(.3); ship('bow-shot',mix(.5,(tone(150*(1+.3*E(t,.02)),n)*E(t,.05)+.4*pluck(196,.3)[:n]*E(t,.06),0,1),(whoosh(.28,2600,1200),.03,.7)),g,'Marsh Archer, Levy Archer',.65)
ship('arrow-hit',mix(.35,(thud(140,.03),0,1),(tone(330+25*np.sin(2*np.pi*28*t),n)*E(t,.06),.01,.35)),g,'Arrow lands',.65)
ship('javelin-throw',whoosh(.42,500,1700),g,'Javelin Warrior',.6)
ship('spear-clash',mix(1,(anvil(),0,.9),(thud(120,.03),0,.8),(anvil()[::1]*.6,.055,.5)),g,'Melee against spears',.7)
ship('shield-block',mix(.4,(drum(155,.05,.8,.3,.7),0,1),(bone(),.004,.5)),g,'Professional Warrior blocks')
ship('melee-hit',mix(.5,(whoosh(.14,700,1800),0,.7),(thud(75,.07),.1,1.1),(bone(),.105,.25)),g,'Any melee strike')
ship('barbed-snag',mix(.6,(thud(110,.04),0,1),(filt(noise(int(.35*SR)),900,3200)*(np.sin(2*np.pi*sweep(55,18,int(.35*SR))*T(int(.35*SR)))>.3)*env(int(.35*SR),.01,.2),.05,.6)),g,'Veteran Hunter slows a target',.7)
# voices
def throat(d,f,forms,gr=.5,rough=33,drive=2.5,br=.3):
    n,t=mk(d); f=np.interp(np.linspace(0,1,len(f) and n),np.linspace(0,1,len(f)),f)*(1+.03*filt(noise(n),hi=22)/.02*.35)
    f=np.clip(f,18,2000); s=osc(f,n,table([k**-.6 for k in range(1,26)])); s=s*(1-gr/2+gr/2*np.sign(np.sin(2*np.pi*np.cumsum(f)/2/SR)))*(1+gr*np.sin(2*np.pi*rough*t+3*np.sin(2*np.pi*4*t))); s=s+br*noise(n)
    return np.tanh(drive*sum(a*filt(s,c*.8,c*1.22) for c,a in forms))
g='People'
def grunt(f0,f1,d=.24): 
    x=throat(d,[f0,f0*1.12,f1],((560,1),(1150,.7),(2500,.25)),.25,40,1.8,.18); return x*env(len(x),.012,d*.6)
ship('hurt-1',grunt(165,95),g,'Soldier hit',.6); ship('hurt-2',grunt(140,78,.3),g,'Soldier hit',.6); ship('hurt-3',grunt(265,170,.22),g,'Soldier hit',.6)
def shout(f,d=.7):
    x=throat(d,[f*.8,f,f*1.05,f*.85],((640,1),(1080,.8),(2600,.3)),.2,37,1.6,.15); return x*env(len(x),.06,.25)
ship('war-cry',room(mix(.95,*[(shout(f),o,1) for f,o in((180,0),(205,.03),(150,.06),(240,.08),(168,.12))]),.5,.3),g,'Tluwa and Carnazial charge',.75)
ship('body-fall',mix(.6,(thud(62,.09),0,1),(thud(90,.04),.13,.5),(filt(noise(8000),800,3000)*env(8000,.02,.12),.02,.25)),g,'Unit defeated',.65)
ship('boots-deploy',mix(.8,*[(thud(95+8*(i%2),.028),i*.15,.8+.1*i) for i in range(4)],*[(typew(),i*.15+.03,.12) for i in range(4)]),g,'Unit sent down a lane',.55)
# supernatural
g='Supernatural'
x=throat(1.1,[420,980,1150,900,380],((900,.8),(1700,1),(3100,.7)),.7,61,3,.4); ship('demoniac-shriek',room(x*env(len(x),.04,.5),1.1,.5,6000),g,'Demoniac arrives or attacks',.75)
x=throat(2,[62,88,96,74,46],((230,1.2),(520,1),(1200,.45)),.8,24,3.5,.4); y=throat(2,[41,58,63,50,31],((160,1.2),(420,.8)),.8,17,3,.2); ship('fleshwalker-roar',room((x+.8*y)*env(len(x),.12,.8),1.2,.4,2500),g,'Greater Fleshwalker arrives')
ship('fleshwalker-step',room(mix(.8,(drum(44,.16,.2,.8,.5),0,1),(filt(noise(12000),200,1500)*env(12000,.03,.2),.05,.3)),.5,.25,1500),g,'Heavy footfall')
x=throat(.9,[70,52,60,34],((200,1),(480,.7)),.9,14,3,.7); ship('fleshwalker-death',room(mix(2.4,(throat(1.5,[90,120,70,28],((240,1.1),(560,1),(1300,.4)),.8,20,3,.5)*env(int(1.5*SR),.05,.7),0,1),(drum(38,.4,.2,1,.8),1.15,1.3)),.9,.35,2200),g,'Greater Fleshwalker falls')
n,t=mk(2.2); w=sum(filt(noise(n),c*.93,c*1.07)*(.5+.5*np.sin(2*np.pi*r*t+c)) for c,r in((620,3.1),(1050,4.3),(1900,5.7),(2800,6.9))); ship('dread-aura',room((w*2+tone(55+2*np.sin(2*np.pi*.8*t),n)*.5+tone(58.3,n)*.4)*env(n,.7,.9),.9,.5),g,'Nearby enemies lose accuracy',.5)
x=mix(3,(throat(2.6,[34,48,55,52,40,26],((130,1.4),(310,1),(700,.6)),.9,11,4,.4)*env(int(2.6*SR),.3,1),0,1.2),(drum(33,.6,.2,1.2,.9),.0,1),(choir(hz('C3'),2.2,'ah'),.1,.35),(choir(hz('Gb3'),2.2,'ah'),.2,.3)); ship('guliat-arrives',room(x,1.5,.45,2500),g,"Boss entrance",.92)
pr=mix(2.6,(choir(hz('G3'),1.8,'oh'),0,.8),(choir(hz('D4'),1.8,'ah'),.12,.6),(choir(hz('B3'),1.6,'ah'),.3,.5),(bell(hz('G5'),2.4),0,.28)); ship('chaplain-prayer',room(pr,1.2,.4),g,'Chaplain shields friends from dread',.6)
ship('chaplain-rebuke',room(mix(1.8,(bell(hz('D5'),1.8),0,.8),(choir(hz('D4'),.7,'ah'),0,.8),(choir(hz('A4'),.7,'ah'),0,.5),(whoosh(.5,500,4000),0,.8),(drum(70,.2),0,.6)),1,.4),g,'Chaplain weakens a demon',.7)
# battle signals
g='Battle signals'
def bug(mel,b=.16,br=1): 
    o=[];at=0
    for q in mel.split():
        nn,d=q.split(':'); o.append((brass(hz(nn),float(d)*b*.92,br),at,.8)); at+=float(d)*b
    return mix(at+.4,*o)
ship('battle-start',room(bug('D4:1 G4:3 A4:1 B4:4',.17),.9,.35),g,'Battle begins',.7)
ship('charge-ready',room(bug('G4:1 G4:1 D5:3',.11),.6,.3),g,'20 kills reached',.6)
ship('charge-horn',room(mix(2.2,(bug('G4:1 B4:1 D5:1 G5:6',.12,1.2),0,1),(bug('G3:1 B3:1 D4:1 G4:6',.12,1.2),0,.8),(shout(190,.9),.4,.5),(shout(230,.9),.45,.4),(drum(58,.36),.36,.9)),.9,.35),g,'Full charge down every lane',.85)
ship('breakthrough',room(mix(1.2,(bug('D5:1 G5:3',.12),0,.9),(snare(),0,.4),(drum(92,.2),.12,.6)),.6,.3),g,'Our unit crosses the line',.65)
ship('line-breached',room(mix(1.6,(bell(hz('F#3'),1.4),0,1),(bell(hz('F#3'),1.2),.28,.8),(drum(60,.3),0,.7)),.6,.3),g,'Enemy crosses our line',.75)
ship('clock-low',mix(.5,(tick(1),0,1),(tick(0),.25,1)),g,'Last ten seconds',.45)
ship('wall-hit',room(mix(1,(drum(58,.14,.8,.6,1),0,1),(filt(noise(20000),400,3000)*(rng.random(20000)>.97)*3*env(20000,.01,.3),.06,.6)),.5,.25,2500),g,'Siege wall takes damage')
# interface
g='Interface'
ship('tap',mix(.09,(typew(),0,1)),g,'Any button',.35)
ship('select-unit',mix(.2,(typew(),0,.6),(pluck(hz('D5'),.2),.01,.5)),g,'Choose a unit',.4)
ship('unit-ready',mix(.5,(pluck(hz('G5'),.3),0,.6),(pluck(hz('D6'),.3),.06,.5)),g,'Cooldown finished',.32)
ship('denied',mix(.35,(bassoon(hz('C#3'),.09),0,1),(bassoon(hz('C3'),.14),.12,1)),g,'Too soon or too poor',.45)
def coin(f): n,t=mk(.4); return sum(np.sin(2*np.pi*f*r*t)*E(t,c) for r,c in((1,.09),(1.52,.06),(2.31,.04)))
ship('gold',mix(.6,(coin(2450),0,.6),(coin(2900),.055,.6)),g,'Gold earned',.35)
ship('purchase',mix(1.1,(typew(),0,.9),(typew(),.09,.9),(bell(hz('E6'),1),.17,.8),(coin(2600),.22,.35),(coin(3000),.27,.3)),g,'Till rings in the shop',.5)
ship('upgrade',mix(1.3,(anvil(),0,.7),(anvil(),.2,.8),(pluck(hz('G4'),.8),.4,.5),(pluck(hz('B4'),.8),.47,.5),(pluck(hz('D5'),.8),.54,.6)),g,'Equipment improved',.55)
n,t=mk(.32); ship('page-turn',filt(noise(n),1500,8000)*(np.sin(np.pi*t/.32)**2*(.5+.5*(np.sin(2*np.pi*19*t)>0)))+.0,g,'Briefing pages',.35)
ship('region-taken',room(mix(1.1,(drum(75,.15),0,1),(typew(),0,.8),(brass(hz('G3'),.5),.1,.4),(brass(hz('D4'),.5),.1,.4)),.6,.3),g,'Map region captured',.65)
json.dump(meta,open('out/sfx.json','w'),indent=1)
# reels
q=np.concatenate([np.concatenate([x,np.zeros(int(.4*SR))]) for _,x in reel]); save('SFX preview reel.mp3',q,'128k')
at=0; tl=[]
for nme,x in reel: tl.append(f'{int(at//60)}:{int(at%60):02d} {nme}'); at+=len(x)/SR+.4
print(len(reel),'sfx',round(at,1)); print('; '.join(tl))
bad=[k for k,x in reel if not np.isfinite(x).all() or len(x)<2000]; print('bad',bad)
