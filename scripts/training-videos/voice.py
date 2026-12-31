import json,re,sys,os,hashlib,soundfile as sf,numpy as np,onnxruntime as ort
sys.path.insert(0,'.')
from kokoro_onnx import Kokoro
part,of=int(sys.argv[1]),int(sys.argv[2])
so=ort.SessionOptions();so.intra_op_num_threads=1
k=Kokoro.from_session(ort.InferenceSession('models/kokoro-v1.0.onnx',so,providers=['CPUExecutionProvider']),'models/voices-v1.0.bin')
SAY=[(r'\bHIPAA\b','hippa'),(r'\bVAult\b','the vault'),(r'\bin the vault\b','in the vault'),(r'\bERISA\b','eh-rissa'),(r'\bTRICARE\b','try-care'),(r'\bLawmatics\b','law-matics'),(r'\bClio\b','Clee-oh'),(r'\bVAs\b','V A\'s'),(r'\bMED\b','med'),(r'\bVA\b','V eigh'),(r'\bUM\b','U M'),(r'\bPDF\b','P D F'),(r'\bMRI\b','M R I')]
lines=sorted({s for v in json.load(open('v.json')) for c in v['scenes'] for s in c['say']})
for i,s in enumerate(lines):
    if i%of!=part: continue
    f='wav/'+hashlib.md5(s.encode()).hexdigest()[:16]+'.wav'
    if os.path.exists(f): continue
    t=s
    for a,b in SAY: t=re.sub(a,b,t)
    a,r=k.create(t,voice='af_heart',speed=0.96,lang='en-us');sf.write(f+'.tmp.wav',a,r);os.replace(f+'.tmp.wav',f)
print('done',part)
