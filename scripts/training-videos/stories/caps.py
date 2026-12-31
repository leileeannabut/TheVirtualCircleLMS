import json,re
def cues(p,mx,sk=()):
    C=[]
    for e in json.load(open(p)):
        if not e['text'] or e['key'] in sk: continue
        parts=[]
        for s in re.split(r'(?<=[.?!]) ',e['text']):
            while len(s)>mx:
                c=[m.end() for m in re.finditer(r'[,;] | (?=and |that |which |so |when |while |with |on |in |to |for )',s) if mx*.25<m.end()<=mx] or [s.rfind(' ',0,mx)+1]
                b=min(c,key=lambda v:abs(v-len(s)/2)) if len(s)<mx*1.9 else max(c); parts.append(s[:b].strip()); s=s[b:]
            parts.append(s)
        out=[]
        for x in parts:
            if out and len(out[-1])+len(x)<mx*.72: out[-1]+=' '+x
            else: out.append(x)
        n=sum(map(len,out)); T=e['at']+.1
        for x in out: d=e['voice']*len(x)/n; C.append((round(T,3),round(T+d,3),x)); T+=d
    return C
f=lambda s,c:f'{int(s//3600):02}:{int(s%3600//60):02}:{int(s%60):02}{c}{int(round(s%1*1000))%1000:03}'
import sys
M=cues(sys.argv[1],84)
open(sys.argv[2],'w').write('WEBVTT\n\n'+'\n'.join(f'{f(a,".")} --> {f(b,".")}\n{x}\n' for a,b,x in M).replace('V A','VA').replace('A I','AI').replace('Miz ','Ms. '))
print(len(M),'captions')
