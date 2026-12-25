const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),W=(m,x={})=>({who:'walter',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),K=(m,x={})=>({who:'marcy',mood:m,...x});
module.exports={
h1:T.who(C.blue,W('happy'),[['Walter','This is Walter',130],['200 bread rolls','A truck',84],['Settled!','And now',130,Y,'pop']]),
h2:T.talk(C.deep,W('happy',{arm:'phone'}),[['Walter','So… FORTY THOUSAND!','Forty'],['','Well.','Well.'],['','Not exactly.','Not exactly']],{z:62}),
h3:T.mail(C.black,'G. Fenwick','About your client, Walter',[['“I don’t owe anybody anything.”',"I don't"],['Fenwick claims [$1,000].','Fenwick','a thousand']]),
guess:T.guess('Who is Fenwick?',[['warn','It’s a trick','Is it a trick'],['heart','A doctor','Is it a doctor'],['law','An old lawyer','Or is it']]),
c1:T.cards(P,'Who’s in the queue?',[['form','The health plan','','The health'],['house','The clinic','','The clinic'],['cash','Anybody who lent him money','','And anybody']]),
c2:T.chat(C.blue,'Ask it better',[['','Do you have any liens?','Do you have'],['Walter','No.','No.'],['','Has anybody given you money while you waited?','Has anybody'],['Walter','Oh! A very nice lady, at Christmas.','Oh, yes']],{z:54}),
george:T.who(C.black,W('worried',{arm:'phone'}),[['“Did anybody else ever help you?”','Did anybody',70],['…',"There's a long",100],['“There was GEORGE.”','There was',92,Y,'pop']]),
c3:T.steps(P,'A letter wants money',[['Get it in writing','Get it'],['Log it','Log it'],['Tell the attorney','Tell the'],['THEN talk about the number','And only']]),
c4:T.who(C.bad,A('calm'),[['The clinic','The clinic',84],['$6,720','six thousand',150],['What’s your reason?','You need',84,Y,'pop']]),
ask:T.talk(C.deep,K('happy',{arm:'phone'}),[['','I’m calling to say thank you.','and she says'],['Marcy','Nobody ever says that.','Nobody'],['Marcy','What do you need?','What do']],{z:60}),
c5:T.steps(C.deep,'She said yes, on the phone',[['Can we pay Walter?','Can we'],['Not yet','Not yet'],['Wait for the letter','Wait for']]),
reveal:T.who(C.deep,W('worried'),[['George Fenwick, lawyer','George Fenwick',72],['Two weeks','He helped',96],['One cake','They were',96],['One signature','and Walter signed',104,Y,'pop']]),
sum:T.sheet(C.win,'Walter’s part',['','Before','After'],[['The clinic','$6,720','$4,032'],['Walter','$10,080','$12,768']],{marks:[[0,2,'the clinic',G],[1,2,'Twelve',Y]]}),
turn:T.turn(5,'Find the five','Who <em>else</em> is in the queue?','And next')};
