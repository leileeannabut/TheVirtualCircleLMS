const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'maria',mood:m,...x});
module.exports={
h1:T.talk(C.deep,M('worried',{arm:'phone'}),[['Maria','Is anything happening with my case?','Is anything']],{z:72,tag:'Wednesday, July 16'}),
h2:T.cards(C.win,'Everything is green',[['ok','Intake','done','Intake, done'],['ok','Claims','open','Claims, open'],['ok','Therapy','finished','Therapy, fin']]),
h3:T.big(C.black,[['Nobody has touched it','And nobody',90],['19 days','for nineteen',250,Y,'pop']]),
guess:T.guess('Who stopped the case?',[['form','Somebody forgot','Did somebody'],['clock','The insurance is slow','Is the ins'],['q','A task that was nobody’s','Or was there']]),
ask:T.chat(C.deep,'',[['Intake','I did my part.','I did my'],['Claims','I did my part.',.42],['Records','I did my part.',.6]],{z:66}),
c1:T.steps(P,'Page one',[['March 4: the call','The call'],['The meeting','The meeting'],['The signature','The sig']]),
c2:T.sheet(C.deep,'Is there enough?',['','Amount'],[['His limit','$25,000'],['Maria’s bills','$27,500'],['Maria’s own coverage','claim opened']],{marks:[[1,1,"Maria's bills",R],[2,1,'So Grace',G]]}),
c3:T.who(C.day,M('happy'),[['Therapy','Therapy, every',74],['Tuesday and Friday','Tuesday',74],['June 27: finished!','And on June',80,P,'pop']]),
c4:T.talk(C.deep,{who:'voss',mood:'happy',arm:'phone'},[['Mr. Voss','We’d love to help Ms. Lopez!',"We'd love"],['Mr. Voss','We just haven’t received anything.','We just']],{z:62}),
c5:T.talk(C.black,{who:'mia',mood:'worried'},[['Records','We’re ready!',"We're ready"],['Records','We’re only waiting for somebody to tell us that her treatment has ended.',"We're only"]],{z:56}),
reveal:T.big(C.bad,[['She wrote it in the file','Mia had',100],['She never told anybody','She had never',130,Y,'pop']]),
gap:T.cards(C.deep,'',[['who','Therapy check-ins','Mia','Every job'],['q','“It’s finished!”','nobody','The space'],['folder','Records and bills','the records team',.3]]),
fix:T.cards(C.win,'A real handover',[['who','Who','Grace’s team','Who. '],['folder','What','Records and bills','What. '],['cal','By when','Friday','And by when']]),
turn:T.turn(5,'Find all five','Who will you <em>tell</em>?','who will you')};
