const {T,C,N,Y,P,G,R}=require('./kit.js');const m=(mo,x={})=>({who:'mia',mood:mo,arm:'phone',...x});
module.exports={
h1:T.who(C.blue,m('happy'),[['The front desk','Mia is',84],['The phone rings','And the phone',84,Y,'pop']],{tag:'11:15 PM'}),
h2:T.chat(C.deep,'',[['?','Hi! How’s Maria Lopez doing?','Hi!'],['?','I heard that she finished her therapy.','I heard'],['?','Terrible crash. March 3, the light on Fifth.','That was'],['?','Is she going back to work soon?','Is she']],{z:58}),
h3:T.cards(C.deep,'He knows',[['who','Her name','','He knows her'],['cal','The date','','He knows the date'],['house','The street','','He knows the street']]),
h4:T.who(C.black,m('worried'),[['She opens her mouth…','And Mia',74],['…and stops.','Then she',110,Y]]),
guess:T.guess('What did he forget to say?',[['q','Why he’s calling',"Why he's"],['who','Who he is','Who he is'],['cal','Maria’s birthday','Or Maria']]),
c1:T.steps(P,'7 seconds',[['The name of the firm','The name'],['Your name','Your name'],['“How may I help you?”','How may']]),
c2:T.cards(P,'Who’s calling?',[['heart','A client','','A client'],['form','An insurer','','An insurance'],['law','A court','','A court'],['cash','A salesman','','Somebody']]),
c3:T.cards(C.deep,'Who can’t wait?',[['warn','Line 1','angry client','An angry'],['cash','Line 2','coffee machines','A salesman'],['law','Line 3','a hearing TODAY','And the court','First',G,"Ask who can't"]]),
c4:T.talk(C.black,m('worried'),[['?','I’m her MOTHER!',"I'm her"],['','I’d love to take a message for you.',"But she"]],{z:64}),
c5:T.mail(C.deep,'the front desk','While you were out',[['“Someone called about a case.','Someone'],['[Call back.”]','Call back',1]]),
ask:T.talk(C.blue,m('happy'),[['','Of course! And may I ask who’s calling?','Of course']],{z:76}),
reveal:T.big(C.black,[['“…”','And he',220],['He hangs up','hangs up',120,Y,'pop']]),
what:T.who(C.win,m('happy',{arm:'wave'}),[['He never said who he was','He never',70],['If you’re allowed to know,','Somebody',60],['you’ll say it gladly','will tell',60,Y]]),
log:T.sheet(C.black,'The call log',['Day','Asked about','Answered by'],[['Monday','Maria Lopez','the front desk'],['Last Thursday','Maria Lopez','records'],['The week before','Maria Lopez','claims']],{marks:[[0,0,'on Monday',R],[1,0,'Last Thursday',R],[2,0,'The week',R]]}),
turn:T.turn(5,'Find all five','What will <em>you</em> say?','What will')};
