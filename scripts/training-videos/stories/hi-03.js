const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),I=(m,x={})=>({who:'nina',mood:m,...x}),E=(m,x={})=>({who:'tess',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('calm'),[['Nina’s list','This is',110],['9 lines','There are nine',84],['8 make sense','Eight of',84,Y]]),
h2:T.who(C.bad,M('worried'),[['Line 9','Line nine',90],['HEARING AID','Hearing aid',110,Y,'pop'],['$1,140','One thousand',100]]),
h3:T.who(C.deep,I('happy'),[['She teaches the violin','But Nina',72],['She can hear a wrong note','She can hear',62],['through a WALL','through a wall',90,Y,'pop']]),
guess:T.guess('Whose hearing aid is it?',[['heart','Nina’s','Is it Nina'],['form','A typing mistake','Is it a'],['q','Somebody else’s','Or is']]),
c1:T.talk(C.blue,A('happy'),[['','Can I start with step 6?','Can I'],['Grace','You can, dear.','You can'],['Grace','But you won’t get a CAKE.','But you']],{z:66}),
c2:T.cards(P,'',[['form','“N COLE”','on the card','The card'],['form','“Nina Cole”','what Mia types','Mia types'],['no','Stop!','','And then']]),
c3:T.steps(C.deep,'Four letters',[['Hello.','Hello'],['We promise.','We promise'],['You forgot one.','You forgot'],['That isn’t OURS.','And, that']]),
c4:T.sheet(C.black,'Halden Recovery',['Line','Service','No.'],[['7','X-ray','03'],['8','Therapy','03'],['9','Hearing aid','01']],{marks:[[0,2,'Zero three',Y],[1,2,0.72,Y],[2,2,'Zero one',R]]}),
c5:T.talk(C.blue,E('happy',{arm:'phone'}),[['','Is it FINAL?','Is it final'],['Tess','It’s final TODAY.',"It's final"],['Tess','Ask me for the letter.','Ask me']],{z:72}),
ring:T.talk(C.bad,I('calm',{arm:'phone'}),[['Nina','Did you find out about the hearing aid?','Did you']],{z:72}),
turn:T.turn(5,'Find the five','Who’s <em>01</em>?','And then ask')};
