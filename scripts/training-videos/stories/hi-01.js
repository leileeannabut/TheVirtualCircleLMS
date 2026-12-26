const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),I=(m,x={})=>({who:'nina',mood:m,...x});
module.exports={
h1:T.who(C.blue,I('happy'),[['This is Nina','This is Nina',110],['She teaches the violin','She teaches',72],['And then, a crash','In September',80,Y]]),
h2:T.mail(C.bad,'Metro ER','Your bill',[['Please pay this amount.','And now'],['[$4,850.00]','Four thousand']]),
h3:T.cards(C.deep,'Her health insurance',[['ok','Good','',"It's good"],['ok','Paid for','',"and it's paid"],['no','Has paid','$0','And it hasn']]),
h4:T.who(C.black,I('worried'),[['90 days to bill','The hospital',84],['Today: day 78','Today',110,Y,'pop']]),
guess:T.guess('Why hasn’t it paid?',[['no','They said no','Did they'],['cash','Somebody missed a payment','Did somebody'],['q','Nobody told them','Or did']]),
c1:T.steps(C.blue,'On a napkin',[['Your insurance pays FIRST','Your insurance'],['Then the other driver pays','Then the other'],['Then your insurance gets it back','Then your insurance']]),
c2:T.mail(C.deep,'Nina’s file','Health insurance',[['[See notes.]','See notes'],['(There aren’t any notes.)',"There aren't"]]),
c3:T.cards(P,'One hospital, four envelopes',[['mail','Hospital','','Four envelopes'],['mail','Ambulance','',0.35],['q','?','not opened','Two of them'],['q','?','not opened','Because']]),
c4:T.talk(C.blue,M('worried',{arm:'phone'}),[['The lovely man','And who HIT her?','And who'],['','…','Mia opens'],['','I’ll ask the attorney.','And then she']],{z:68}),
c5:T.talk(C.black,D('worried'),[['Somebody','Did you see that violin girl’s X-ray?','Did you'],['','There’s a third person in here…',"There's a third"],['','…and she’s Nina’s NEIGHBOR.',"She's Nina"]],{z:58}),
end:T.steps(C.bad,'',[['Day 79','Day seventy-nine'],['Day 80','Day eighty.'],['Day 81','Day eighty-one']]),
turn:T.turn(5,'Find the five','Where was <em>the card</em>?','And then ask')};
