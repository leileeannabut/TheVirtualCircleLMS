const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'harper',mood:m,...x});
module.exports={
h1:T.who(C.blue,H('happy'),[['The trial has moved','The judge',80],['September → November','From September',72],['Cake!','Ms Harper has',170,Y,'pop']]),
h2:T.talk(C.deep,H('happy',{arm:'wave'}),[['Ms. Harper','The whole SUMMER!',"We've got"],['Ms. Harper','The experts are due in August.','The list'],['','…',"But Mia's"]],{z:60}),
h3:T.who(C.black,M('worried'),[['June 16','June the',160],['6 days',"That's in",190,Y,'pop']],{tag:'Wednesday, June 10'}),
guess:T.guess('Which calendar is right?',[['cal','Ms. Harper’s: August',"Is it Ms"],['clock','Mia’s: June',"Is it Mia's"],['q','We can’t know yet',"Or can't"]]),
c1:T.cards(P,'What goes on it?',[['law','Court dates','','Court dates'],['clock','The day before','','The day before'],['heart','The peace talks','mediation','The peace']]),
c2:T.who(C.bad,H('calm'),[['August 11','August the',90],['“Davies thing due”','Davies thing',80,Y],['WHICH thing?','Which thing',110,'','pop']]),
good:T.steps(C.win,'A good entry',[['Says WHAT','A good'],['Says WHO','It says who'],['Says where the date CAME from','And it says']]),
c3:T.big(C.deep,[['11 sneezes','Eleven',110],['9 deadlines','Nine',130],['1 order','One order',150,Y,'pop']]),
c4:T.sheet(C.blue,'90 days before…',['Which trial date?','90 days before'],[['September 14','June 16'],['November 9','August 11']],{marks:[[0,0,'September',Y],[0,1,"That's June",G],[1,0,'November',Y],[1,1,"That's August",G]]}),
both:T.split([C.pur,'June 16',M('calm'),['Counted perfectly','both']],[C.blue,'August 11',H('calm'),['Counted perfectly','perfectly'],'counted']),
c5:T.talk(C.blue,H('calm',{arm:'phone'}),[['','How did you find out?','How did'],['Ms. Harper','The court’s list. Line 11.',"It's on"],['','Did you open the ORDER?','Did you open']],{z:62}),
fork:T.who(C.black,H('worried'),[['She puts down her fork','She puts',84],['Page 2','page two',190,Y,'pop']]),
reveal:T.mail(C.win,'The judge','Order, page 2',[['Trial is moved to November 9.','All'],['[All other dates remain.]','other dates','remain']]),
done:T.who(C.win,H('happy'),[['All weekend','They work',84],['Monday, June 15','And on Monday',84],['One day EARLY','One day',120,Y,'pop']]),
turn:T.turn(5,'Find the last','Always read <em>page two</em>','And always')};
