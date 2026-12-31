const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),J=(m,x={})=>({who:'john',mood:m,...x}),K=(m,x={})=>({who:'sloan',mood:m,...x});
module.exports={
h1:T.who(C.blue,J('calm'),[['John Doe','This is John',130],['Yes, really',"That's his",84],['He’s heard the joke',"He's heard",76,Y]]),
h2:T.who(C.bad,J('worried'),[['October 1','On the first',90],['A red light','a red light',100,Y],['They cut him out','They had',80]]),
h3:T.cards(C.black,'',[['house','October 1','the hospital','He went'],['q','14 days','NOTHING','And in between'],['heart','October 15','a doctor','On the fifteenth']]),
guess:T.guess('Where was John for 14 days?',[['ok','He felt fine','Did he'],['cash','It was the money','Was it the'],['q','Something else','Or was']]),
c1:T.talk(C.deep,A('calm'),[['Grace','Pretend that you HATE John.','Pretend'],['','But I LIKE John!','But I'],['Grace','That’s why you can’t see it.',"That's why"]],{z:60}),
c2:T.sheet(C.blue,'October 1 to 15',['Who called','How often','Answer?'],[['The firm','9','—'],['The clinic','4','—'],['The soccer team','2','—']],{marks:[[0,1,'The firm',Y],[1,1,'The clinic',Y],[2,1,'The soccer',Y]]}),
c3:T.who(P,M('worried'),[['$41,400','Forty-one',130],['− $10,000','But his own',110,Y,'pop'],['paid in 2 days','In two',72]]),
c4:T.talk(C.blue,K('happy',{arm:'phone'}),[['Mr. Sloan','A two-week holiday!','He took'],['Mr. Sloan','$30,000.','Thirty'],['','1… 2… 3… 4…','And Mia']],{z:68}),
five:T.mail(C.bad,'Mr. Sloan, Aggressive Casualty','FIVE MINUTES',[['Friday, 4:55 PM','And then'],['Sign now, or the offer’s [gone forever].','Sign in','forever']]),
c5:T.talk(C.black,D('calm'),[['Dana','When John signs this, it’s over.','When John'],['Dana','For ALWAYS.','For always'],['Dana','So read it twice.','So read']],{z:62}),
call:T.who(C.win,J('worried',{arm:'phone'}),[['Not “Where were you?”',"She doesn't",72],['“What were the NIGHTS like?”','She asks',84,Y]]),
turn:T.turn(5,'Find the five','Where <em>was</em> he?','And then ask')};
