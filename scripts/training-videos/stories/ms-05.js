const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),O=(m,x={})=>({who:'leo',mood:m,...x}),K=(m,x={})=>({who:'crane',mood:m,...x});
module.exports={
h1:T.who(C.blue,D('happy'),[['10:00',"Ten o'clock",130],['96 pages',"It's ninety",100],['Every number’s right','and every number',66,Y]]),
h2:T.big(C.black,[['10:04','Four minutes',200,Y],['Ring… ring…','The phone',90]]),
h3:T.talk(C.bad,K('calm',{arm:'phone'}),[['Mr. Crane','No.','No']],{z:130}),
h4:T.cards(C.deep,'',[['cal','7 weeks','for Mia','It took Mia'],['clock','4 MINUTES','for Mr. Crane','It took him']]),
guess:T.guess('Why did he say no so fast?',[['no','He never reads them','Does he never'],['file','It was too long','Was it too'],['q','Something wasn’t true','Or was']]),
c1:T.talk(C.blue,A('calm'),[['','He’s a ROBOT!',"He's a robot"],['Grace','He’s got 130 of them, dear.',"He's got a hundred"],['Grace','So he checks ONE thing.','So he checks']],{z:68}),
c2:T.talk(C.deep,O('happy'),[['Leo','I’ve paid for that for NINE years.',"I've been"],['','What did you think that it was?','What did'],['Leo','The TIRES.','The tires']],{z:66}),
c3:T.talk(C.blue,D('calm'),[['Dana','Read it like HIM.','Read it'],['Dana','You’ve got a cold coffee.',"You've got"],['Dana','Where do you STOP?','Where do']],{z:76}),
c4:T.steps(C.black,'The letter',[['Line 2: page 41',"There's a paper"],['Line 3: page 287',0.4],['Line 4: …?','And for line']]),
c5:T.talk(C.bad,K('calm',{arm:'phone'}),[['Dana','May I ask where you stopped?','May I'],['Mr. Crane','Line FOUR.','Line four'],['Mr. Crane','I’ve got a photo.',"I've got"]],{z:70}),
turn:T.turn(5,'Find the five','What did <em>line 4</em> say?','And then ask')};
