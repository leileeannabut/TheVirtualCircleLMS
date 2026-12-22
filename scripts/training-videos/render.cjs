// node render.cjs <part> <of>: screenshots of each beat → frames, wav lines → one track, ffmpeg → mp4 + jpg + vtt
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const D=path.resolve('../..'),V=JSON.parse(fs.readFileSync('v.json')),[part,of]=[+process.argv[2],+process.argv[3]],only=process.argv[4];
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const wav=(s)=>'wav/'+crypto.createHash('md5').update(s).digest('hex').slice(0,16)+'.wav';
const pcm=(f)=>{const b=fs.readFileSync(f);let o=12;while(b.toString('ascii',o,o+4)!=='data')o+=8+b.readUInt32LE(o+4);return b.subarray(o+8,o+8+b.readUInt32LE(o+4))};
const RATE=24000,FPS=12,sil=(s)=>Buffer.alloc(Math.round(s*RATE)*2);
const ts=(t)=>new Date(Math.round(t*1000)).toISOString().slice(11,23);
(async()=>{const b=await chromium.launch(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}}:{});
for(let n=0;n<V.length;n++){const v=V[n];if(only?!v.path.includes(only):n%of!==part)continue;
 const name=v.path.split('/')[1],dir='fr/'+name;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});fs.mkdirSync('out',{recursive:true});
 const deck={title:v.title,course:'The Virtual Circle',slides:v.scenes.map((c)=>c.cover?{layout:'cover',kicker:'Training video',title:v.title,subtitle:v.sub,blocks:[]}:{title:c.title,kicker:v.title,blocks:c.blocks})};
 const p=await b.newPage({viewport:{width:1280,height:720}});
 await p.route('**/*',(r)=>{const u=new URL(r.request().url());if(u.hostname==='x.test'){if(u.pathname.startsWith('/decks/data/'))return r.fulfill({contentType:'application/json',body:JSON.stringify(deck)});const f=D+u.pathname;if(/^\/(api|chat-widget|pwa)/.test(u.pathname)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({contentType:T[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})}
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return r.continue();return r.abort()});
 let tl=[],aud=[],t=0,cues=[],k=0;
 for(let i=0;i<v.scenes.length;i++){const c=v.scenes[i];
  await p.goto(`http://x.test/decks/deck.html?d=v&s=${i+1}`);await p.waitForSelector('#dk-stage .sl');
  await p.addStyleTag({content:'.dk-bar,.dk-foot,.dk-notes,#qc,[class^="qc"],.dk-resume,.dk-toast{display:none!important}.dk-app{display:block!important}.dk-stage-wrap{position:fixed!important;inset:0!important;height:720px!important;width:1280px!important;padding:0!important;margin:0!important;background:none!important}.sl-list{gap:30px!important}.sl-list li{font-size:54px!important;line-height:1.3!important;padding-left:66px!important}.sl-list li::before{width:24px!important;height:24px!important}*{animation:none!important;transition:none!important}.sl-foot span:last-child,.sl-num{visibility:hidden}'});
  await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>{window.dispatchEvent(new Event('resize'))});
  const over=await p.evaluate(()=>{const b=document.querySelector('#dk-stage [data-body]');return b&&(b.scrollHeight-b.clientHeight)});if(over>4)console.log('OVERFLOW',name,c.title,over);
  const units=await p.evaluate(()=>{const b=document.querySelector('#dk-stage [data-body]');if(!b)return 0;const u=[];b.querySelectorAll('.fg-b,figcaption,.sl-list li,.sl-card,.sl-callout,.sl-p').forEach((e)=>{if(e.matches('.fg-b li'))return;u.push(e);const q=e.previousElementSibling;if(q&&q.classList.contains('fg-op'))q.dataset.with=u.length-1});u.forEach((e,j)=>e.dataset.u=j);return u.length});
  const say=c.say,N=say.length,first=N===1?units:N>units?0:1,seen=(j)=>N===1?units:Math.min(units,j+first);
  const paint=(done,next,o)=>p.evaluate(([d,x,o])=>document.querySelectorAll('[data-u],[data-with]').forEach((e)=>{const j=+(e.dataset.u??e.dataset.with);e.style.opacity=j<d?1:j<x?o:0}),[done,next,o]);
  const shot=async()=>{const f=`${dir}/${String(k++).padStart(4,'0')}.png`;await p.screenshot({path:f});return path.basename(f)};
  for(let j=0;j<N;j++){const a=j?seen(j-1):0,z=seen(j),body=pcm(wav(say[j])),pad=(j===N-1?.75:.3),lead=j?0:.35;
   const dur=Math.ceil((lead+body.length/2/RATE+pad)*FPS)/FPS;let left=dur;
   if(z>a&&j)for(const o of [.35,.7]){await paint(a,z,o);tl.push([await shot(),1/FPS]);left-=1/FPS}
   await paint(z,z,1);tl.push([await shot(),left]);
   const tail=dur-lead-body.length/2/RATE;aud.push(sil(lead),body,sil(tail));
   // captions: two lines at most, split at sentences then commas
   const parts=[];(say[j].match(/[^.?!]+[.?!]+["”]?|[^.?!]+$/g)||[say[j]]).map((x)=>x.trim()).forEach((x)=>{while(x.length>84){let c=x.lastIndexOf(', ',84)+1;if(c<20)c=x.lastIndexOf(' ',80);parts.push(x.slice(0,c).trim());x=x.slice(c).trim()}const l=parts[parts.length-1];if(l&&l.fresh);parts.push(x)});
   const tot=parts.reduce((s,x)=>s+x.length+6,0);let q=t+lead;parts.forEach((x)=>{const d=body.length/2/RATE*(x.length+6)/tot;cues.push([q,q+d,x]);q+=d});
   t+=dur}
 }
 await p.close();
 fs.writeFileSync(dir+'/l.txt',tl.map(([f,d])=>`file '${f}'\nduration ${d.toFixed(5)}`).join('\n')+`\nfile '${tl[tl.length-1][0]}'\n`);
 fs.writeFileSync(dir+'/a.pcm',Buffer.concat(aud));
 cp.execFileSync('ffmpeg',['-v','error','-y','-f','concat','-i',dir+'/l.txt','-f','s16le','-ar',''+RATE,'-ac','1','-i',dir+'/a.pcm','-vf',`fps=${FPS},format=yuv420p`,'-c:v','libx264','-tune','stillimage','-crf','24','-preset','medium','-threads','2','-g','60','-c:a','aac','-b:a','64k','-ar','44100','-af','loudnorm=I=-17:TP=-2','-t',t.toFixed(3),'-movflags','+faststart',`out/${name}.mp4`]);
 cp.execFileSync('ffmpeg',['-v','error','-y','-i',dir+'/0000.png','-q:v','4',`out/${name}.jpg`]);
 fs.writeFileSync(`out/${name}.vtt`,'WEBVTT\n\n'+cues.map(([a,z,x])=>`${ts(a)} --> ${ts(z)}\n${x}\n`).join('\n'));
 // contact sheet: the last picture of each scene, for a look by eye
 console.log(name,(t/60).toFixed(2)+' min',(fs.statSync(`out/${name}.mp4`).size/1e6).toFixed(2)+' MB',k+' frames');
}await b.close()})();
