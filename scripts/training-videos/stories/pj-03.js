const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'mungo',mood:m,...x}),S=(m,x={})=>({who:'saskia',mood:m,...x}),Z=(m,x={})=>({who:'zora',mood:m,...x}),V=(m,x={})=>({who:'tolliver',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'It’s open!',[['star','18 holes','And a lobster','The golf'],['heart','A party','412 people','There was a party'],['talk','A BRASS BAND','Very loud','And there was']]),
h2:T.cards(C.win,'All finished',[['form','The last bill','It’s paid','The last'],['star','94 ticks','Every one','Everything'],['house','Everybody’s HOME','Feet up','And everybody']]),
h3:T.who(C.bad,B('calm'),[['And then there’s Mungo','And then',80],['Every morning',"He's there",90],['At SIX','At six',130,Y]]),
guess:T.guess('Why’s he still there?',[['heart','He misses it','Does he'],['warn','Something isn’t finished','Is something'],['q','NOBODY ELSE knows how','Or is there']]),
c1:T.talk(C.deep,V('happy',{arm:'phone'}),[['Mr. Tolliver','Could it turn the other way?','Could the'],['Mungo','SURE!','Sure'],['Mr. Tolliver','It was only a small thing.','It was only']],{z:78}),
c2:T.cards(C.black,'The money',[['star','$3,000 under','On the first day','We were'],['warn','Now it’s $1,110','Three weeks later',"Now it's"],['heart','No CAKE','Poor Saskia','I was going']]),
c3:T.talk(C.night,Z('calm',{arm:'phone'}),[['Zora','It rained, for five days.','It rained'],['Mia','And the training?','What about'],['Zora','Oh. We CUT that.','Oh, says']],{z:82}),
c4:T.talk(C.deep,B('calm',{arm:'phone'}),[['Mungo','Count to eleven.','You hold'],['Mungo','And then a little KICK.','And then'],['Mia','Who ELSE knows that?','And who']],{z:82}),
c5:T.talk(C.blue,S('worried'),[['Saskia','I should have noticed.','I should have noticed'],['Mungo','I should have SAID.','I should have said'],['Zora','I… moved the card.','I moved']],{z:80}),
end:T.cards(C.bad,'So it’s over?',[['form','It’s finished','Everybody says so','The project'],['star','The card says DONE','Does it?','The card'],['clock','He’s been up since FIVE','For three weeks',"And he's been"]]),
turn:T.turn(5,'Find the five','Could it run <em>without him?</em>','And then ask')};
