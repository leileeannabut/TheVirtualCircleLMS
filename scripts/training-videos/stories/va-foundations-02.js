const {T,C,N,Y,P,G,R}=require('./kit.js');const mia={who:'mia'},dana={who:'dana'};
module.exports={
h1:T.big(C.black,[['2,014','two thousand',300,Y,'pop'],['unread emails','unread',110],['One can’t wait.','And one',90,'#ff9b8a']]),
h2:T.cards(C.bad,'The one that matters',[['no','Not marked “urgent”','','It isn'],['no','No red flag','','It has'],['q','Nobody knows it’s there','','And the person']]),
h3:T.who(C.blue,{who:'mia',mood:'worried'},[['1 hour','one hour',170,Y,'pop'],['No time to read them all','And there',60]],{tag:'Manila · 10:58 PM'}),
open:T.who(C.day,{who:'dana',mood:'worried'},[['Dana, a lawyer in Texas','her client Dana',58],['“Sorry about the mess…”','gives her',58,P],['2,014 unread','And Mia',110,R,'pop']]),
loud:T.inbox(C.bad,'The loud ones',[['Listings Office','URGENT: your listing expires TODAY','Urgent'],['T. Garcia','CALL ME','Call me'],['Dana Reyes','Buy 5 gift cards right now','And one from']]),
guess:T.guess('Which one can’t wait?',[['warn','The listing','The listing'],['phone','The client’s call','The client who'],['mail','Something quieter','Or something']]),
c1:T.cards(P,'One pass. One decision.',[['mail','Answer it','','Answer'],['folder','Label it','','Label'],['ok','Put it away','','Put it'],['who','Flag it for Dana','','Or flag']]),
c2:T.search(C.deep,'She doesn’t scroll. She asks.',[['from:clerk','From the clerk'],['is:unread','Unread'],['newer_than:7d','The last seven']],['2,014 → 3','Two thousand']),
c3:T.inbox(C.deep,'Look who’s really writing',[['Listings Office','URGENT: your listing expires TODAY',0],['T. Garcia','CALL ME',0],['Dana Reyes','Buy 5 gift cards right now',0]],{stamp:{0:['An advert','#c77a12','It\'s an advert'],1:['Friday is fine',G,'Friday is'],2:['A scam',R,'It\'s a scam']}}),
reveal:T.inbox(C.black,'',[['Spring Sale Co.','Last chance: 40% off',0],['Office Supplies','Your receipt',0],['Clerk’s Office','Notice of hearing: Rivera. Thursday, 1:30 PM',0],['Tennis Club','Book your court for spring',0]],{hit:2,hitAt:'Plain'}),
clash:T.cards(C.bad,'',[['cal','Dana’s calendar','Friday',0,'Wrong day',R,'one day late'],['law','The court','Thursday, 1:30 PM','If nobody','Can’t move',N,'walked']]),
c4:T.steps(P,'It’s still Dana’s inbox',[['Archive, don’t delete','she doesn\'t delete'],['No moves without a yes','She doesn\'t move'],['Bring the problem and the answer','She brings']]),
c5:T.cards(C.night,'Same moment, two clocks',[['clock','Thursday, 1:30 PM','Texas (Central)','Half past one'],['moon','Friday, 3:30 AM','Manila, in winter','half past three'],['ok','Day + time + zone','Every time','So she writes']]),
calm:T.talk(C.win,{who:'dana',mood:'happy'},[['Dana','I had Friday in my head all week.','I had'],['Dana','You just saved my client’s day in court.','You just']],{z:56,tag:'Texas · 9:58 AM'}),
turn:T.turn(5,'Now it','What will <em>you</em> tell Dana?','What will')};
