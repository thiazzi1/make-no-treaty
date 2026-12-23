import re,json
from synth import *
S=open('sfx.py').read(); exec('meta=[];reel=[]\n'+S[S.index('def E('):S.index('# guns')])
for n in('shot','boom','whoosh','thud','throat','grunt','shout','bug','coin'):
    m=re.search(r'^def %s\(.*?(?=^\S)'%n,S,re.S|re.M); exec(m.group(0))
g='Vehicles and heavy weapons'
n,t=mk(.7); ship('shotgun',room(filt(noise(n),250,5200)*E(t,.05)*1.4+filt(noise(n),70,700)*E(t,.16)*1.2+tone(72*(1+1.4*E(t,.02)),n)*E(t,.09)*1.2,.7,.35),g,'Shotguns')
ship('tank-fire',room(mix(1.6,(boom(1.5,40),0,1),(shot(60,.03,.2,4500),0,.8)),1.1,.4,2200),g,'Tank gun',.92)
n,t=mk(.9); ship('rocket-launch',mix(1,(thud(95,.05),0,.8),(filt(noise(n),500,5000)*np.minimum(1,t/.05)*E(t,.3)*(1+.4*np.sin(2*np.pi*46*t)),.02,1)),g,'Rocket launch',.75)
n,t=mk(2); f=38+26*np.clip(t/.6,0,1)-10*np.clip((t-.8)/1.2,0,1); e=osc(f,n,table([1,.8,.6,.7,.4,.35,.3,.2]))*(1+.5*np.sin(2*np.pi*np.cumsum(f)/2/SR)); ship('engine-start',np.tanh(1.6*filt(e+.25*filt(noise(n),80,900),40,1400))*env(n,.08,.9),g,'Vehicle arrives',.75)
def hoof(): return mix(.12,(thud(120,.02),0,1),(bone(),0,.4))
ship('horse',mix(1.3,*[(hoof(),b*.36+o,v) for b in range(3) for o,v in((0,.8),(.09,.7),(.2,1))]),g,'Rider sent',.6)
x=throat(1,[300,620,560,480,360,300],((800,1),(1700,.9),(3000,.5)),.3,19,2,.2); ship('truck-horn',mix(1,(brass(hz('F3'),.7,1.4),0,1),(brass(hz('A3'),.7,1.4),0,.9)),g,'Convoy truck appears',.55)
g='People'
def cheer(f,o): x=throat(1.5,[f*.8,f*1.2,f*1.35,f*1.2,f*.9],((750,1),(1250,.8),(2800,.4)),.12,30+f/20,1.4,.25); return (x*env(len(x),.12,.8),o,1)
ship('cheer',room(mix(2.2,*[cheer(rng.uniform(140,330),rng.uniform(0,.35)) for _ in range(12)]),1.2,.45,5000),g,'Victory',.8)
g='Battle signals'
n,t=mk(3.2); ship('avalanche',room((filt(noise(n),35,260)*2.4+filt(noise(n),300,2600)*.6)*np.minimum(1,t/.9)*E(np.maximum(0,t-1.4),.7)*(1+.35*filt(noise(n),hi=9)/.02*.5),1,.3,1800),g,'Snow sweeps a lane',.92)
n,t=mk(2.2); ship('rumble',(filt(noise(n),30,130)*np.minimum(1,t/1.2))*env(n,.5,.5),g,'Avalanche warning',.8)
ship('flag-taken',room(mix(.9,(whoosh(.25,900,2600),0,.6),(bug('G4:1 D5:2',.1),.05,.8)),.5,.25),g,'Flag captured',.55); ship('flag-lost',room(mix(.9,(bug('D4:1 A3:2',.12,.6),0,.9)),.5,.25),g,'Flag lost',.5)
n,t=mk(.7); gl=sum(np.sin(2*np.pi*f*t+f)*E(np.maximum(0,t-d),.03)*(t>d) for f,d in((3100,0),(4200,.02),(5300,.05),(3700,.08),(6100,.1))); ship('bottle',mix(1,(gl+.6*filt(noise(n),2500,9000)*E(t,.02),0,.8),(filt(noise(n),200,1800)*np.minimum(1,t/.05)*E(t,.25),.04,1.2)),g,'Bottle of fire lands',.6)
g='Interface'
for i,k in enumerate(('G5','B5','D6')): ship(f'medal-{i+1}',mix(1.2,(bell(hz(k),1.1),0,1),(anvil(),0,.25)),g,'Medal awarded',.5)
ship('page-found',mix(.9,(pluck(hz('D5'),.5),0,.7),(pluck(hz('A5'),.6),.09,.7)),g,'New almanac entry',.4)
old=json.load(open('out/sfx.json')); ids={m['id'] for m in meta}; json.dump([m for m in old if m['id'] not in ids]+meta,open('out/sfx.json','w'),indent=1); print(len(meta),'new sounds')
