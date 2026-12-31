const {T,C,N,Y,P,G,R}=require('./kit.js');const J=(m,x={})=>({who:'joan',mood:m,...x});
module.exports={
h1:T.cards(C.win,'Mia’s first month with Joan',[['ok','Paid in full','','Her client'],['ok','On time','','On time'],['ok','Every cent','','Every cent']]),
h2:T.big(C.black,[['A few days later','And a few',80],['One third','a third',230,Y,'pop'],['was gone','was gone',100,'#ff9b8a']]),
h3:T.cards(N,'Where did it go?',[['no','A thief?','No','Nobody had robbed'],['no','A wrong invoice?','No','Nobody had made'],['q','So where?','','So where']]),
four:T.talk(C.day,J('happy'),[['Joan','So what’s your rate?',"So, what"]],{z:84,tag:'Florida',head:['Four words',0,110,P]}),
yes:T.chat(C.deep,'',[['Joan','How about $9 an hour?','How about'],['','Yes! Thank you! That’s perfect!','And Mia said']],{z:76}),
sum:T.big(C.black,[['Came in: ₱52,000',"She'd expected",100],['Hers to spend: ₱35,200','it was thirty',130,Y,'pop']]),
guess:T.guess('Where did the money go?',[['pay','Fees took it','Did the payment'],['file','Joan paid less','Did Joan'],['q','It was never all hers','Or was']]),
c1:T.split([C.deep,'Employee',{who:'dana',mood:'happy'},['The office pays for the lights','the office pays']],[P,'Freelancer',{who:'mia',mood:'calm'},['You are the office','is the office'],'A freelancer']),
c2:T.sheet(P,'Where every peso went',['What','Pesos'],[['Fees and the exchange','2,000'],['Internet, power, software','6,000'],['Put aside: taxes, a rainy day','8,800'],['Left to spend','35,200']],{marks:[[0,1,'Two thousand',Y],[1,1,'Six thousand',Y],[2,1,'And almost',Y]]}),
c3:T.cards(C.deep,'A contract on a napkin',[['heart','“Mia, $9, 25 hrs!!”','It’s very sweet','It was a photo'],['q','When is she paid?','It doesn’t say',"It didn't"],['file','Good people need agreements, too','','Good people']]),
c4:T.steps(P,'How the money reaches you',[['A numbered invoice','A numbered'],['A due date','A due'],['A friendly reminder','A friendly'],['Count what lands','And count']]),
c5:T.phone(C.black,'Unknown sender',[['You’re hired! $35 an hour. No interview!',"You're hired"],['We’ll send a check for your laptop. Send back what’s left.',"We'll send"]],[['No interview','No interview'],['Money first','a check'],['“Send some back”','Just send'],['Not a real client','A real client']]),
reveal:T.big(N,[['Not stolen.','So nobody',90],['Never hers to spend.','had never',150,Y,'pop'],['It went wrong in the first minute','It happened',70]]),
ready:T.who(C.blue,{who:'mia',mood:'calm'},[['Her floor','She finds',110,Y],['The lowest number she can live on',"That's the",54],['Ready','And this',110,'','pop']]),
send:T.chat(C.deep,'',[['','My rate is $12 an hour, for 25 hours a week.','My rate'],['','I invoice every two weeks.','I invoice'],['','Shall I send you an agreement?','Shall I']],{z:62}),
calm:T.talk(C.win,J('happy',{arm:'phone'}),[['Joan','Done.','Done'],['Joan','Honestly? I was wondering when you’d ask.','Honestly']],{z:62}),
turn:T.turn(5,'Now it','What’s <em>your</em> rate?',"What's your")};
