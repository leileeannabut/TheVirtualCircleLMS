const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['January 1',"It's the first",130],['Birthday cards: SENT',"And the computer's",72],['41 of them',"It's sent",120,Y,'pop']]),
h2:T.mail(C.deep,'Walter Ashby','Thank you for the card!',[['It’s [so kind] of you.','Thank you'],['It isn’t my [birthday].',"It isn't"]]),
h3:T.who(C.bad,M('worried'),[['“CONGRATULATIONS!”',"It says, congrat",74],['“You’re 126!”',"You're a hundred",120,Y],['He’s a DENTIST',"He's a",90]]),
guess:T.guess('Why January 1?',[['bolt','The computer’s broken','Is the computer'],['lock','Somebody hacked it','Has somebody'],['q','Somebody made them UP','Or did']]),
c1:T.talk(C.blue,A('tomc','worried',{arm:'phone'}),[['Tom','Have we been HACKED?','Have we'],['Mia','There are no strangers.','There are no'],['Mia','Only people who work here. Or DID.','Only people']],{z:78}),
c2:T.sheet(C.deep,'New client',['The box','What’s in it'],[['Name','A pretend one'],['Phone','555-0100'],['Birthday','★ REQUIRED']],{marks:[[0,1,'Name.'],[1,1,'Phone.'],[2,1,"There's a red",R]]}),
c3:T.steps(C.blue,'Which one?',[['Client list',"There's client list."],['Client list FINAL',"There's client list, final"],['FINAL final 2 (USE THIS ONE)',"There's final"],['It’s SOUP',"That one's"]]),
c4:T.mail(C.deep,'Walter Ashby','Lovely card!',[['But it isn’t my [birthday].','But it'],['That’s from [LAST] January',"That's from"],['There are [63] of them','There are sixty']]),
c5:T.talk(C.blue,A('bernard','happy',{arm:'phone'}),[['Mia','How do we KNOW that it’s right?','How do we'],['Bernard','You don’t. Not from ONE.',"You don't"],['Bernard','So I’ll call them, and ASK.','So he calls']],{z:78}),
end:T.who(C.bad,M('worried'),[['Mrs. Osei signs on TUESDAY','Missus Osei',64],['How OLD is she?','And her price',90,Y]]),
turn:T.turn(5,'Find the five','Who <em>typed</em> it?','And then,')};
