# audio.py plan out: soft original music under the voice, small sounds on chapter cards and reveals
import json,sys,wave,numpy as np
L=json.load(open(sys.argv[1]));SR=24000;D=L[-1]['at']+L[-1]['n']/25;N=int(D*SR)+SR;v=np.zeros(N,np.float32);mu=np.zeros(N,np.float32);fx=np.zeros(N,np.float32)
def add(b,x,t,g=1):
    a=int(t*SR);x=x[:max(0,len(b)-a)];b[a:a+len(x)]+=x*g
for e in L:
    if e.get('wav'):w=wave.open(e['wav']);add(v,np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768.,e['at']+.1)
hz=lambda m:440*2**((m-69)/12)
def note(m,l,kind):
    t=np.arange(int(l*SR))/SR;f=hz(m)
    if kind=='pad':return sum(np.sin(2*np.pi*f*d*t) for d in(1,1.004,.5))*np.minimum(1,t/.7)*np.minimum(1,(l-t)/.9)*.12
    if kind=='bass':return np.sin(2*np.pi*f*t)*np.exp(-t*2.2)*np.minimum(1,t/.01)*.5
    return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)*np.exp(-t*8))*np.exp(-t*4.5)*np.minimum(1,t/.004)*.24
CH={'calm':[[57,60,64],[53,57,60],[48,55,64],[55,59,62]],'tense':[[57,60,64],[57,60,65],[52,59,62],[52,56,62]],'up':[[48,55,64],[55,59,62],[57,60,64],[53,57,60]]}
at={e['key']:e['at'] for e in L};mood=lambda t:'tense' if any(at.get(a,1e9)<=t<at.get(b,1e9) for a,b in(('h1','h2'),('dark','guess'),('c3','reveal'),('again','send'))) else 'up' if t>=at.get('calm',1e9) else 'calm'
B=60/92;t=0;b=0;rng=np.random.default_rng(4)
while t<D-1:
    c=CH[mood(t)][b%4];ten=mood(t)=='tense'
    for m in c:add(mu,note(m,4*B+.8,'pad'),t)
    for q in((0,) if ten else(0,2)):add(mu,note(c[0]-12,1.4,'bass'),t+q*B)
    if not ten:
        for q in range(8):
            if rng.random()<.72:add(mu,note(c[[0,1,2,1][q%4]]+12,1.,'pl'),t+q*B/2,.8+.2*(q%2==0))
    t+=4*B;b+=1
E=np.convolve(np.abs(v[::240]),np.ones(30)/30,'same');duck=np.repeat(1-.5*np.clip(E/.04,0,1),240)[:N];duck=np.pad(duck,(0,N-len(duck)),mode='edge')
def seq(ms,t,g):
    for i,m in enumerate(ms):add(fx,note(m,1.3,'pl'),t+i*.09,g)
for e in L:
    k=e['key'];d=e['voice']
    if k[:2]=='ch':seq([60,64,67,72],e['at'],.5)
    if k=='guess':
        for i in range(3):add(fx,note(84,.2,'pl'),e['at']+d+.1+i,.6)
    for key,q,ms in(('reveal',.72,[67,72,76,79]),('dark',.13,[40,39]),('again',.72,[40,39]),('fired',.3,[52,51]),('c3',.27,[79,84]),('c3',.48,[79,84]),('send',.22,[79,84]),('send',.38,[79,84]),('send',.54,[79,84]),('send',.73,[79,84,88]),('calm',.76,[72,76,79,84])):
        if k==key:seq(ms,e['at']+q*d,.5)
fade=np.clip((D-np.arange(N)/SR)/2.5,0,1);y=v*.95+(mu*duck*.17+fx*.32)*fade;y=y[:int(D*SR)];y/=max(1,abs(y).max()/.95)
w=wave.open(sys.argv[2],'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32000).astype(np.int16).tobytes());print(round(D,2))
