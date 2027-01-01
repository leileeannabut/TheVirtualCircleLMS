import re,sys,os,hashlib,soundfile as sf,onnxruntime as ort
from kokoro_onnx import Kokoro
part,of=int(sys.argv[1]),int(sys.argv[2]); so=ort.SessionOptions();so.intra_op_num_threads=1
T='../models/'
k=Kokoro.from_session(ort.InferenceSession(T+'kokoro-v1.0.onnx',so,providers=['CPUExecutionProvider']),T+'voices-v1.0.bin')
L=[l.strip().split('|',1)[1] for l in open('script.txt') if '|' in l]
for i,s in enumerate(L):
    f='wav/'+hashlib.md5(s.encode()).hexdigest()[:16]+'.wav'
    if i%of!=part or os.path.exists(f): continue
    t=re.sub(r'\bVAs\b',"V A's",re.sub(r'\bVA\b','V eigh',s)).replace('Zapier','Zappier').replace('Airbnb','Air B and B'); a,r=k.create(t,voice='af_heart',speed=0.98,lang='en-us'); sf.write(f,a,r)
