const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),O=(m,x={})=>({who:'leo',mood:m,...x}),B=(m,x={})=>({who:'poppy',mood:m,...x});
module.exports={
h1:T.who(C.blue,O('happy'),[['Leo’s bakery',"It's Leo",100],['5:02 AM',"It's two",150,Y,'pop']]),
h2:T.who(C.deep,B('calm'),[['A little girl','And behind',100],['She’s on a BOX',"She's standing",84],['Her eyes are closed',"She's got",72,Y]]),
h3:T.talk(C.bad,O('worried',{arm:'phone'}),[['','What’s harder at home now?',"What's harder"],['Leo','Nothing.','Nothing, says'],['Leo','Nothing’s CHANGED.',"Nothing's changed"]],{z:70}),
guess:T.guess('Why’s she there?',[['house','Nobody’s at home','Is there'],['heart','She loves baking','Does she'],['q','She’s working','Or is she']]),
c1:T.talk(C.blue,D('calm'),[['Dana','It’s a knock on the door.',"A demand's"],['Dana','You don’t KICK it.',"You don't"],['Dana','You knock.','You knock']],{z:74}),
c2:T.cards(P,'Four doors',[['who','He’s got insurance','','Grace draws'],['no','He hasn’t','',0.18],['cash','Not enough','',0.3],['q','A GRAPE','','And behind']]),
c3:T.steps(C.deep,'Section 6: who’s the client?',[['Leo Marsh, 41, a baker','Leo Marsh'],['One daughter','One daughter'],['She’s NINE',"And she's"]]),
c4:T.talk(C.black,M('calm',{arm:'phone'}),[['','(1… 2… 3… 4… 5)','Mia counts'],['','Who wakes up FIRST in your house?','Leo, who'],['Leo','…She does.','She does']],{z:66}),
c5:T.talk(C.blue,D('happy'),[['Dana','Read it to me.','Read it'],['Dana','If you’re SHOUTING by the end,',"If you're"],['Dana','we’ve written it wrong.',"we've written"]],{z:66}),
end:T.who(C.bad,M('worried'),[['16 sections','There are',100],['15 are finished','Fifteen',84],['Section 9: empty',"Section nine",84,Y,'pop']]),
turn:T.turn(5,'Find the five','What does she do with her <em>eyes closed</em>?','And then ask')};
