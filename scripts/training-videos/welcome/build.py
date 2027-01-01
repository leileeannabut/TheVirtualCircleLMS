# script.txt + film.json + cards/ + wav/ → welcome.mp4, welcome.vtt. python3 build.py [part of] renders one share of the segments
import json,hashlib,os,re,subprocess,sys,wave
import numpy as np; from PIL import Image,ImageDraw,ImageFilter
FPS=25; W,H=1280,720; GAP=.42; CH=1.7; os.makedirs('seg',exist_ok=True)
F=json.load(open('film.json')); lines=[]; ch=-1; nc=0
for l in open('script.txt'):
    l=l.strip()
    if l.startswith('#'): ch+=1; 
    if l.startswith('#') and ch: lines.append(dict(key=f'ch-{ch}',text='',card=1,dur=CH))
    if '|' in l:
        k,t=l.split('|',1); w=wave.open('wav/'+hashlib.md5(t.encode()).hexdigest()[:16]+'.wav'); d=w.getnframes()/w.getframerate()
        e=dict(key=k,text=t,dur=d+GAP,voice=d,wav=w,card=k in('card','three','mobile','plan','end'))
        if k=='card': e['key']=f'card-{nc}'; nc+=1
        lines.append(e)
lines[-1]['dur']+=1.3
t=0
for e in lines: e['n']=round((t+e['dur'])*FPS)-round(t*FPS); e['at']=round(t*FPS)/FPS; t+=e['dur']
TOTAL=sum(e['n'] for e in lines)/FPS
KEEP={'gold','lesson','ask2','pick','quick2','sim3','sim4','lab2','help','kc2'}
ease=lambda x:(lambda v:v*v*(3-2*v))(min(1,max(0,x)))
S=1920/W
def cam_for(f,ring,zoom):
    if not f: return (960,540,1.0)
    x,y,w,h=f; z=min(2.0,1100/max(w,1),620/max(h,1)); z=max(1.0,zoom or min(z,1.55 if ring else 1.12))
    hw,hh=960/z,540/z; return (min(1920-hw,max(hw,x+w/2)),min(1080-hh,max(hh,y+h/2)),z)
def shots():
    out=[]; cam=(960,540,1.0); cur=(1500,900)
    for e in lines:
        sh=[]
        if e['card']: sh=[dict(img=f"cards/{e['key']}.png",f=None,at=0,ring=False,click=False,zoom=0)]
        else:
            for s in F[e['key']]:
                r=1920/(1100 if re.match(r'sim\d?$',e['key']) else 960)
                sh.append(dict(img=s['img'],f=[v*r for v in s['focus']] if s['focus'] else None,at=s['at'],ring=s['ring'],click=s['click'],zoom=s['zoom']))
            if e['key']=='phone': sh.append(dict(img='cards/phone.png',f=None,at=.42,ring=False,click=False,zoom=0))
        for i,s in enumerate(sh):
            a=round(s['at']*e['n']); b=round(sh[i+1]['at']*e['n']) if i+1<len(sh) else e['n']
            to=cam_for(s['f'],s['ring'],s['zoom'])
            if e['card'] : to=(960,540,1.035)
            big=s['img'].startswith('cards/')
            fr=cam if (i or e['key'] in KEEP) and not big and not s['img'].startswith('cards') else (960,540,1.0)
            c2=(s['f'][0]+s['f'][2]*(.5 if s['click'] else .86),s['f'][1]+s['f'][3]*(.6 if s['click'] else .8)) if s['f'] and s['ring'] else None
            out.append(dict(s,n=b-a,fr=fr,to=to,c0=cur,c1=c2,big=big,slow=e['card'])); cam=to
            if c2: cur=c2
    return out
SH=shots()
cache={}
def load(p):
    if p not in cache:
        if len(cache)>4: cache.clear()
        im=Image.open(p).convert('RGB'); cache[p]=im if im.size==(1920,1080) else im.resize((1920,1080),Image.LANCZOS)
    return cache[p]
CUR=Image.new('RGBA',(160,200)); d=ImageDraw.Draw(CUR); P=[(20,12),(20,150),(54,118),(76,172),(102,160),(80,108),(126,106)]; d.polygon(P,fill='white'); d.line(P+[P[0]],fill=(15,27,77),width=12,joint='curve'); CUR=CUR.resize((44,55),Image.LANCZOS)
def frame(s,k):
    T=k/FPS; m=ease(T/(s['n']/FPS)) if s['slow'] else ease((T-.15)/.8)
    if s['slow']: m=k/max(1,s['n'])
    x,y,z=[a+(b-a)*m for a,b in zip(s['fr'],s['to'])]
    hw,hh=960/z,540/z; x=min(1920-hw,max(hw,x)); y=min(1080-hh,max(hh,y))
    im=load(s['img']).resize((W,H),Image.BICUBIC if z>1.4 else Image.LANCZOS,box=(x-hw,y-hh,x+hw,y+hh)); q=z/S
    pt=lambda a,b:((a-(x-hw))*q,(b-(y-hh))*q)
    if s['f'] and s['ring']:
        al=ease((T-.45)/.35)
        if al>0:
            x0,y0=pt(s['f'][0],s['f'][1]); x1,y1=pt(s['f'][0]+s['f'][2],s['f'][1]+s['f'][3]); x0,y0,x1,y1=max(3,x0),max(3,y0),min(W-4,x1),min(H-4,y1)
            o=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(o); a=int(255*al)
            g.rounded_rectangle((x0-3,y0-3,x1+3,y1+3),18,outline=(15,27,77,a//2),width=9); g.rounded_rectangle((x0,y0,x1,y1),16,outline=(245,185,21,a),width=5)
            im.paste(o,(0,0),o)
        cm=ease((T-.1)/.75); cx,cy=pt(*[a+(b-a)*cm for a,b in zip(s['c0'],s['c1'])])
        ck=T-(s['n']/FPS-.55 if s['click'] else 1e9)
        if 0<=ck<.5:
            o=Image.new('RGBA',(W,H),(0,0,0,0)); r=10+90*ck; ImageDraw.Draw(o).ellipse((cx-r,cy-r,cx+r,cy+r),outline=(37,69,211,int(255*(1-ck*2))),width=6); im.paste(o,(0,0),o)
        if -40<cx<W+20 and -40<cy<H+20: im.paste(CUR,(int(cx)-5,int(cy)-3),CUR)
    return im
if len(sys.argv)>2:
    part,of=int(sys.argv[1]),int(sys.argv[2]); tot=sum(s['n'] for s in SH); acc=0; mine=[]
    for i,s in enumerate(SH):
        if int(acc*of/tot)==part: mine.append(i)
        acc+=s['n']
    ff=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-threads','1','-preset','veryfast','-crf','12','-pix_fmt','yuv420p',f'seg/{part}.mp4'],stdin=subprocess.PIPE)
    XF=7; BLUE=Image.new('RGB',(W,H),(15,27,77))
    for i in mine:
        s=SH[i]
        for k in range(s['n']):
            im=frame(s,k)
            # never two screens at once (their words would lie over each other): a cut, or to and from a title card through plain blue
            if i and (s['big'] or SH[i-1]['big']) and k<XF: im=Image.blend(BLUE,im,ease((k+1)/(XF+1)))
            if i+1<len(SH) and (s['big'] or SH[i+1]['big']) and s['n']-k<=5: im=Image.blend(BLUE,im,(s['n']-k-1)/5)
            if i==len(SH)-1 and s['n']-k<=12: im=Image.blend(Image.new('RGB',(W,H),(15,27,77)),im,(s['n']-k-1)/12)
            ff.stdin.write(im.tobytes())
    ff.stdin.close(); ff.wait(); print(part,len(mine)); sys.exit()
# sound and captions
sr=24000; A=np.zeros(int(TOTAL*sr)+sr,dtype=np.float32); cues=[]
for e in lines:
    if not e['text']: continue
    e['wav'].rewind(); a=np.frombuffer(e['wav'].readframes(e['wav'].getnframes()),dtype=np.int16)/32768; o=int((e['at']+.12)*sr); A[o:o+len(a)]+=a
    parts=[]
    for snt in re.split(r'(?<=[.?!]) ',e['text']):
        while len(snt)>84:
            c=[m.end() for m in re.finditer(r'[,;] | (?=and |that |which |so |when |where |with |on |in )',snt) if 20<m.end()<84] or [snt.rfind(' ',0,84)+1]
            b=min(c,key=lambda v:abs(v-len(snt)/2)) if len(snt)<160 else max(c); parts.append(snt[:b].strip()); snt=snt[b:]
        parts.append(snt)
    out=[]
    for x in parts:
        if out and len(out[-1])+len(x)<62: out[-1]+=' '+x
        else: out.append(x)
    n=sum(map(len,out)); T=e['at']+.12
    for x in out: d=e['voice']*len(x)/n; cues.append((T,T+d,x)); T+=d
f=lambda s:f'{int(s//3600):02}:{int(s%3600//60):02}:{s%60:06.3f}'
open('welcome.vtt','w').write('WEBVTT\n\n'+'\n\n'.join(f'{f(a)} --> {f(b)}\n{x}' for a,b,x in cues)+'\n')
w=wave.open('voice.wav','w'); w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr); w.writeframes((np.clip(A[:int(TOTAL*sr)],-1,1)*32767).astype(np.int16).tobytes()); w.close()
print('seconds',TOTAL,'words',sum(len(e['text'].split()) for e in lines),'cues',len(cues),'end',cues[-1][1])
