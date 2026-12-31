const {T,C,N,Y,P,G,R}=require('./kit.js');const H=['Name','Status'];
module.exports={
h1:T.big(C.black,[['People still waiting:','How many',90],['0','zero',420,Y,'pop']]),
h2:T.cards(C.bad,'',[['table','The spreadsheet','0 people waiting',0],['phone','On the phone','A woman who has waited','But there','3 weeks',R,'three weeks']]),
h3:T.big(N,[['Nobody deleted her.','Nobody',96],['She was in there all along.','She was',96],['Why couldn’t it see her?','So why',130,Y,'pop']]),
cole:T.who(C.day,{who:'dana',mood:'worried'},[['Ellen Cole','Her name',96],['Hurt at work','She was',58],['Called three weeks ago','and she called',58],['“Somebody will call you back”','Somebody',52,P],['Nobody did','Nobody',80,R,'pop']]),
sheet:T.sheet(C.deep,'Nobody is waiting: 0',['Name','Phone and notes','Status'],[['Sam Ortiz','555-0117, car','Done'],['Ellen Cole, 555-0142, hurt at work','wants a call!!','new - pls call back'],['Ruth Diaz','','Done'],['Lee (?)','see note below','neww']]),
guess:T.guess('Why does the sheet say zero?',[['no','Her row was deleted','Did somebody'],['table','The formula is broken','Is the formula'],['lens','It can’t recognize her','Or is she']]),
c1:T.sheet(P,'One row, one person. One column, one fact.',['Name','Phone','Reason','Status'],[['Ellen Cole','555-0142','Hurt at work','New']],{marks:[[0,0,'So, one row',Y],[0,1,'And one column',Y],[0,2,'And one column',Y],[0,3,'And one column',Y]]}),
c2:T.sheet(C.deep,'Count every “New”',H,[['Sam Ortiz','New'],['Ellen Cole','New - pls call back'],['Lee Park','Neww']],{marks:[[0,1,'This one counts',G],[1,1,"This one doesn't",R],[2,1,"And this one doesn't",R]],end:['It counts what was typed','It counts',84,Y]}),
c3:T.sheet(C.deep,'Today: March 10',['Name','Follow-up','Status'],[['Sam Ortiz','March 12','Contacted'],['Ellen Cole','March 8','New'],['Ruth Diaz','March 2','Won']],{marks:[[1,0,'the row turns',R],[1,1,'the row turns',R],[1,2,'the row turns',R]],end:['Late!','the row turns',110,'#ff9b8a','pop']}),
c4:T.cards(P,'Share it without breaking it',[['lock','Lock the formulas','','She locks'],['who','Share by name','','She shares'],['lens','Use your own view','','And she uses']]),
c5:T.cards(P,'Which one can you count?',[['talk','Type anything','“google”, “online”, “my cousin”','If people','A mess',R,'they will'],['form','Choose from a list','Website · Referral · Other','If they choose','Tidy',G,'every answer']]),
find:T.sheet(C.black,'1:20 AM',['Row','Name','Status'],[['40','Sam Ortiz','Done'],['41','Ellen Cole','new - pls call back asap'],['42','Ruth Diaz','Done']],{marks:[[1,1,'And there she is',Y],[1,2,'The status',Y]]}),
reveal:T.big(N,[['Somebody cared.','Somebody',100],['They typed a few extra words.','They typed',84],['And she disappeared.','And those',150,Y,'pop']]),
climb:T.who(C.blue,{who:'mia',mood:'worried'},[['1','One.',150,Y,'pop'],['2','Two.',150,Y,'pop'],['3','Three.',150,Y,'pop'],['4','Four.',150,'#ff9b8a','pop']],{tag:'People still waiting'}),
calm:T.talk(C.win,{who:'dana',mood:'happy'},[['Dana','I called her myself. She’s coming in on Tuesday.','I called']],{z:62,tag:'Texas · 4:10 PM'}),
turn:T.turn(5,'Now it','What will <em>you</em> write?','What will')};
