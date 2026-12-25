const {T,C,N,Y,P,G,R}=require('./kit.js');
module.exports={
h1:T.who(C.blue,{who:'mia',mood:'worried'},[['No break',"She didn't take",70],['No phone',"She didn't look",70],['3 hours','She worked',150,Y,'pop']],{tag:'Manila · Monday night'}),
h2:T.big(C.black,[['Finished:','And at the end',90],['0 of 5','nothing was',300,Y,'pop']]),
h3:T.split([C.bad,'Monday',{who:'mia',mood:'worried'},['Nothing finished',0]],[C.win,'Tuesday',{who:'mia',mood:'happy'},['20 minutes early','twenty'],'The next']),
five:T.chat(C.deep,'',[['Dana','URGENT: the retainer!','Urgent, the ret'],['Dana','URGENT: tomorrow’s deposition','Urgent, tom'],['Dana','Urgent!! the newsletter','Urgent, the news'],['Dana','Also urgent: the intake sheet','The intake'],['Dana','And new business cards. Urgent!','And new']],{z:46}),
rush:T.files(C.bad,'Five windows open',[['Retainer: half done','She starts'],['Deposition: half done','Then the second'],['Quick question…','Then a message','talk'],['Newsletter: half done','Then the third'],['Intake sheet: half done','Her heart'],['Business cards: half done','It feels']]),
wrong:T.mail(C.black,'Mia (not sent yet)','Your retainer, Mr. Vance',[['Client name: [Ruth Diaz]','with her','The wrong']],{stamp:['Wrong name','on the form']}),
guess:T.guess('Where did three hours go?',[['clock','She was too slow','Was she'],['folder','Too much work','Was there'],['table','She started everything','Or did']]),
c1:T.cards(P,'It began at noon',[['moon','Three hours of sleep','','It began'],['warn','Slow decisions','','A tired'],['ok','Sleep is part of the job','',"So sleep"]]),
c2:T.cards(P,'Who’s waiting? What if it’s late?',[['file','The retainer','A new client, before noon','A new client','First',G,"That's first"],['type','Business cards','Nobody is waiting','Business cards','Later','#c77a12','Nobody is']]),
c3:T.steps(P,'Until it’s finished',[['One task','One task'],['One window','One window'],['Then the next','Until']]),
c4:T.cards(C.deep,'When do you say it?',[['clock','10:30 AM','She already knew','By half','Dana can choose',G,'Say it early'],['clock','12:00 PM','She said it','She told','Too late',R,'Too late']]),
c5:T.sheet(P,'One board, both of you',['To do','Doing','Done'],[['Newsletter','Intake sheet','Retainer'],['Business cards','','Deposition']],{marks:[[0,0,'To do',Y],[0,1,'Doing',Y],[0,2,'Done',G]]}),
reveal:T.big(C.black,[['Started: 5',"She'd started",130],['Finished: 0','And finished',190,Y,'pop']]),
again:T.chat(C.deep,'',[['','Got all five. My order:','Got all'],['','1) The retainer, by 10 AM CT','The retainer'],['','2) The deposition, by 10:30','The deposition'],['','The rest can wait. Want a different order?','The rest']],{z:54,tag:'Tuesday night'}),
calm:T.talk(C.win,{who:'dana',mood:'happy'},[['Dana','That order is perfect.','That order']],{z:70,tag:'Texas · 9:04 AM',head:['Done by 11:40','And by',70,Y]}),
turn:T.turn(5,'Now it','What comes <em>first?</em>','What comes')};
