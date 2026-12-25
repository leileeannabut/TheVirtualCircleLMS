const {T,C,N,Y,P,G,R}=require('./kit.js');const J=(m,x={})=>({who:'joan',mood:m,...x});
module.exports={
h1:T.who(C.day,J('happy',{arm:'wave'}),[['Joan','Joan is',110],['She laughs','She laughs',62],['She says please','She says',62],['20 hours a week','She hired',84,P]],{tag:'Florida · Monday, 9:00 AM'}),
h2:T.big(C.black,[['Agreed: 20 hours','Six weeks',90],['Real: 41','forty-one',220,Y,'pop'],['Same money','For the same',90,'#ff9b8a']]),
h3:T.cards(N,'Who did something wrong?',[['no','Joan?','No','Joan didn'],['no','Mia?','No','Mia didn'],['q','So how?','','So how']]),
small:T.chat(C.deep,'',[['Joan','Could you also post my new house on Instagram?','Could you also'],['Joan','Could you send a few thank-you cards?','Could you send'],['Joan','Could you book my flight?','Could you book'],['Joan','It’s just one small thing!','It\'s just']],{z:54}),
yes:T.who(C.black,{who:'mia',mood:'worried'},[['Yes!','said yes',76],['Of course!','Of course',76],['No problem!','No problem',76],['2:10 AM','ten past',150,Y,'pop']],{tag:'Sunday'}),
guess:T.guess('Who added the hours?',[['who','Joan. She asked.','Joan,'],['heart','Mia. She never said no.','Mia,'],['q','Nobody','Or nobody']]),
c1:T.cards(P,'Five friendly lines',[['clock','Hours','','Hours.'],['table','Tasks','','Tasks.'],['talk','Reply times','','Reply']]),
c2:T.steps(C.deep,'Silence looks like free time',[['What’s done',"What's done"],['What’s next',"What's next"],['What you need','And what']]),
c3:T.cards(C.bad,'Two numbers, the wrong way round',[['mail','114','what Mia sent','She sent','Wrong',R,'She sent'],['house','141','the real house','The house','She told Joan first',G,'So she told']]),
c4:T.cards(P,'Where are the steps?',[['q','In your head','Nobody can count them','Every new'],['file','Written down','You can both count them','Write the','Better',G,'Then you']]),
c5:T.big(C.black,[['Inbox and calendar: 20','Inbox',90],['Small things: 21','Small things',150,Y,'pop']]),
reveal:T.big(N,[['Who added the hours?','Nobody',70],['Nobody.','Nobody',230,Y,'pop'],['Joan couldn’t see them.',"Joan couldn't",76]]),
send:T.chat(C.deep,'',[['','I’d love to help with Facebook! It’s outside our 20 hours.',"I'd love"],['','I can A) add 5 hours a week, or B) swap it for Instagram.','I can add'],['','Which would you like?','Which would']],{z:58,tag:'Monday'}),
wait:T.who(C.blue,{who:'mia',mood:'worried',arm:'phone'},[['Not “no”',"She didn't say",80],['Yes, and what it costs','She said yes',62,Y],['It rings','And then',150,'','pop']]),
calm:T.talk(C.win,J('worried',{arm:'phone'}),[['Joan','41 HOURS? Honey, why didn’t you tell me?!',0]],{z:66,tag:'Florida · 9:06 AM'}),
turn:T.turn(5,'Now it','What will <em>you</em> say?','What will')};
