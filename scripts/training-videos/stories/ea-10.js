const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['Something NEW',"There's something",100],['2:00 AM','It went',110],['40,000 ♥','And forty',120,Y,'pop']]),
h2:T.steps(C.deep,'It’s about…',[['A dog',"It's about a dog"],['A shop. With a BUCKET',"It's about a shop"],['And there’s a spelling mistake',"And there's a spelling"]]),
h3:T.talk(C.bad,A('mchen','worried'),[['Somebody','I’m crying on a BUS.',"I'm crying"],['Maria','It wasn’t ME.','And Maria says'],['Her ears','(very red)','And her ears']],{z:104}),
guess:T.guess('Who wrote it?',[['ai','A computer','Was it a computer'],['who','Bernard. He was THERE','Was it Bernard'],['q','Maria','Or was']]),
c1:T.talk(C.blue,M('calm'),[['The team','It wasn’t us. We’d have used the FONT.',"It wasn't us"],['Mia','Let me look.','So Mia'],['The log','Posted from a PHONE.','It was posted']],{z:90}),
c2:T.who(C.deep,A('mchen','happy'),[['“Dynamic”?','The guide',110],['Never. Not ONCE',"Mia's never",84],['“For heaven’s SAKE.”','She says',80,Y,'pop']]),
c3:T.talk(C.blue,A('bernard','happy',{arm:'phone'}),[['Somebody','My dad had a shop, too.','My dad'],['Somebody','We had the SAME bucket!','We had'],['Bernard','They’re reading about THEMSELVES.',"They're not"]],{z:74}),
c4:T.sheet(C.deep,'The plan',['Day','Post'],[['Monday','Inspirational quote'],['Tuesday','Leadership tip'],['(in blue pen)','Something REAL??']],{marks:[[0,1,'Inspirational'],[1,1,'Leadership'],[2,1,'Something real',R]]}),
c5:T.talk(C.blue,A('tomc','happy',{arm:'phone'}),[['Tom','Three new clients TODAY!','Three new'],['Tom','How did you hear about us?','How did'],['All three','The BUCKET.','They all']],{z:100}),
end:T.who(C.bad,M('worried'),[['“Take it DOWN”','The team',100],['“There’s a DOG in it”',"There's a dog",76,Y]]),
turn:T.turn(5,'Find the five','Look at her <em>ears</em>.','And then,')};
