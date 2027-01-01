const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),I=(m,x={})=>({who:'ingrid',mood:m,...x}),B=(m,x={})=>({who:'tobias',mood:m,...x}),F=(m,x={})=>({who:'faye',mood:m,...x});
module.exports={
h1:T.who(C.blue,I('worried'),[['$300 on ads','Ingrid spent',92],['1,000 people came','And a thousand',80],['NOBODY booked','And nobody',88,Y]]),
h2:T.sheet(C.deep,'Where did they go?',['Step','People'],[['Came to look','1,000'],['Looked at the dates','410'],['Pressed Book','41'],['Booked','0']],{marks:[[1,1,'Four hundred',Y],[2,1,'Forty-one',Y],[3,1,'And then',Y]]}),
h3:T.talk(C.bad,M('worried',{arm:'phone'}),[['Ingrid','It works for ME.','It works for me, says Ingrid'],['Mia','It works for me, too.','It works for me, says Mia'],['','So what happened to THEM?','So what']],{z:78}),
guess:T.guess('Why did nobody book?',[['pay','It’s too expensive','Is it too'],['q','They changed their minds','Did they change'],['form','It didn’t work for THEM','Or did it']]),
c1:T.who(C.blue,I('happy'),[['11 buttons','There are eleven',96],['The CAT’s got his own',"The cat's",70],['So where do you BOOK?','So where',76,Y]]),
c2:T.talk(C.deep,I('worried',{arm:'phone'}),[['Ingrid','It’s the ADS.',"It's the ads"],['Ingrid','They’re the wrong people.',"They're the wrong"],['','The wrong people don’t press BOOK.','But the wrong']],{z:76}),
c3:T.who(C.deep,B('calm'),[['14 boxes','There are fourteen',96],['He crosses out 9','Tobias crosses',82],['Nobody looks at the other 5','And nobody',70,Y]]),
c4:T.talk(C.black,F('worried',{arm:'phone'}),[['Faye','Could I have the free guide?','Faye asked'],['','And nobody SENT it.','And nobody'],['Faye','They can’t be very KEEN.','I thought']],{z:76}),
c5:T.steps(C.deep,'Who tested it?',[['Ingrid did','Ingrid tested'],['Tobias did','Tobias tested'],['Mia did','Mia tested']]),
end:T.who(C.bad,F('worried',{arm:'phone'}),[['41 people','Forty-one',100],['They had their cards out','had their cards',66],['What did they NEED?','What did they',80,Y]]),
turn:T.turn(5,'Find the five','What does Mia <em>know</em> that they don’t?','And then ask')};
