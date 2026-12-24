# plan.py script → plan-<name>.json: every line with its start, length and frames
import json,hashlib,wave,sys,os
FPS=25;L=[];n=0
for l in open(sys.argv[1]):
    l=l.strip()
    if l.startswith('# story|'):continue
    if l.startswith('# '):
        k,t=l[2:].split('|');c=k.startswith('Clue');n+=c;L.append(dict(key='ch'+str(len(L)),kind=k,title=t,text='',voice=0,dur=2.4,n=n if c else 0,chap=1))
    elif '|' in l:
        k,t=l.split('|',1);f='wav/'+hashlib.md5(t.encode()).hexdigest()[:16]+'.wav';w=wave.open(f);v=w.getnframes()/w.getframerate();L.append(dict(key=k,text=t,voice=v,wav=f,dur=v+.4+dict(guess=3.2,reveal=.8,turn=1.6).get(k,0)))
t=0
for e in L:e['clue']=e.pop('n',0);e['of']=n;a=round(t*FPS);t+=e['dur'];e['at']=a/FPS;e['n']=round(t*FPS)-a
o='plan-'+os.path.basename(sys.argv[1])[:-4]+'.json';json.dump(L,open(o,'w'),indent=1);print(o,round(t,1),sum(e['n'] for e in L))
