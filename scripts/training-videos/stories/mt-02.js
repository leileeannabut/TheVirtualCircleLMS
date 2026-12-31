const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),W=(m,x={})=>({who:'reed',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x});
module.exports={
h1:T.who(C.blue,W('happy'),[['Sergeant Reed','Sergeant Reed',100],['His ears ring','his ears',80],['all day long','all day',90,Y]]),
h2:T.talk(C.deep,W('happy',{arm:'phone'}),[['','Have you ever made a claim?','Have you'],['Sgt. Reed','NEVER!','Never!'],['Sgt. Reed','LOVELY PLACE, THOUGH!','Lovely']],{z:58}),
h3:T.mail(C.black,'The VA','Your hearing claim',[['Received: [2018]','2018',1]]),
guess:T.guess('Why did he say no?',[['lock','He’s hiding it','Is he'],['moon','He forgot','Did he'],['q','He didn’t understand',"Or didn't"]]),
c1:T.cards(P,'The 3M earplugs',[['seed','Two little earplugs','','Two little'],['no','“They didn’t stay in”','','He says'],['who','Hundreds of thousands of people','','And hundreds']]),
c2:T.talk(C.deep,W('worried',{arm:'phone'}),[['Sgt. Reed','I GO HUNTING! SHOULD I MENTION THAT?','I go hunt'],['','Yes. Always.','Yes.']],{z:58}),
c3:T.sheet(C.blue,'His hearing tests',['Year','Test','Do we have it?'],[['2006','When he joined','?'],['2009','Yearly test','Yes'],['2012','Yearly test','Yes'],['2014','When he left','Yes']],{marks:[[1,0,'2009',G],[2,0,'2012',G],[3,0,'2014',G],[0,2,"But where's",R]]}),
gap:T.steps(P,'A missing test is a gap',[['Flag it','Flag it'],['Ask for it','Ask for'],['Don’t guess',"Don't guess"]]),
c4:T.who(C.bad,D('worried'),[['35 pages','Thirty-five',100],['What do they want?','What do',76],['And WHEN?','And when',110,Y,'pop']]),
c5:T.cards(C.black,'Side by side',[['form','“No claim”','the form','The form'],['mail','“2018”','the letter','The letter'],['type','Ask him in writing','','But this']]),
reveal:T.mail(C.win,'Sgt. Reed','Re: One question',[['CLAIM? Yes, in 2018.','Claim? Yes'],['I thought that she said [SPAIN].','I thought',1]]),
why:T.big(C.deep,[['His case is about his HEARING','His case',84],['And we asked him by TELEPHONE',"And we'd",90,Y,'pop']]),
turn:T.turn(5,'Find the five','What question did they <em>hear</em>?','And when')};
