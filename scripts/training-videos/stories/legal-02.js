const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'maria',mood:m,arm:'phone',...x});
module.exports={
h1:T.who(C.blue,{who:'mia',mood:'calm'},[['Two alarms','two alarms',74],['10:00 AM in Texas','Ten o',74],['= midnight in Manila','is midnight',74,Y]],{tag:'Monday'}),
h2:T.big(C.black,[['12:00','And at',260,Y,'pop'],['She makes the call','she makes',90]]),
h3:T.talk(C.deep,M('worried'),[['Maria','I thought you’d forgotten me.','I thought'],['Maria','I’ve been waiting for an HOUR.',"I've been"]],{z:62}),
h4:T.split([C.pur,'The card',M('worried',{arm:''}),['10:00 AM','ten o']],[C.night,'The call',{who:'mia',mood:'worried'},['10:00 AM','called at'],'And Mia']),
guess:T.guess('Who got it wrong?',[['form','Maria wrote the wrong time','Did Maria'],['clock','Mia counted wrong','Did Mia'],['moon','Something changed','Or did']]),
env:T.mail(C.black,'the kitchen table','The back of an envelope',[['Is it expensive?','Maria was'],['Will I have to go to court?','She has seven'],['Did I do something wrong?','questions'],['[555-0142 · the other firm]','And one more',1]]),
c1:T.split([C.bad,'Criminal',{who:'voss',mood:'worried'},['The state against him','That would']],[C.win,'Civil',{who:'maria',mood:'calm'},['She asks him to pay for the harm','pay for'],'But Maria']),
c2:T.cards(P,'“I need a lawyer”',[['heart','Injury','','Was somebody'],['who','Family','','Is it about'],['house','Real estate','','A house'],['file','Estate','','A will']]),
c3:T.talk(C.deep,M('worried'),[['Maria','These are probably stupid questions.','These are'],['','Plain words.','So use'],['','Slow down.','Slow down'],['','Here’s what happens next…','And tell']],{z:52}),
c4:T.who(C.deep,{who:'dana',mood:'worried',arm:'phone'},[['Waited 20 minutes','Dana waited',74],['Had to go','Then she',74],['“Maria?”','Maria?',150,Y,'pop']],{tag:'10:21 AM'}),
c5:T.talk(C.black,M('calm'),[['','Maria, what does your clock say?','Maria, what'],['Maria','…Eleven.','Eleven']],{z:66}),
reveal:T.big(C.black,[['Sunday, 2:00 AM','On Sunday',100],['3:00 AM','Texas moved',230,Y,'pop'],['Manila didn’t change','Manila',90]]),
gap:T.cards(C.deep,'Texas to Manila',[['clock','14 hours','last week','fourteen'],['clock','13 hours','this week','thirteen']]),
fix:T.talk(C.win,M('happy'),[['','Wednesday, 10:00 AM, your time.','Wednesday'],['Maria','You called!','You called'],['','I said I would.','I said']],{z:58}),
turn:T.turn(5,'Find all five','Would Maria have waited for <em>you</em>?','Would Maria')};
