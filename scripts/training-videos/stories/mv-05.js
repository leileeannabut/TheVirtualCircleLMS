const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'pam',mood:m,...x}),W=(m,x={})=>({who:'walt',mood:m,...x}),S=(m,x={})=>({who:'drsosa',mood:m,...x});
module.exports={
h1:T.who(C.blue,W('happy'),[['10 minutes early',"Walt's ten",84],['His GOOD jacket',"He's got his card",80],['They send him HOME','And they send',80,Y]]),
h2:T.steps(C.deep,'Walt’s morning',[['The right day',"It's the right day"],['The right place',"It's the right place"],['His plan said yes','And his plan']]),
h3:T.talk(C.bad,W('worried',{arm:'phone'}),[['Walt','She asked me ONE question.','She asked'],['Walt','I don’t know what I did WRONG.','I don']],{z:84}),
guess:T.guess('What did she ask him?',[['house','“Are you in the right building?”','Are you in'],['clock','“Have you eaten today?”','Have you eaten'],['pay','“Has your plan approved this?”','Or has your']]),
c1:T.talk(C.bad,M('worried',{arm:'phone'}),[['A caller','My chest’s a bit tight.','My chest'],['A caller','Is there anything on FRIDAY?','Is there'],['Mia','Call 911, please. NOW.','Call nine']],{z:74}),
c2:T.cards(C.blue,'Two kinds of yes',[['who','The doctor','Says: he needs it',"The doctor's said"],['pay','The plan','Says: we agree','Now Mia asks']]),
c3:T.who(C.deep,A('worried'),[['The WRONG knee','Pam once',92],['A beautiful picture','It was a',72],['Read it from the PAPER','So she reads',72,Y]]),
c4:T.cards(C.black,'Start at the end',[['form','1. The test','August 13','And the test'],['file','2. The results','A few days','So the results'],['cal','3. The visit','August 20',"She'll see"]]),
c5:T.who(C.deep,M('calm'),[['The order has TWO lines',"The order's got",78],['She’s read the first one',"Mia's read",70],['And then the phone rang','And then',70,Y]]),
end:T.who(C.bad,W('worried'),[['He did everything','So Walt did',84],['What did NOBODY tell him?','What did nobody',80,Y]]),
turn:T.turn(5,'Find the five','What’s on the <em>last</em> line?','And then ask')};
