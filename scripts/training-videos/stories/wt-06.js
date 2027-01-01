const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bram',mood:m,...x}),V=(m,x={})=>({who:'sveta',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x}),L=(m,x={})=>({who:'mrlund',mood:m,...x});
module.exports={
h1:T.who(C.blue,L('happy'),[['2 cakes, please','Mr. Lund wants',90],['Hmm…','And then',90],['And ONE more!',"I'll have",90,Y,'pop']]),
h2:T.big(C.day,[['A van comes','And a van',100],['A BIG van',"It's a big",130],['21 CAKES','There are twenty',200,R,'pop']]),
h3:T.who(C.bad,M('worried'),[['It works for Sveta','The button',78],['It works for Coco','It works for Coco',78],['So WHY 21?','So why',110,Y]]),
guess:T.guess('Why did he get 21?',[['who','He typed it wrong','Did he type'],['file','The bakery read it wrong','Did the bakery'],['warn','The button did something strange','Or did']]),
c1:T.talk(C.blue,B('worried',{arm:'phone'}),[['Bram','We have to update the JAVA!','We have'],['Bram','My cousin sent me a LINK.','My cousin'],['Mia','DON’T click it.',"Don't click"]],{z:72}),
c2:T.who(C.deep,M('calm'),[['Press… 1','Mia presses',96],['Press… 1','She does',96],['14 times','Fourteen',96,Y],['“It WORKS.”','It works, she',80,'','pop']]),
c3:T.who(C.blue,V('worried'),[['Something red?',"If it's broken",84],['Nothing red.',"There's nothing",84,G],['It thinks it’s RIGHT','It thinks',76,Y]]),
c4:T.talk(C.deep,V('worried'),[['Mia','What’s IN the box?',"What's in"],['Sveta','A 2.','A two'],['Sveta','…','And then she']],{z:88}),
c5:T.talk(C.blue,K('calm',{arm:'phone'}),[['Mia','Didn’t you think it was a LOT?',"Didn't you"],['Coco','I did.','I did'],['Coco','I thought, good for HIM.','I thought']],{z:74}),
end:T.who(C.bad,L('worried'),[['He asked for THREE','He asked',82],['18 cakes left','And there are',104,Y,'pop']]),
turn:T.turn(5,'Find the five','What did he do that <em>nobody else</em> did?','And then ask')};
