# join.py <name> <out folder> <file name>: pictures + sound + captions + first picture
import json,subprocess as sp,sys,os
from concurrent.futures import ThreadPoolExecutor as X
n,out,name=sys.argv[1:4];pl=f'plan-{n}.json';L=json.load(open(pl));sd=f'seg/{n}';os.makedirs(sd,exist_ok=True);os.makedirs(out,exist_ok=True)
for i,e in enumerate(L):assert len(os.listdir(f'fr/{n}/{i}'))==e['n'],(i,e['key'])
from PIL import Image
for i,e in enumerate(L):
    
    for q in (.15,.45,.8):
        r=Image.open(f"fr/{n}/{i}/{int(e['n']*q):05}.jpg").convert('L').resize((96,54)).getextrema();assert r[1]-r[0]>40,('blank scene',i,e['key'],q)
def enc(i):sp.run(f'ffmpeg -y -v error -framerate 25 -i fr/{n}/{i}/%05d.jpg -c:v libx264 -preset slow -crf 23 -threads 1 -vf scale=1280:720:out_color_matrix=bt709:out_range=tv,format=yuv420p {sd}/{i}.mp4'.split(),check=True)
list(X(4).map(enc,range(len(L))));open(f'{sd}/list.txt','w').write(''.join(f"file '{i}.mp4'\n" for i in range(len(L))))
sp.run(['python3','audio.py',pl,f'{n}.wav'],check=True)
o=f'{out}/{name}';sp.run(['ffmpeg','-y','-v','error','-f','concat','-i',f'{sd}/list.txt','-i',f'{n}.wav','-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-15:TP=-1.5:LRA=9','-ar','48000','-ac','2','-c:a','aac','-b:a','128k','-movflags','+faststart',o+'.mp4'],check=True)
sp.run(['python3','caps.py',pl,o+'.vtt'],check=True);sp.run(['ffmpeg','-y','-v','error','-ss',sys.argv[4] if len(sys.argv)>4 else str(L[0]['voice']*.9),'-i',o+'.mp4','-frames:v','1','-q:v','4',o+'.jpg'],check=True);sp.run(['ls','-la',out])
