const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),L=W('tully'),D=W('dario'),U=W('ruben');
module.exports={
h1:T.who(C.blue,L('calm'),[['Mr. Tully, 71',"Mr. Tully's",88],['At 30, he took a CAR','And when he was',80],['and drove it round the lake','and drove',66,Y]]),
h2:T.cards(C.win,'2026',[['law','A judge wiped it','','a judge wiped'],['ok','“It’s gone”','',"It's gone"],['pic','He had it framed','','He had it framed']]),
h3:T.who(C.bad,L('worried'),[['A new apartment',"he's found",76],['The landlord’s got a piece of paper','And the landlord',66],['THERE IT IS','And there it is',110,Y]]),
guess:T.guess('Why’s it still there?',[['law','The court put it back','Did the court'],['talk','Somebody told the landlord','Did somebody'],['file','There was more than one copy','Or was there']]),
c1:T.who(C.deep,D('worried'),[['An offer: no jail',"There's an offer",80],['Over by Friday',"and it's over",80],['“But I didn’t DO it.”',"But I didn't",92,Y]]),
c2:T.who(C.blue,U('happy'),[['“Somebody always forgets the SHOES.”','Somebody always',76],['So he’s brought some','So he',72],['14 trials','fourteen trials',110,Y]]),
c3:T.cards(C.deep,'Lucas',[['warn','He took headphones','','He took some'],['heart','He’s sorry','',"and he's sorry"],['who','The rest of him','','So show']]),
c4:T.cards(C.blue,'The order’s signed!',[['who','The police','','The police?','Told?',R,'The police?'],['lock','The jail','','The jail?','Told?',R,'The jail?'],['q','Anybody?','','Anybody?','Told?',R,'Anybody?']]),
c5:T.who(C.black,M('think'),[['They’re looking at his NAME',"Everybody's looking",72],['Mia’s looking at the BOTTOM',"And Mia's",78,Y],['Tiny gray letters',"There's a line",56,'#b9c0d6']]),
end:T.cards(C.bad,'The same case',[['law','The court','','The court says','NOTHING',G,"there's nothing"],['house','The landlord','','And there it is','THERE IT IS',R,'And there it is']]),
turn:T.turn(5,'Find the five','Who did nobody <em>tell?</em>','And then ask')};
