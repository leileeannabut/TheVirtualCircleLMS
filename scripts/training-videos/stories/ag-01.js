const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'dina',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('happy'),[['This is Dana','This is',100],['A cleaning company',"She's got",72],['1 new AI agent','And last night',84,Y]]),
h2:T.who(C.deep,V('happy',{arm:'phone'}),[['0 emails','This morning',140,Y,'pop'],['It’s BEAUTIFUL!',"It's beautiful",84]]),
h3:T.who(C.bad,V('worried',{arm:'phone'}),[['A man in the street','And at five',76],['No SHOES',"He's got",120,Y,'pop'],['Shouting',"And he's",84]]),
guess:T.guess('What went wrong?',[['warn','It broke in the night','Did it break'],['star','It did what she asked','Did it do'],['key','Somebody got in','Or did']]),
c1:T.who(C.blue,V('happy'),[['Old AI: words','The old kind',80],['An agent: HANDS',"This one's",96,Y,'pop'],['And Dana went to bed','And Dana',68]]),
c2:T.steps(C.deep,'The agent’s diary',[['Pick one. Move it.','Pick one'],['Pick one. Move it.','Move it. Pick'],['Moved WHERE?','Moved where']]),
c3:T.talk(C.bad,V('worried',{arm:'phone'}),[['Mr. Cole','I wrote to you on Sunday night.','I wrote'],['Mr. Cole','TWICE!','Twice'],['Dana','There’s nothing here…',"There's nothing"]],{z:78}),
c4:T.talk(C.blue,A('happy',{arm:'phone'}),[['Grace','You let him sweep.','You let'],['Grace','Then you let him sell.','Then you'],['Grace','The SAFE’S at Christmas.',"The safe's"]],{z:80}),
c5:T.talk(C.deep,V('worried'),[['Dana','What do I say? The AI did it?','What do'],['Mia','You wouldn’t say, the BROOM did it.','You wouldn']],{z:80}),
end:T.who(C.bad,M('worried'),[['41 emails','There were',130],['Nobody deleted them','Nobody deleted',72],['So WHERE are they?','So where',84,Y]]),
turn:T.turn(5,'Find the five','What did she <em>say</em> to it?','And then ask')};
