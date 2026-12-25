# voice.py part of script... : one wav for every line. "V A" is said letter by letter
import re,sys,os,hashlib,soundfile as sf,onnxruntime as ort
from kokoro_onnx import Kokoro
part,of=int(sys.argv[1]),int(sys.argv[2]);so=ort.SessionOptions();so.intra_op_num_threads=1
T='models/';k=Kokoro.from_session(ort.InferenceSession(T+'kokoro-v1.0.onnx',so,providers=['CPUExecutionProvider']),T+'voices-v1.0.bin')
L=[re.sub(r'\{\w+\}','',l.strip().split('|',1)[1]) for f in sys.argv[3:] for l in open(f) if '|' in l and l[0]!='#']
for i,s in enumerate(L):
    f='wav/'+hashlib.md5(s.encode()).hexdigest()[:16]+'.wav'
    if i%of!=part or os.path.exists(f):continue
    a,r=k.create(re.sub(r'\bV A\b','V eigh',s),voice='af_heart',speed=0.96,lang='en-us');sf.write(f,a,r)
