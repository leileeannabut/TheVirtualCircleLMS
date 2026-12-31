const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),H=(m,x={})=>({who:'theo',mood:m,...x});
module.exports={
h1:T.who(C.blue,H('happy'),[['This is Theo','This is Theo',110],['31 years, one yellow bus',"He's driven",72],['0 accidents','No accidents',100,Y,'pop']]),
h2:T.who(C.black,H('worried'),[['His day off','And on',90],['$120,000','A hundred',150,Y,'pop']]),
h3:T.mail(C.win,'The other driver’s insurance','YES',[['We’ll pay our full limit.','Every dollar'],['[$25,000.00]','Twenty-five']]),
pen:T.talk(C.bad,D('worried'),[['Theo','I just need to sign!',"Theo's got"],['Dana','Put. It. Down.','Put it']],{z:74}),
guess:T.guess('If he signs today, he loses…',[['ok','Nothing','Nothing'],['cash','A few thousand','A few'],['q','Something that he doesn’t know he’s got','Or something']]),
c1:T.cards(P,'In Theo’s glove box',[['pic','A map','','In his'],['heart','11 peppermints','','eleven'],['form','His policy','“What’s UIM?”','And under']]),
c2:T.talk(C.deep,D('calm'),[['','He signs, and then we call them?','So he'],['Dana','No.','No, says'],['Dana','Then there may be NOBODY to call.','Then there']],{z:60}),
c3:T.who(C.blue,M('worried',{arm:'phone'}),[['Yesterday: a customer','Yesterday',72],['Today: a claim','Today',90,Y],['(And a birthday card)','They still',62]]),
c4:T.steps(C.deep,'Five letters',[['The hospital','The hospital'],['The surgeon','The surgeon'],['The health insurance','The health'],['The clinic','The clinic'],['A lawyer… for ONE week','And a lawyer']]),
c5:T.who(C.black,M('worried'),[['Should be: $0.00','It should',76],['$41.18',"It's forty",170,Y,'pop'],['Whose are you?','Whose',72]]),
wait:T.cards(P,'',[['form','1 piece of paper','','So Theo'],['cal','11 days','','Eleven'],['lock','The pen waits','','And the pen']]),
turn:T.turn(5,'Find the five','What did he <em>nearly lose</em>?','And then ask')};
