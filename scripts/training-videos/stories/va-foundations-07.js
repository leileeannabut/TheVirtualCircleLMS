const {T,C,N,Y,P,G,R}=require('./kit.js');
module.exports={
h1:T.cards(C.blue,'Monday’s email',[['ok','Polite','','polite'],['ok','Correct','','correct'],['ok','No mistakes','',"There wasn't"]]),
h2:T.big(C.black,[['Opened','Dana opened',80],['1 · 2 · 3 times','Twice',190,Y,'pop'],['Answered: never','And she never',90,'#ff9b8a']]),
h3:T.cards(C.bad,'Thursday, 2:00 PM',[['phone','Mr. Lee','is on the phone','And two people','2:00 PM',R,'at the same'],['who','A client','is in the next room','And two people','2:00 PM',R,'in two']]),
why:T.talk(C.deep,{who:'dana',mood:'worried'},[['Dana','Why didn’t you tell me?',0],['','I did. I told you on Monday.','I did']],{z:62,tag:'Texas · Thursday, 2:14 PM'}),
guess:T.guess('Why didn’t Dana answer?',[['warn','She was annoyed','Was she annoyed'],['clock','She was too busy','Was she too'],['lens','She never saw the question','Or did']]),
c1:T.inbox(C.deep,'Forty emails an hour',[['Clerk’s Office','Hearing time confirmed: Friday, 10 AM',0],['Mia','Question',0],['T. Garcia','Signed form attached',0],['Mr. Lee','Our call on Thursday',0]],{hit:1,hitAt:'one word',stamp:{1:['About what?',R,"It didn't say what"]}}),
c2:T.phone(C.black,'Mia · Question',[['Good day po!','good day po'],['I hope this email finds you well…','I hope this']],[['A phone','on her phone'],['Two lines','A phone shows'],['“I’ll read this later”',"I'll read"]]),
c3:T.cards(P,'Clear is kind',[['no','“Kindly be informed…”','like a letter from a bank','But kindly'],['ok','“The report is done.”','like a helpful colleague','Clear isn']]),
c4:T.steps(P,'Not “tomorrow”. Write:',[['The day: Thu','Write the day'],['The date: Mar 12','The date'],['The time: 2:00 PM','The time'],['The time zone: CT','And the time']]),
c5:T.cards(P,'Easy to say yes',[['q','One question','','One question'],['ok','One suggestion','','One suggestion'],['clock','If there’s no reply…','','And what']]),
reveal:T.inbox(C.black,'Where was the question?',[['Lines 1 to 2','Good day po! I hope this email finds you well.','Greeting'],['Lines 3 to 6','I was checking the calendar and I noticed…','Background'],['Lines 7 to 8','Sorry to bother you when you’re busy…','Sorry'],['Line 9','Should I move Mr. Lee?','Line nine']],{hit:3,hitAt:'It was in'}),
truth:T.cards(C.deep,'What Dana did, three times',[['mail','Opened it','','Three times'],['heart','Saw a greeting','','she saw'],['phone','Put the phone away','','And three']]),
new:T.chat(C.deep,'',[['','Your 2:00 PM CT call with Mr. Lee overlaps the Smith prep on Thu, Mar 12.','Your two'],['','Should I move him to 3:30?','Should I'],['','If I don’t hear back by 5 PM CT, I’ll hold both.','If I don']],{z:58}),
calm:T.talk(C.win,{who:'dana',mood:'happy'},[['Dana','Yes. Perfect.','Yes.']],{z:90,tag:'4 seconds later'}),
turn:T.turn(5,'Now it','What’s <em>your</em> first line?','What\'s your')};
