const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'hattie',mood:m,...x}),V=(m,x={})=>({who:'viggo',mood:m,...x}),O=(m,x={})=>({who:'odalys',mood:m,...x});
module.exports={
h1:T.big(C.day,[['Saturday',"It's Saturday",110],['60 white chairs','There are sixty',150],['And NOBODY on them','And there',110,R]]),
h2:T.sheet(C.deep,'The new system',['Event','Chairs','Status'],[['Saturday wedding, the long field','60','Canceled, Fri 3:12 PM']],{marks:[[0,2,'It says, canceled',Y]]}),
h3:T.who(C.bad,H('worried',{arm:'phone'}),[['Thursday was PERFECT','They moved',78],['So WHO sent the chairs?','So who',80,Y]]),
guess:T.guess('Who sent the chairs?',[['file','The system didn’t save it','Did the new'],['house','The driver got lost','Did the driver'],['form','There were two lists','Or were']]),
c1:T.sheet(C.blue,'Viggo’s sheet',['Item','How many'],[['White chair','150'],['White chairs','150'],['Chair (white!!)','300']],{marks:[[0,0,'White chair. ',Y],[1,0,'White chairs',Y],[2,0,'Chair, white',Y]]}),
c2:T.talk(C.deep,V('happy'),[['Viggo','I’ll give you my BEST ten!',"I'll give"],['Mia','No.','No, says'],['Mia','Give me the ten you’re ASHAMED of.','Give me']],{z:76}),
c3:T.big(C.black,[['Complete!','The screen',90,G],['412 in','Four hundred and twelve',150],['409 out','Four hundred and nine',150,Y]]),
c4:T.talk(C.blue,H('calm'),[['Hattie','It won’t go wrong.','It won'],['Mia','…','Mia waits'],['Hattie','And what if it DOES?','And what']],{z:88}),
c5:T.who(C.deep,V('happy'),[['There’s CAKE',"Everybody's here",96],['“Is this everybody?”','Is this',76],['2 pieces left','There are two',84,Y]]),
end:T.who(C.bad,H('worried'),[['The system was right','The new system',74],['The driver was on time','The driver was',74],['And the chairs are still there','And the chairs',70,Y]]),
turn:T.turn(5,'Find the five','Who didn’t get any <em>cake?</em>','And then ask')};
