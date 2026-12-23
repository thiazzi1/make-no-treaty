import re
src=open('music.py').read(); exec(src[:src.index('# ---- 1 map')])
# ---- brotherhood
t=Track('battle-brotherhood',96,126,2.2)
a='D3:1.5 F3:.5 G3:1 A3:1|C4:1.5 A3:.5 G3:2|F3:1 G3:1 A3:1 F3:1|D3:4'; b='A3:1.5 C4:.5 D4:2|E4:1 D4:1 C4:1 A3:1|G3:1.5 A3:.5 C4:1 G3:1|A3:4'; c='D4:1 F4:1 E4:1 C4:1|D4:2 A3:2|C4:1 A3:1 G3:1 F3:1|D3:4'
ro='D C F D A C G A D D C D D C F D D C F D D D C D'.split()
for i,r in enumerate(ro):
    f=hz(r+('2' if r not in 'GA' else '1')); q=i*4
    for j in range(8): t.add(strings(f*2,.4*t.b,.95,.012),q+j*.5,.2*(1.35 if j in(0,3,6) else .8),.25,.2)
    t.add(grit(f,3.9*t.b),q,.1,-.2,.25)
    t.pat(taiko,'X..X.xX.' if i%4!=3 else 'X.XX.XXx',q,.5,.42,0,.28); t.pat(fhigh,'..x...x.',q,.5,.16,.4,.2)
    t.pat(tom,'x.xxx.xxx.xxx.xx' if i%4!=3 else 'XxxxXxxxXxXxXXXX',q,.25,.26,-.3,.22,'intense'); t.pat(anvil,'..X...X.',q,.5,.11,.45,.35,'intense'); t.pat(kick,'X.X.X.X.',q,.5,.26,0,.05,'intense')
    for m in(1,1.5,2): t.add(brass(f*2*m,.6*t.b,1.2),q,.1,.35,.3,'intense')
for s,p in((0,a),(16,b),(32,c),(64,a),(80,c)):
    t.seq(choir,p,s,.27,-.2,.4,v='oh'); t.seq(choir,p,s,.18,.3,.45,tr=.5,v='oh'); t.seq(brass,p,s,.13,.15,.35,'intense',br=1); t.seq(choir,p,s,.13,.3,.5,'intense',tr=2,v='ah')
for s in(48,): t.seq(pluck,'D4:.5 F4:.5 A4:.5 F4:.5 G4:.5 E4:.5 C4:1|D4:.5 A4:.5 D5:.5 A4:.5 C5:1 A4:1|F4:.5 A4:.5 C5:.5 A4:.5 G4:.5 F4:.5 E4:1|D4:4',s,.27,.3,.4); t.add(carnyx(hz('D3'),6*t.b),s+8,.12,-.5,.6)
ship(t,'Brothers, Rejoice','Odinist battles',.13)
# ---- dominion
t=Track('battle-dominion',96,112,2)
m1='F4:1.5 G4:.5 A4:1 C5:1|Bb4:1.5 A4:.5 G4:2|A4:1 F4:1 D4:1 F4:1|G4:3 R:1|F4:1.5 G4:.5 A4:1 D5:1|C5:2 A4:2|Bb4:1 A4:1 G4:1 E4:1|F4:3 R:1'; m2='D5:1.5 C5:.5 A4:2|Bb4:1 A4:1 G4:2|A4:1.5 G4:.5 F4:1 D4:1|E4:3 R:1|F4:1 A4:1 D5:1 C5:1|Bb4:2 D5:2|C5:1.5 Bb4:.5 G4:1 E4:1|F4:3 R:1'
h1='F2 C3 F3 A3|G2 D3 G3 Bb3|D3 A3 D4 F4|C3 G3 C4 E4|D3 A3 D4 F4|F2 C3 F3 A3|G2 D3 G3 Bb3|F2 C3 F3 A3'; h2='D3 A3 D4 F4|G2 D3 G3 Bb3|D3 A3 D4 F4|A2 E3 A3 C4|F2 C3 F3 A3|Bb2 F3 Bb3 D4|C3 G3 C4 E4|F2 C3 F3 A3'
for i,h in enumerate(CH('|'.join((h1,h2,h1)))):
    q=i*4
    for n in h[1:]: t.add(strings(hz(n),3.9*t.b,1.35,.2),q,.1,.3,.35)
    for o,k in((0,1),(1.5,1),(2.5,1.5),(3,1)): t.add(strings(hz(h[0])*k,.6*t.b,1,.03),q+o,.23,-.3,.15)
    t.pat(flow,'X.o.x.oo' if i%4!=3 else 'X.oxx.xx',q,.5,.28,0,.2); t.pat(snare,'x.xxo.x.x.xxoxxx' if i%4!=3 else 'xxxxX.X.xxxxXXXX',q,.25,.2,.12,.2,'intense'); t.pat(taiko,'X..x..X.',q,.5,.36,0,.25,'intense')
    for n in h[:3]: t.add(brass(hz(n),.5*t.b,1.1),q,.12,.35,.3,'intense'); t.add(brass(hz(n),.4*t.b,1.1),q+2.5,.1,.35,.3,'intense')
t.seq(cello,m1,0,.22,-.1,.35); t.seq(brass,m2,32,.23,-.1,.35,br=.45); t.seq(brass,m1,64,.24,-.1,.35,br=.55); t.seq(brass,m1,0,.13,.25,.4,'intense',br=1); t.seq(brass,m2,32,.13,.25,.4,'intense',br=1.1,tr=.5); t.seq(brass,m1,64,.13,.25,.4,'intense',tr=2,br=.8)
for b_ in(0,32,64): t.add(cym(2),b_,.2,.3,.3,'intense')
ship(t,'Dug In','Battles against the Canadian and US armies',.13)
# ---- map
t=Track('map-cascadia',56,66,3.4)
ch=CH('E2 B2 G3|E2 B2 G3|C3 G3 E4|D3 A3 F#4|E2 B2 G3|G2 D3 B3|A2 E3 C4|B2 F#3 D4|C3 G3 E4|G2 D3 B3|A2 E3 C4|B2 F#3 D#4|E2 B2 G3|E2 B2 G3')
for i,cc in enumerate(ch):
    for n in cc[:2]: t.add(strings(hz(n),4*t.b,1.6,.6),i*4,.11,.1,.4)
    t.add(grit(hz('E2'),4*t.b),i*4,.05,-.3,.4)
    for j,n in enumerate([0,1,2,1,2,1]): t.add(pluck(hz(cc[n])*(2 if j in(2,4) else 1),1.6),i*4+[0,.75,1.5,2,2.75,3.5][j],.17,.35,.45)
t.seq(cello,'R:4|E4:3 F#4:1|G4:2 E4:2|F#4:1.5 E4:.5 D4:2|E4:4|B4:3 A4:1|G4:1 E4:1 A4:2|F#4:4|E4:1.5 G4:.5 C5:2|B4:3 G4:1|A4:1 G4:1 E4:2|D#4:3 R:1|E4:4|R:4',0,.27,-.15,.45); t.seq(flute,'R:32|G5:4|D5:3 R:1|E5:2 C5:2|B4:3 R:1',0,.08,.5,.8)
for b_ in(0,28): t.add(taiko(),b_,.2,-.2,.6)
ship(t,'Smoke Over the Cascades','Cascadia campaign map',.105)
# ---- parade
t=Track('victory-parade',64,138,1.8)
A='D4:.5 G4:1 G4:.5 A4:.5 B4:.5 C5:.5 A4:.5|B4:1 G4:.5 B4:.5 D5:2|C5:.5 C5:.5 B4:.5 C5:.5 A4:1 F#4:1|A4:.5 G4:.5 F#4:.5 A4:.5 G4:2|D4:.5 G4:1 G4:.5 A4:.5 B4:.5 C5:.5 A4:.5|B4:1 D5:.5 E5:.5 D5:2|C5:.5 E5:.5 D5:.5 C5:.5 B4:.5 A4:.5 F#4:1|G4:2 G4:1 R:1'
B='E5:1 E5:.5 D5:.5 C5:1 E5:1|D5:1 D5:.5 C5:.5 B4:2|A4:.5 B4:.5 C5:.5 A4:.5 B4:1 G4:1|A4:2 D5:2|E5:1 E5:.5 D5:.5 C5:1 E5:1|D5:1 G5:1 B4:1 D5:1|C5:.5 B4:.5 A4:.5 B4:.5 C5:.5 A4:.5 F#4:1|G4:2 G4:1 R:1'
for i,cc in enumerate(CH('G2 B3 D4|G2 B3 D4|D3 A3 C4|G2 B3 D4|G2 B3 D4|G2 B3 D4|D3 A3 C4|G2 B3 D4|C3 G3 E4|G2 B3 D4|D3 A3 C4|D3 A3 F#4|C3 G3 E4|G2 B3 D4|D3 A3 C4|G2 B3 D4')):
    q=i*4
    for j in range(4):
        t.add(bassoon(hz(cc[0])*(1 if j%2==0 else 1.5),.35*t.b),q+j,.24,-.35,.15)
        for n in cc[1:]: t.add(pizz(hz(n)*2),q+j+.5,.17,.3,.2)
    t.pat(snare,'x.oox.oox.ooxxxx' if i%4==3 else 'x.oox.oox.oox.oo',q,.25,.16,.15,.2); t.pat(kick,'X...X...',q,.5,.34,0,.05)
    for j in range(4): t.add(shaker(),q+j+.5,.12,-.4,.1)
t.seq(brass,A,0,.23,-.1,.3,br=.9,leg=.85); t.seq(clarinet,A,0,.13,.25,.25,tr=2,leg=.8); t.seq(brass,B,32,.24,-.1,.3,br=1.1,leg=.88); t.seq(clarinet,B,32,.12,.25,.25,tr=2,leg=.8)
for b_ in(0,16,32,48): t.add(bell(hz('G4'),4),b_,.13,.5,.5); t.add(bell(hz('D4'),4),b_+4,.1,-.5,.5); t.add(cym(1.6),b_,.18,.2,.3)
ship(t,'Bunting','Victory screen',.125)
new=meta; old=json.load(open('out/music.json')); ids={m['id'] for m in new}; json.dump([m for m in old if m['id'] not in ids]+new,open('out/music.json','w'),indent=1)
