import re,json,sys
def load():
    out=[]
    for f in ('liens','demands','lessons'):
        v=sc=None
        for ln in open(f+'.txt',encoding='utf8'):
            ln=ln.rstrip('\n')
            if not ln.strip(): continue
            if ln.startswith('@ '):
                p,t,s=[x.strip() for x in ln[2:].split(' | ')];v={'path':p,'title':t,'sub':s,'scenes':[{'title':t,'cover':1,'say':[],'blocks':[]}]};out.append(v);sc=v['scenes'][0];continue
            if ln.startswith('# '): sc={'title':ln[2:],'say':[],'blocks':[]};v['scenes'].append(sc);continue
            k,_,r=ln.partition(': ') if not ln.startswith('fig ') else ('fig','','')
            if k=='say': sc['say'].append(r)
            elif ln.startswith('fig '):
                m=re.match(r'fig (\w+): (.*)',ln);its=[]
                for x in m[2].split(' ; '):
                    ic,rest=x.split(' ',1);t,_,tx=rest.partition(' - ');its.append({'icon':ic,'title':t.strip(),'text':tx.strip()})
                b={'type':'figure','kind':m[1],'items':its,'caption':''}
                if m[1]=='math':
                    for i,o in enumerate(['','−','−','=']) if len(its)==4 else enumerate(['','−','=']):
                        if o: its[i]['title']=o+' '+its[i]['title']
                sc['blocks'].append(b)
            elif k=='ops':
                its=sc['blocks'][0]['items']
                for i,o in enumerate(r.split()): its[i+1]['title']=o+' '+re.sub(r'^[−=] ','',its[i+1]['title'])
            elif k=='li':
                if not sc['blocks'] or sc['blocks'][-1]['type']!='list': sc['blocks'].append({'type':'list','items':[]})
                sc['blocks'][-1]['items'].append(r)
            elif k=='card':
                if not sc['blocks'] or sc['blocks'][-1]['type']!='cards': sc['blocks'].append({'type':'cards','items':[]})
                a,_,b=r.partition(' | ');sc['blocks'][-1]['items'].append({'title':a,'text':b})
            elif k=='cap':
                b=sc['blocks'][-1]
                if b['type']=='figure': b['caption']=r
                else: sc['blocks'].append({'type':'callout','text':r})
            else: raise SystemExit('? '+ln)
    return out
if __name__=='__main__':
    V=load();json.dump(V,open('v.json','w'),ensure_ascii=False)
    for v in V:
        w=sum(len(s.split()) for c in v['scenes'] for s in c['say']);print(v['path'],len(v['scenes']),w,'words ~%.1f min'%(w/160))
        for c in v['scenes']:
            u=sum(len(b.get('items',[1])) + (1 if b.get('caption') else 0) for b in c['blocks']);n=len(c['say'])
            if c['blocks'] and n not in(u,u+1,1): print('   beats',c['title'],'units',u,'say',n)
