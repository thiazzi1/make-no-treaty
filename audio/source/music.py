from synth import *
import json
PAD=.25; meta=[]
def ship(t,title,use,rms=.13,loop=True):
    o=t.done(rms); p=int(PAD*SR); files={}
    for k,x in o.items():
        f=t.name+('' if k=='base' else '-intense')+'.mp3'; files[k]=f
        save('out/music/'+f,np.concatenate([x[:,-p:],x,x[:,:p]],1) if loop else x)
    meta.append(dict(id=t.name,title=title,use=use,files=files,loop=loop,loopStart=PAD if loop else 0,loopEnd=round(PAD+t.n/SR,5) if loop else round(t.n/SR,5),bpm=round(60/t.b,1)))
    s=sum(o.values()); print(t.name,round(t.n/SR,1),'peak',{k:round(float(np.abs(v).max()),2) for k,v in o.items()},'sum',round(float(np.abs(s).max()),2),flush=True)
CH=lambda s:[c.split() for c in s.split('|')]
# ---- 1 map
t=Track('map-low-tide',64,72,3.2)
ch=CH('D3 A3 F4|D3 G3 E4|D3 G3 B3|D3 A3 F4|F3 A3 C4|E3 G3 C4|E3 A3 C4|D3 A3 F4|Bb2 F3 D4|F3 A3 C4|C3 G3 E4|D3 A3 F4|G2 D3 Bb3|A2 D3 F3|A2 E3 C4|D3 A3 F4')
for i,c in enumerate(ch):
    for q in c: t.add(harmonium(hz(q),4*t.b),i*4,.075,-.25,.3)
    t.add(strings(hz(c[0])/2,4*t.b),i*4,.13,.1,.2)
    ar=[c[0],c[1],c[2],c[1],c[2],c[1]]
    for j,q in enumerate(ar): t.add(pluck(hz(q)*(2 if j in(2,4) else 1),1.4),i*4+[0,.5,1,2,2.5,3][j],.14*(1.2 if j==0 else 1),.4,.4)
t.seq(cello,'D4:3 E4:1|G4:2 E4:2|D4:1.5 B3:.5 D4:2|A3:4|C4:3 D4:1|E4:2 G4:2|A4:1.5 G4:.5 E4:2|D4:4|F4:3 D4:1|C4:2 A4:2|G4:1.5 E4:.5 C4:2|D4:4|Bb3:2 D4:2|A4:3 F4:1|E4:1.5 D4:.5 C4:2|D4:4',0,.3,-.1,.4)
t.seq(flute,'A4:4|R:28|A5:2 F5:2|C5:3 R:1|E5:2 G5:2|D5:3 R:1',28,.09,.5,.7)
for b in(0,32): t.add(bell(hz('D4'),7),b,.11,.6,.8)
ship(t,'The Shoal at Low Tide','Title screen and campaign map',.105)
# ---- 2 shop
t=Track('shop-requisitions',64,100,1.1)
ch=CH('C2 E3 G3|D2 F#3 C4|C2 E3 G3|G2 F3 B3|A2 E3 C4|D2 F#3 C4|G2 D3 B3|G2 F3 B3|F2 A3 C4|F2 Ab3 C4|C2 G3 C4|A2 G3 C#4|D2 F#3 C4|G2 F3 B3|C2 E3 G3|C2 E3 G3')
for i,c in enumerate(ch):
    r=hz(c[0]); t.add(pizz(r*2),i*4,.42,-.2,.15); t.add(pizz(r*1.5 if i not in(7,15) else r*2),i*4+2,.36,-.2,.15)
    for b in(1,3):
        for q in c[1:]: t.add(pizz(hz(q)*2),i*4+b,.15,.3,.2)
t.seq(clarinet,'E4:.5 G4:.5 R:.5 G4:.5 A4:.5 G4:.5 E4:1|F#4:.5 A4:.5 R:.5 A4:.5 C5:.5 B4:.5 G4:1|E4:.5 G4:.5 R:.5 C5:.5 B4:.5 A4:.5 G4:1|F4:.5 E4:.5 D4:.5 C#4:.5 D4:1 R:1|A4:.5 C5:.5 R:.5 C5:.5 B4:.5 A4:.5 E4:1|F#4:.5 A4:.5 R:.5 D5:.5 C5:.5 A4:.5 F#4:1|G4:.5 F#4:.5 G4:.5 A4:.5 B4:.5 D5:.5 B4:1|G4:1 R:3',0,.2,.1,.2,leg=.7)
t.seq(clarinet,'A4:1 C5:1 F5:1.5 E5:.5|Eb5:1 C5:1 Ab4:2|G4:1 E5:1 D5:.5 C5:.5 G4:1|C#5:1 E5:1 A4:2|F#4:.5 A4:.5 C5:.5 D5:.5 F#5:1 D5:1|F5:.5 D5:.5 B4:.5 G4:.5 F4:1 D4:1|E4:.5 G4:.5 B4:.5 C5:.5 R:1 G4:.5 C5:.5|C5:1 R:3',32,.18,.1,.2,leg=.85)
for s in(12,28,60): t.seq(bassoon,'R:1 '+{12:'G2:.5 A2:.5 B2:.5 D3:.5 G3:1',28:'D3:.5 C#3:.5 C3:.5 B2:.5 G2:1',60:'G2:.5 G2:.5 C3:1 R:1'}[s],s,.26,-.4,.15,leg=.6)
t.seq(bassoon,'F2:4|Ab2:4|G2:4|A2:4',32,.12,-.4,.2)
for i in range(16):
    t.pat(typew,'x.ox.xo.' if i%4!=3 else 'xoxxoxxX',i*4,.5,.12,.55,.12)
for b in(15.5,31.5,63.5): t.add(bell(hz('E6'),1.2),b,.12,.6,.3)
ship(t,'Requisitions','Shop, unit screen and briefings',.1)
# ---- 3 march
A='D4:1 G4:1.5 A4:.5 B4:1|C5:1 B4:1 A4:.5 G4:.5 E4:1|D4:1.5 G4:.5 B4:1 G4:1|A4:3 R:1|B4:1.5 A4:.5 G4:1 E4:1|E4:1 G4:1 C5:1 B4:1|A4:1.5 G4:.5 F#4:1 A4:1|G4:3 R:1'
B='E4:1 G4:1 B4:2|A4:1.5 F#4:.5 D4:2|E4:1 G4:1 C5:1 D5:1|B4:3 R:1|C5:1.5 B4:.5 A4:1 E4:1|G4:2 B4:2|A4:1 C5:1 F5:1.5 E5:.5|D5:3 R:1'
A2='B3:1 D4:1.5 F#4:.5 G4:1|G4:1 G4:1 E4:.5 E4:.5 C4:1|B3:1.5 D4:.5 G4:1 D4:1|F#4:3 R:1|G4:1.5 F#4:.5 E4:1 B3:1|C4:1 E4:1 G4:1 G4:1|F#4:1.5 E4:.5 D4:1 F#4:1|D4:3 R:1'
t=Track('battle-hold-the-line',96,108,1.9)
ca='G2 D3 G3 B3|C3 E3 G3 C4|G2 D3 G3 B3|D3 A3 D4 F#4|E3 G3 B3 E4|C3 E3 G3 C4|D3 A3 D4 F#4|G2 D3 G3 B3'; cb='E3 G3 B3 E4|B2 F#3 B3 D4|C3 E3 G3 C4|G2 D3 G3 B3|A2 E3 A3 C4|E3 G3 B3 E4|F3 A3 C4 F4|D3 A3 D4 F#4'
for i,c in enumerate(CH('|'.join((ca,cb,ca)))):
    for q in c[1:]: t.add(strings(hz(q),3.8*t.b),i*4,.09,.3,.3)
    for b,m in((0,1),(1.5,1),(2,1),(3,1.5)): t.add(strings(hz(c[0])*m,.7*t.b,1.0,.03),i*4+b,.24,-.3,.15)
    t.pat(flow,'X..ox.o.' if i%4!=3 else 'X.oxx.xx',i*4,.5,.3,0,.2)
    t.pat(snare,'x..oxox.x..oxoxo' if i%4!=3 else 'x.ooxoxoxxoxXXXX',i*4,.25,.21,.12,.2,'intense')
    t.pat(taiko,'X...x...' if i%2 else 'X..xx...',i*4,.5,.38,0,.25,'intense')
    for q in c[:3]: t.add(brass(hz(q),.5*t.b,1.1),i*4,.13,.35,.3,'intense'); t.add(brass(hz(q),.35*t.b,1.1),i*4+2.5,.1,.35,.3,'intense')
t.seq(brass,A,0,.26,-.15,.35,br=.45); t.seq(brass,B,32,.25,-.15,.35,br=.5); t.seq(brass,A,64,.27,-.15,.35,br=.6); t.seq(brass,A2,64,.17,.2,.35,br=.5)
t.seq(brass,A,0,.12,.2,.35,'intense',tr=.5,br=1.1); t.seq(brass,B,32,.12,.25,.4,'intense',tr=1,br=1.2); t.seq(brass,A,64,.12,.3,.4,'intense',tr=2,br=.9)
for b in(0,32,64): t.add(cym(2),b,.22,.3,.3,'intense')
t.add(cym(1.6,1),60.8,.2,-.3,.3,'intense')
ship(t,'Hold the Line','Chesterton field battles',.13)
# ---- 4 marsh (beat = eighth, 12/8)
t=Track('battle-reeds-move',192,288,1.7)
ro='A A G G A C G A A G A C D A G A'.split()
for i,r in enumerate(ro):
    f=hz(r+'3') if r!='G' else hz('G3'); b=i*12
    for j,m in enumerate((1,1.5,2,1.5,2,1,1.5,2,1.5,2,1.5,2)): t.add(pluck(f*m,.5,1.15,1.6),b+j,.15*(1.35 if j in(0,3,5,8,10) else .8),-.35,.25)
    t.add(strings(f/2,11.5*t.b),b,.13,.1,.25); t.add(strings(f*.75,11.5*t.b),b,.07,.2,.3)
    t.pat(flow,'X..o..x..x..',b,1,.42,.05,.2); t.pat(fhigh,'..o.x...x.ox',b,1,.17,.4,.2); t.pat(shaker,'xooxooxooxoo',b,1,.14,-.5,.15)
    t.pat(tom,'X..x.xX..x.x' if i%4!=3 else 'X.xX.xXXxXXX',b,1,.36,-.2,.25,'intense'); t.pat(bone,'x.xx.xx.xx.x',b,1,.12,.55,.2,'intense'); t.pat(taiko,'X.....x.....',b,1,.38,0,.25,'intense')
    for j in range(12): t.add(strings(f*(2 if j%3 else 1),.8*t.b,.95,.012),b+j,.12*(1.4 if j%3==0 else .8),.35,.2,'intense')
m='E5:3 D5:2 C5:1 D5:3 A4:3|C5:2 D5:1 E5:3 G5:6|A5:3 G5:2 E5:1 D5:3 C5:3|D5:9 R:3|E5:2 G5:1 A5:3 G5:2 E5:1 D5:3|C5:3 A4:3 G4:6|A4:2 C5:1 D5:3 E5:2 D5:1 C5:3|A4:9 R:3|R:12|A5:6 G5:6|R:12|E5:3 D5:3 C5:6|D5:2 E5:1 G5:3 E5:6|D5:2 C5:1 A4:3 C5:6|D5:3 C5:3 G4:6|A4:9 R:3'
t.seq(flute,m,0,.24,.15,.45)
t.seq(flute,'A4:3 C5:3 E5:6',96,.13,-.5,.6); t.seq(flute,'A4:3 C5:3 D5:3 E5:3',120,.13,-.5,.6)
t.seq(cello,m,0,.13,-.2,.3,'intense',tr=.5)
ship(t,'The Reeds Move','Battles against the Tluwa',.12)
# ---- 5 Carnazial (beat = eighth, 7/8)
t=Track('battle-carnazial-levy',168,210,2.8)
p1='E3:3 F3:2 E3:2|G3:3 F3:4|E3:3 D3:2 F3:2|E3:7'; p2='B3:3 C4:2 B3:2|A3:3 G3:2 F3:2|G3:3 F3:2 D3:2|E3:7'
for i in range(24):
    b=i*7
    t.pat(taiko,'X..x.o.' if i%4!=3 else 'X..xxXx',b,1,.42,0,.35); t.pat(bone,'x.ox.xo x.xoxoxx'.split()[0] if i%2 else '..x.xox',b,1,.16,.5,.3); t.pat(shaker,'xoxoxox',b,1,.1,-.5,.2)
    t.pat(tom,'X.xXxXx' if i%4!=3 else 'XxXXXXX',b,1,.34,-.3,.3,'intense'); t.pat(anvil,'X......' if i%2==0 else '...x...',b,1,.13,.4,.4,'intense')
    lo=hz('F2') if i%8==6 else hz('E2')
    for j,a in enumerate((1,.5,.6,1,.5,.9,.5)): t.add(strings(lo*(1 if j not in(4,) else 1.0595),.8*t.b,.9,.01),b+j,.2*a,.25,.2,'intense')
for i in range(6): t.add(grit(hz('E2'),28*t.b),i*28,.2,-.1,.3)
for s,p in((0,p1),(28,p2),(84,p1),(112,p2)):
    t.seq(choir,p,s,.3,-.2,.45,v='oh'); t.seq(choir,p,s,.17,.3,.5,tr=.5,v='oh'); 
    if s>=84: t.seq(choir,p,s,.12,.4,.6,tr=1.5,v='ah')
    t.seq(choir,p,s,.12,.2,.5,'intense',tr=2,v='ah')
for s in(56,140):
    t.seq(pluck,'E4:1 F4:1 G#4:1 A4:1 G#4:1 F4:1 E4:1|B4:3 A4:2 G#4:2|A4:1 G#4:1 F4:1 E4:1 F4:1 D4:1 E4:1|E4:7',s,.24,.35,.4)
    t.add(carnyx(hz('E3'),5*t.b),s+14,.13,-.5,.7); t.add(carnyx(hz('B3'),6*t.b),s+21,.12,.5,.7)
for s in(0,56,84,140): t.add(carnyx(hz('B2'),6*t.b),s,.12,-.5,.6,'intense')
ship(t,'The Carnazial Levy','Battles against Carnazial',.125)
# ---- 6 siege
t=Track('siege-night-on-the-wall',96,120,2.4)
c1='D3 F3 A3|D3 F3 A3|Bb2 F3 D4|Bb2 F3 D4|G2 Bb3 D4|G2 Bb3 D4|A2 E3 C#4|A2 E3 C#4'; c2='D3 F3 A3|C3 G3 E4|Bb2 F3 D4|A2 E3 C#4|G2 D3 Bb3|F2 C3 A3|E3 G3 Bb3|A2 E3 C#4'
for i,c in enumerate(CH('|'.join((c1,c2,c1)))):
    b=i*4; r=hz(c[0]); r=r/2 if r>90 else r
    for j in range(8): t.add(strings(r*2,.38*t.b,1.0,.01),b+j*.5,.17*(1.3 if j in(0,3,6) else .75),-.25,.15)
    for q in c: t.add(strings(hz(q)*(2 if i>=16 else 1),3.9*t.b,1.5,.5),b,.085,.3,.4); t.add(harmonium(hz(q),3.8*t.b),b,.04,.4,.4)
    for j in range(4): t.add(tick(j%2==0),b+j,.075,.55,.25,hum=0)
    t.pat(taiko,'X.....x.',b,.5,.26,0,.3)
    t.pat(tom,'x.xxx.xx' if i%4!=3 else 'xxXxXXXX',b,.5,.32,-.25,.25,'intense'); t.pat(snare,'....X.......X.oo' if i%2==0 else '....X...oo..X.XX',b,.25,.23,.15,.25,'intense'); t.pat(taiko,'X..x..X.',b,.5,.34,0,.25,'intense')
    for q in c: t.add(brass(hz(q),.45*t.b,1.2),b,.12,.3,.35,'intense'); t.add(brass(hz(q),.3*t.b,1.2),b+1.5,.09,.3,.35,'intense')
for b in range(0,96,16): t.add(bell(hz('D3'),6),b,.2,-.5,.6)
t.seq(cello,'R:8|F4:2 E4:1 D4:1|Bb3:4|R:4|D4:1 G4:2 A4:1|A4:4|C#5:3 R:1',0,.24,-.05,.4)
t.seq(cello,'A3:1 D4:1.5 E4:.5 F4:1|G4:1 F4:1 E4:.5 D4:.5 C4:1|D4:1.5 F4:.5 Bb4:1 A4:1|A4:3 R:1|Bb4:1.5 A4:.5 G4:1 D4:1|C4:1 F4:1 A4:1 G4:1|G4:1.5 E4:.5 Bb4:2|A4:3 R:1',32,.27,-.05,.4)
t.seq(cello,'F5:4|E5:2 D5:2|D5:4|Bb4:4|D5:2 Bb4:2|A4:2 G4:2|A4:4|C#5:3 R:1',64,.2,-.05,.45)
t.seq(brass,'A3:1 D4:1.5 E4:.5 F4:1|G4:1 F4:1 E4:.5 D4:.5 C4:1|D4:1.5 F4:.5 Bb4:1 A4:1|A4:3 R:1|Bb4:1.5 A4:.5 G4:1 D4:1|C4:1 F4:1 A4:1 G4:1|G4:1.5 E4:.5 Bb4:2|A4:3 R:1',32,.14,.2,.4,'intense',br=1)
ship(t,'Night on the Wall','Sieges, holding out against the clock',.125)
# ---- 7 boss
t=Track('boss-guliat',112,140,2.2)
H='G3:1 C4:1.5 D4:.5 Eb4:1|F4:1 Eb4:1 D4:.5 C4:.5 Ab3:1|G3:1.5 C4:.5 Eb4:1 C4:1|D4:4|Eb4:1.5 D4:.5 C4:1 Ab3:1|Ab3:1 C4:1 F4:1 Eb4:1|D4:1.5 C4:.5 B3:1 D4:1|C4:4'
M='C3:3 Db3:1|Gb3:2 F3:2|Eb3:1 Db3:1 F3:2|C3:4|C4:3 Bb3:1|Ab3:2 Gb3:2|F3:1 Gb3:1 Db3:2|C3:4'
os='C2 C2 Eb2 C2 Db2 C2 Gb2 F2'.split(); hc=CH('C3 G3 Eb4|F3 Ab3 C4|C3 G3 Eb4|G2 D3 B3|Ab2 Eb3 C4|F3 Ab3 C4|G2 D3 B3|C3 G3 Eb4')
for i in range(28):
    b=i*4; hy=12<=i<20
    for j in range(8):
        f=hz(os[j]) if not hy else hz(hc[i-12][0])/(2 if hz(hc[i-12][0])>100 else 1)*(1 if j%4 else 1)
        t.add(strings(f*2,.4*t.b,.9,.01),b+j*.5,.2*(1.3 if j%3==0 else .8),-.25,.15); t.add(brass(f,.4*t.b,.6),b+j*.5,.1,.1,.15)
    t.pat(taiko,'X..X..X.' if i%4!=3 else 'X..XX.XX',b,.5,.44,0,.3)
    t.pat(tom,'x.xxx.xxx.xxxxxx' if i%4!=3 else 'xxxxXxxxXxXxXXXX',b,.25,.24,-.35,.2,'intense'); t.pat(snare,'....X.......X...' if i%4!=3 else '....X...X.X.XXXX',b,.25,.28,.2,.25,'intense'); t.pat(kick,'X.X.X.X.',b,.5,.3,0,.05,'intense')
    if hy:
        for q in hc[i-12]: t.add(choir(hz(q)*2,3.8*t.b,v='ah'),b,.1,.35,.5)
    if i%4==0: t.add(bell(hz('C3'),5),b,.24,.45,.5); t.add(cym(2.2),b,.2,-.4,.3,'intense')
for s in(16,80): t.seq(brass,M,s,.3,-.15,.35,br=1.2); t.seq(brass,M,s,.2,.2,.3,tr=.5,br=1.3); t.seq(choir,M,s,.17,.3,.6,v='ah',tr=2)
t.seq(cello,H,48,.24,-.1,.4,tr=2); t.seq(brass,H,48,.26,.1,.4,br=.7); t.seq(brass,H,48,.12,-.3,.4,'intense',tr=2,br=1)
t.seq(carnyx,'C3:6 R:2|Gb3:5 R:3',0,.14,.4,.6)
ship(t,"Gul'iat",'Final boss',.14)
# ---- stingers
t=Track('sting-victory',20,108,2.2)
t.seq(brass,'D4:.5 G4:.5 A4:.5 B4:.5|C5:.5 B4:.5 A4:.5 C5:.5|D5:1 B4:.5 D5:.5|G5:5',0,.28,-.1,.35,br=1.1); t.seq(brass,'B3:.5 D4:.5 F#4:.5 G4:.5|G4:.5 G4:.5 E4:.5 G4:.5|A4:1 G4:.5 A4:.5|B4:5',0,.2,.2,.35)
for q in('G2','D3','G3','B3'): t.add(brass(hz(q),5*t.b),6,.16,.1,.35); t.add(strings(hz(q)*2,5.5*t.b),6,.1,.2,.4)
t.seq(strings,'G2:2 C3:2 D3:2',0,.24,-.3,.2); t.pat(snare,'x.oox.oox.ooxoxoxxxxXXXX',0,.25,.22,.1,.2); t.pat(taiko,'X...X...X...X',0,.5,.4); t.add(cym(2.5),6,.3,.2,.3); t.add(bell(hz('G4'),5),6,.16,.5,.5); t.add(bell(hz('D4'),5),8,.12,-.5,.5)
ship(t,'Region Held','Victory sting',.12,False)
t=Track('sting-defeat',14,72,2.8)
t.seq(cello,'D4:.5 G4:.75 A4:.25 Bb4:.5|A4:.5 G4:.5 Eb4:1|D4:4',0,.32,-.1,.45); t.seq(bassoon,'G2:2 C3:1 C#3:1 D3:2 G2:2',0,.2,.25,.3)
for q in('G2','D3','Bb3'): t.add(harmonium(hz(q),4*t.b),4,.1,.1,.4)
t.add(bell(hz('G3'),6),4,.22,.4,.6); t.pat(taiko,'X.......X',0,.5,.3); t.seq(bassoon,'G2:.4',9.5,.24,.3,.2)
ship(t,'Region Mislaid','Defeat sting',.1,False)
json.dump(meta,open('out/music.json','w'),indent=1)
