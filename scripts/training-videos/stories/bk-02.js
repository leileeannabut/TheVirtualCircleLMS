const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('sam','happy'),[['This is Sam','This is',100],['They sing to the ROSES','They sing',72,Y],['And work at the till','And they work',76]]),
h2:T.big(C.deep,[['The bank ≠ the books','The bank says',96],['$90',"It's ninety",240,Y,'pop'],['EXACTLY','Exactly',100]]),
h3:T.who(C.bad,A('sam','worried'),[['Nobody says anything','Nobody says',76],['Lila counts the drawer',"Lila's started",72],['Sam’s stopped SINGING',"Sam's stopped",72,Y]]),
guess:T.guess('Where’s the $90?',[['who','Somebody took it','Did somebody'],['house','The bank’s mistake','Has the bank'],['q','It was never there','Or was']]),
c1:T.talk(C.blue,M('happy'),[['Mia','My page is so TIDY!','My page'],['Her mother','So’s your aunt’s HOUSE.',"So's your"],['Her mother','You’ve seen the CUPBOARD.',"You've seen"]],{z:86}),
c2:T.talk(C.deep,A('lila','calm',{arm:'phone'}),[['Mia','The plumber hasn’t cashed his check.','The plumber'],['Mia','Is he all RIGHT?','Is he'],['Lila','He keeps them in his VAN.','He keeps']],{z:80}),
c3:T.steps(C.blue,'10:30 PM',[['A rose','She checks a rose'],['The rent','She checks the rent'],['The SAME rose','She checks the same'],['Tea. Then from the TOP','She makes']]),
c4:T.who(C.deep,M('worried'),[['A $15 fee',"There's a fee",100],['$2!',"There's two",130],['Still $90',"It's still",110,Y]]),
c5:T.who(C.black,M('worried'),[['“Adjust: $90.00”',"There's a button",84],['One click','One click',96],['It makes it SAM',"It's a button that",92,Y]]),
end:T.who(C.bad,A('lila','worried'),[['Sam, 9:00 AM',"Lila's going",104],['On her HAND',"She's written",96,Y]]),
turn:T.turn(5,'Find the five','Divide it by <em>nine</em>.','And then divide')};
