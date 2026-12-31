const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),J=(m,x={})=>({who:'jane',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x});
module.exports={
h1:T.who(C.blue,J('calm'),[['Jane Rivera','This is Jane',110],['She teaches the piano','She teaches',76],['This one isn’t hers any more','But this',76,Y]]),
h2:T.who(C.deep,J('worried'),[['A hurt wrist','A car hit',84],['Sold, to pay the rent','So she sold',76],['$8,200','Eight',170,Y,'pop']],{tag:'In a shop window'}),
h3:T.mail(C.bad,'Metro ER','FINAL NOTICE',[['Amount: [$4,850.00]','Four thousand'],['“But my insurance PAID that.”','But my']]),
guess:T.guess('What does Jane really owe?',[['pay','All of it: $4,850','Is it all'],['cash','A bit less','Is it a bit'],['ok','Nothing','Or is it']]),
c1:T.talk(C.deep,A('calm'),[['Grace','It’s a lovely color.',"It's a lovely"],['Grace','It’s also from SEPTEMBER.',"It's also"],['','So how much is it TODAY?','So how']],{z:60}),
c2:T.talk(C.blue,J('worried',{arm:'phone'}),[['Jane','There’s a man looking at my piano.',"There's a man"],['Jane','He’s LEANING on it!',"He's leaning"],['','Give me two weeks.','Give me']],{z:60}),
c3:T.cards(P,'Where’s Jane today?',[['heart','Treatment','','First'],['law','Settlement','','Then'],['lens','CHECK','before anybody’s paid','And before']]),
c4:T.sheet(C.blue,'$13,970… or is it?',['Who says so','How much'],[['Metro ER','$4,850'],['Core PT','$6,720'],['Advanced Imaging','$2,400']],{marks:[[0,1,'Four thousand',Y],[1,1,'Six thousand',Y],[2,1,'Two thousand',Y]]}),
c5:T.talk(C.black,M('worried',{arm:'phone'}),[['Metro ER','♪ ♪ ♪','Forty'],['Metro ER','We can’t tell you that.',"We can't"]],{z:72}),
ask:T.steps(C.win,'“What would you need?”',[['Jane’s signature',"Jane's"],['The question, on PAPER','And the question']]),
wait:T.cards(C.bad,'',[['cal','1 week','','One week'],['phone','2 calls','','Two calls'],['who','The man is back','','And the man']]),
open:T.mail(C.black,'Metro ER, Billing','Re: Jane Rivera',[['Current balance: ▇▇▇▇▇',"It's one line"]],{at:.25}),
turn:T.turn(5,'Find the five','What’s true <em>today</em>?','And then we')};
