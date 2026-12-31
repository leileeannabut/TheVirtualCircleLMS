const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'From Waco',[['folder','M. Lopez','','M Lopez'],['cal','May 9, 1966','','Born on'],['file','10 documents','','Ten doc']]),
h2:T.who(C.deep,M('worried'),[['Page 1','Page one',70],['Page 2','Page two',70],['Page 3…','Page three',130,Y,'pop']]),
h3:T.big(C.black,[['Appendix removed, 1998','It says',100],['Maria still has hers','Maria still',110,Y,'pop']]),
guess:T.guess('How did a stranger get in?',[['q','Maria forgot','Did Maria'],['lock','Somebody’s using her name','Is somebody'],['who','Two people look the same','Or do two']]),
c1:T.cards(P,'What is it?',[['clock','The first hour','admission summary','The first'],['pic','The X-ray report','','The X-ray'],['cash','The bill','line by line','The bill']]),
c2:T.steps(C.bad,'A stranger’s page?',[['Stop reading','Stop'],['Don’t share it',"Don't share"],['Tell your supervisor','Tell your']]),
c3:T.talk(C.deep,{who:'grace',arm:'phone',mood:'worried'},[['Grace','How many patients called M. Lopez?','How many'],['Clinic','…Oh. There are two of them.','Oh. There'],['Clinic','Maria. And Mario.','Maria. And']],{z:58}),
c4:T.cards(P,'Mario Lopez',[['form','His operation','','The oper'],['cal','May 9, 1966','the same day','He was born'],['house','4 streets away','','He lives']]),
c5:T.sheet(C.black,'Maria’s bill',['Line','What','Do we have it?'],[['4','Visit','Yes'],['5','Wrist brace','Yes'],['6','X-ray, left wrist','?']],{marks:[[2,1,'X-ray, left',Y],[2,2,'So where',R]]}),
swap:T.split([C.night,'Maria’s file',{who:'maria',arm:'phone'},['one page of Mario’s','his page']],[P,'Mario’s file',{who:'mia',mood:'worried'},['one page of Maria’s?','maybe her'],'then maybe']),
reveal:T.mail(C.black,'The clinic in Waco','X-ray report',[['Left wrist','Left wrist'],['[Small fracture]','Small frac',1]]),
since:T.big(C.bad,[['It wasn’t sore',"It wasn't",90],['It was BROKEN','It was broken',150,Y,'pop'],['since March','since March',110]]),
turn:T.turn(5,'Find the five','What <em>isn’t</em> there?','And in your')};
