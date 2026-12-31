const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),E=(m,x={})=>({who:'elena',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x});
module.exports={
h1:T.who(C.black,M('worried',{arm:'phone'}),[['Mr. Ortiz','Mr Ortiz',100],['It isn’t his voice',"But it isn't",90,Y]],{tag:'11:55 PM'}),
h2:T.talk(C.deep,E('worried',{arm:'phone'}),[['Elena','I’m his daughter.',"I'm Elena"],['Elena','He died on Tuesday.','He died'],['Elena','He said that I should call Mia.','He said']]),
h3:T.cards(C.black,'20 days left',[['mail','An offer to answer','',"There's still"],['who','“I’ll sign it”','Elena',"I'll sign it, says Elena"],['who','“I’ll sign it”','her brother',"I'll sign it, says her"]]),
guess:T.guess('Who can answer for him?',[['who','Elena','Is it Elena'],['who','Her brother','Is it her'],['q','Somebody else','Or is it']]),
c1:T.cards(P,'Be kind first',[['cal','The date','','The date'],['talk','The best person to talk to','','And the best']]),
paper:T.steps(C.deep,'Who chooses?',[['Not you',"You don't"],['Not the family','The family'],['The court’s paper','The court']]),
c2:T.who(C.black,A('worried'),[['240 names','Two hundred',120],['1 trial','One trial',100],['Lost','Lost',130,Y,'pop']]),
one:T.big(C.deep,[['It was ONE person’s trial','But it was',110,Y],['The others have their own facts','The others',86]]),
c3:T.steps(P,'An appeal',[['You can ask a higher court','You can'],['The time is short','But the time'],['Calendar it on day one','So put it']]),
c4:T.sheet(C.blue,'One row for each person',['Client','Court','Message'],[['Client 1','Federal','A'],['Client 2','State','B'],['Client 3','State, on appeal','C']],{marks:[[0,0,'One row',Y],[1,1,'Which court',G],[2,2,'Which message',R]]}),
c5:T.talk(C.deep,A('calm',{arm:'phone'}),[['Caller','Do I have to tell you what happened?','do I have'],['Grace','No. Just your name.','No.']],{z:62}),
reveal:T.who(C.win,E('happy',{arm:'phone'}),[['A drawer of photographs','The will',72],['One name','It had one',90],['Hank','Hank',190,Y,'pop']]),
turn:T.turn(5,'Find the last','Go and <em>call somebody back</em>','And then go')};
