const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),J=W('josephine'),L=W('larkin');
module.exports={
h1:T.who(C.blue,J('calm'),[['38 years of math','Josephine taught',80],['$18,420','She owes',120,Y],['Added up THREE times',"She's added",72]]),
h2:T.cards(C.night,'A man at her door',[['form','Her name','',"He's got her name"],['house','Her address','',"He's got her name"],['key','“The blue car, please”','','And he wants']]),
h3:T.who(C.bad,J('worried'),[['She takes the BUS','Josephine takes',80],['She’s never had a blue car',"She's never",66],['$11,300','And he says',124,R]]),
guess:T.guess('Why’s he there?',[['who','It’s the wrong Josephine','Is it the wrong'],['warn','It’s a scam','Is it a scam'],['form','It’s a debt that she doesn’t know is hers','Or is it']]),
c1:T.talk(C.blue,M('happy',{arm:'phone'}),[['Josephine','I’ve never been late for anything.',"I've never"],['','I’m glad you called.',"I'm glad"]]),
c2:T.cards(C.deep,'Two doors',[['ok','Chapter 7','A clean sweep',"Seven's"],['cal','Chapter 13','A plan',"Thirteen's"]]),
c3:T.who(C.blue,J('happy'),[['In pencil. With a RULER',"Her list's",72],['ONE credit report','She used one',76],['There are THREE','And there are three',92,Y]]),
c4:T.cards(C.deep,'The blue folder',[['folder','In date order','',"She's got a blue"],['mail','Not opened','',"And there's one"],['law','It’s from a COURT','',"It's from a court"]]),
c5:T.who(C.black,J('calm',{arm:'phone'}),[['“Ever SIGNED for somebody else?”','Have you ever',72],['It goes very quiet','And it goes',76],['Even the cat','Even the cat',88,Y]]),
end:T.who(C.bad,L('calm'),[['Her sum was PERFECT','Her sum',76],['Every number was right','She got every',70],['The QUESTION had a page missing','It was the question',70,Y]]),
turn:T.turn(5,'Find the five','Whose car <em>is it?</em>','And then ask')};
