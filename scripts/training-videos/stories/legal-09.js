const {T,C,N,Y,P,G,R}=require('./kit.js');const V=(m,x={})=>({who:'voss',mood:m,arm:'phone',...x}),D={who:'dana',mood:'worried'};
module.exports={
h1:T.who(C.win,V('happy'),[['$25,000','Twenty-five',150,Y,'pop'],['The whole limit!','The whole',84]]),
h2:T.talk(C.blue,V('happy'),[['Mr. Voss','There’s only one little thing.',"There's only"],['Mr. Voss','We need a signature, by Friday.','We need']],{z:62}),
h3:T.who(C.black,D,[['Maria needs that money','Maria needs',74],['“Nobody signs ANYTHING.”','nobody signs',96,Y]]),
guess:T.guess('Why does Dana say no?',[['q','He’s lying about the limit','Is he lying'],['clock','He’ll offer more','Will he'],['lock','It closes another door','Or could']]),
c1:T.cards(P,'Count the wallets',[['cash','His','his own policy','His ins'],['cash','Maria’s','her own policy',"Maria's ins"],['q','…?','keep counting','Keep count']]),
c2:T.split([C.night,'What Mia wrote',{who:'mia',mood:'happy'},['The light, the noise, the CAKE','with the birthday']],[C.win,'What they need',{who:'grace'},['Two cars. A red light. Hit from behind.','A red light'],'Two cars']),
c3:T.who(C.deep,{who:'maria',mood:'worried',arm:'phone'},[['Breakfast: RING','They called Maria',76],['The party: RING','They called at',76],['One letter: …','Then one letter',96,Y]]),
c4:T.cards(C.bad,'The wall',[['lock','$25,000','per person','Per person'],['form','$27,500','Maria’s bills',"Maria's bills"]]),
c5:T.talk(C.deep,{who:'maria',arm:'phone'},[['Dana','Who was in the back seat?','Who was'],['Maria','A boy with a suitcase.','A boy'],['Dana','Then the driver was WORKING.','Then the']],{z:58}),
page:T.mail(C.black,'Mr. Voss','Page 2',[['…and [releases everybody],','Maria rel',1],['[for ever]…','For ever',1]]),
reveal:T.big(C.bad,[['One signature','One sig',120],['and the second policy is gone','and the sec',110,Y,'pop'],['before anybody has found it','Before any',70]]),
sign:T.who(C.win,{who:'dana',mood:'happy'},[['Friday comes','So Friday',76],['Friday goes','Friday goes',76],['Nobody signs','And nobody',110,Y,'pop']]),
turn:T.turn(5,'Find the five','“Can she sign today?”','can she')};
