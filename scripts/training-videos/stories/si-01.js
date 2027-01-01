const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'hattie',mood:m,...x}),V=(m,x={})=>({who:'viggo',mood:m,...x}),O=(m,x={})=>({who:'odalys',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('worried'),[['The party’s at 5:00',"The party's",84],['The tent’s in the truck',"The tent's",70],['The gate’s LOCKED','And the gate',84,Y]]),
h2:T.who(C.deep,V('worried',{arm:'phone'}),[['He calls','Viggo calls',92],['Ring, ring, ring…','It rings',80],['NOBODY','Nobody picks',110,Y]]),
h3:T.sheet(C.bad,'Mrs. Abbott’s phone number',['System','Number'],[['Warehouse sheet','555-0136'],['Bookings','555-0118'],['Accounts','555-0173']],{marks:[[1,1,"There's another",Y],[2,1,"And there's a third",Y]]}),
guess:T.guess('Why can’t he reach her?',[['type','Somebody typed it wrong','Did somebody'],['phone','She keeps changing it','Does she'],['q','Nobody’s decided which is right','Or has nobody']]),
c1:T.talk(C.blue,H('happy'),[['Hattie','We’ve only got THREE systems.',"We've only"],['Mia','What’s that behind you?',"What's that"],['Hattie','Oh. That’s just the WHITEBOARD.','Oh. That']],{z:72}),
c2:T.files(C.deep,'Forty chairs',[['Sticky note',"There's a sticky",'form'],['Email to Viggo','and an email','mail'],['Warehouse sheet','and a sheet','table'],['Whiteboard','Is that what','type']]),
c3:T.who(C.blue,V('happy'),[['Very careful',"Viggo's very",84],['From LAST YEAR','He takes the',88,Y],['It’s quicker',"It's quicker",72]]),
c4:T.talk(C.deep,H('calm',{arm:'phone'}),[['Hattie','An app, with little TRUCKS!','I want an app'],['Mia','What would it do for you?','What would'],['Hattie','I’d stop waking up at FOUR.',"I'd stop"]],{z:74}),
c5:T.cards(C.black,'Which one’s right?',[['cal','“Mine!”','Odalys, in bookings',"Mine's right, says Odalys"],['table','“Mine!”','Viggo, in the sheet',"Mine's right, says Viggo"],['pay','“Well, mine”','Hattie, in accounts','Well, mine']]),
end:T.who(C.bad,V('worried'),[['3 careful people','Three careful',80],['3 different numbers','Three different',80],['And it’s starting to RAIN','And it',72,Y]]),
turn:T.turn(5,'Find the five','Where does a phone number <em>live?</em>','And then ask')};
