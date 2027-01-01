const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x});
module.exports={
h1:T.who(C.black,{who:'grace',mood:'worried'},[['The red circle','Do you',90],['It’s TODAY',"It's today",150,R,'pop']]),
h2:T.cards(C.bad,'If nothing’s filed by midnight',[['no','The red light','','The red light'],['no','The suitcase','','The suit'],['no','The wrist','','The wrist']]),
h3:T.who(C.black,D('worried'),[['Uploading…','Dana up',80],['RETURNED','Returned',150,R,'pop']],{tag:'11:41 PM'}),
guess:T.guess('Why did the court say no?',[['law','It’s the wrong court','Is it the wrong'],['clock','It’s too late','Is it too'],['lens','Something small is wrong','Or is some']]),
c1:T.cards(P,'Which door?',[['house','Family court','divorce','Divorce'],['lock','Criminal court','burglary','Burglary'],['law','Civil trial court','a red light','And a person']]),
c2:T.chat(C.deep,'',[['Grace','Did somebody check the page?','Did some'],['','Yes!','Yes, says Mia'],['Dana','Yes!','Yes, says Dana']],{z:72}),
c3:T.mail(C.black,'The court','RETURNED FOR CORRECTION',[['Page size must be [8.5 x 11 inches]','Page size',1]]),
half:T.big(C.bad,[['A4','Theirs is',230,Y,'pop'],['Mia’s computer’s setting',"Mia's computer",80],['17 minutes left','There are',100]]),
fix:T.steps(C.deep,'In Manila, it’s already tomorrow',[['Paper: Letter','Mia changes'],['A new PDF','A new'],['Upload','Upload'],['Pay','Pay'],['Submit','Submit'],['…','And nobody']]),
reveal:T.big(C.win,[['11:52 PM','Eleven',110],['ACCEPTED','Accepted',230,Y,'pop']]),
c4:T.talk(C.win,D('happy'),[['Dana','AAAA—','Dana opens'],['Grace','SAVE THE RECEIPT.','save the']],{z:80}),
c5:T.cards(C.deep,'Three ways to move a case',[['link','Removal','to federal court','Removal'],['ok','Remand','back to state court','Remand'],['q','Forum non conveniens','sorry','And one']]),
turn:T.turn(5,'Find the last','Go back to <em>row 147</em>','go back')};
