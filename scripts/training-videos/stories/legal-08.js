const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'maria',mood:m,arm:'phone',...x});
module.exports={
h1:T.big(C.win,[['41 questions','Forty-one ques',110],['41 answers','Forty-one ans',190,Y,'pop'],['Maria’s intake form','This is',80]]),
h2:T.cards(C.blue,'Everything is here',[['cal','The date','','The date'],['house','The street','','The street'],['moon','The weather','','The weather'],['pic','Both cars','','Even the']]),
h3:T.big(C.black,[['A little sign','A little sign',150,Y,'pop'],['glowing in his windshield','glowing',90],['It isn’t on the form',.86,70]]),
h4:T.talk(C.deep,M('calm'),[['Maria','Oh, the little sign? Yes, I saw it.','Oh, the'],['Maria','Nobody asked me.','Nobody']],{z:66}),
guess:T.guess('Why did nobody know?',[['lock','Maria was hiding it','Was Maria'],['form','The form was filled in badly','Did some'],['q','There was no box for it','Or was']]),
c1:T.who(C.black,M('worried'),[['Battery: 3%','Her battery',90,R],['Her name','Her name',90],['Her number','And her number',90,Y]]),
c2:T.cards(P,'Why do we ask?',[['form','41 questions','11 years','Grace made'],['folder','41 cases','that they nearly lost','Behind every']]),
c3:T.cards(C.deep,'The camera on Fifth',[['pic','30 days','then it’s erased','It keeps'],['no','March 3','gone','Then it starts']]),
c4:T.steps(P,'A new name?',[['Check it','Every new'],['Tell the attorney','If this'],['Don’t decide. Flag it.','You flag']]),
c5:T.talk(C.black,{who:'mia',mood:'worried'},[['Maria','(takes a breath)','She takes'],['Intake','Great, that’s everything!','great']],{z:64,tag:'The March call'}),
reveal:T.big(C.bad,[['She was going to say something','She was',100],['We were finished','And we',150,Y,'pop']]),
ask:T.who(C.win,{who:'mia',mood:'happy'},[['“What haven’t I asked you,','What haven',66],['that you think I should know?”','that you',66],['…and wait.','Then wait',90,Y]]),
sign:T.talk(C.win,M('happy'),[['Maria','It was one of those ride apps.','It was one'],['Maria','And there was a boy in the back, with a suitcase.','And there']],{z:62}),
turn:T.turn(5,'Find the five','What will <em>you</em> ask?','And when')};
