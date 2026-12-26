const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('danny','happy'),[['This is Danny','This is',100],['9 years old. 1 suitcase','He came',78],['(Mostly a DINOSAUR)','It was',80,Y]]),
h2:T.steps(C.deep,'Danny wants to be a citizen',[['There’s a test',"There's a test"],['He knows it in the SHOWER','He knows']]),
h3:T.talk(C.bad,A('amara','calm'),[['Ms. Amara','(She reads his form.)','The attorney reads'],['Ms. Amara','(She CLOSES the folder.)','She closes'],['Ms. Amara','Danny, you CAN’T apply.','Danny, you']],{z:88}),
guess:T.guess('Why can’t he apply?',[['warn','He did something wrong','Has he done'],['clock','He’s too late','Has he left'],['q','There’s nothing to apply FOR','Or is']]),
c1:T.cards(C.blue,'Who’s who?',[['seed','CBP','At the airport',"They've all got letters"],['mail','USCIS','Opens the envelope','They all send'],['lock','ICE','Inside the country','Send it']]),
c2:T.talk(C.deep,A('amara','calm',{arm:'phone'}),[['A caller','My visa’s run OUT!','My visa'],['Ms. Amara','The visa? Or how long she can STAY?','Is it the visa'],['Ms. Amara','It isn’t the SAME WORD.',"It isn't"]],{z:78}),
c3:T.talk(C.blue,A('danny','happy',{arm:'phone'}),[['Danny','I came with my MOTHER.','With my'],['Mia','Has she still got her green card?','Has she'],['Danny','She hasn’t had one for YEARS!',"She hasn't"]],{z:80}),
c4:T.cards(C.deep,'In the envelope',[['pic','An old photo','It isn’t on the list',"There's an old"],['star','His mother','With a small flag',"It's his"],['cal','A date','On the back',"There's a date"]]),
c5:T.who(C.blue,M('happy'),[['8 out of 8! ✓',"It's eight",130],['“WHERE did you get this photo?”','Where did',70,Y]]),
end:T.who(C.bad,A('danny','worried'),[['He’s bought the TIE',"He's already",92],['(Very small flags)',"It's got",84,Y]]),
turn:T.turn(5,'Find the five','Look at the <em>back</em>.','And then')};
