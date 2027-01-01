const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'pam',mood:m,...x}),W=(m,x={})=>({who:'walt',mood:m,arm:'phone',...x}),S=(m,x={})=>({who:'drsosa',mood:m,...x});
module.exports={
h1:T.who(C.blue,S('worried'),[['Everybody’s on time',"Everybody's on",80],['Nobody’s double-booked',"Nobody's double",70],['90 MINUTES behind','And by noon',88,Y]]),
h2:T.sheet(C.deep,'Thursday morning',['Time','Who','Came'],[['9:00','One person','On time'],['9:15','One person','On time'],['9:30','One person','On time']],{marks:[[0,1,'One person',Y],[1,1,'in every',Y],[2,1,'every box',Y]]}),
h3:T.who(C.bad,A('worried'),[['Waiting since 10:30','The last one',80],['She’s got a FEVER',"She's got",88,Y]]),
guess:T.guess('Where did the time go?',[['talk','She talks too much','Does the doctor'],['clock','Somebody came late','Did somebody'],['cal','The visits were the wrong size','Or were']]),
c1:T.talk(C.blue,M('happy',{arm:'phone'}),[['A caller','It’s just a QUICK check.',"It's just"],['Mia','A quick check of WHAT?','A quick check of'],['Mia','Have you seen us before?','have you seen']],{z:72}),
c2:T.talk(C.deep,A('happy'),[['Mia','A lovely EMPTY box, at nine!',"There's a lovely"],['Pam','It isn’t empty, honey.','It isn'],['Pam','It’s WAITING for somebody.',"It's waiting"]],{z:72}),
c3:T.cards(C.black,'“This is Ann Miller”',[['who','Ann Miller','34 years old','This is'],['who','Ann Miller','71, and no penicillin','There are two'],['q','Which one?','“Your date of birth, please?”','Can you tell']]),
c4:T.who(C.blue,W('happy'),[['Walt’s in FLORIDA','Walt wants',80],['She’s in OHIO',"The doctor's in",80],['Ask BEFORE you book','So Mia asks',72,Y]]),
c5:T.talk(C.deep,W('calm'),[['Walt','See you NEXT WEDNESDAY!','See you'],['Mia','Which one?','Which one'],['Mia','Wednesday, August 12, 10:00, Cedar Street.','Wednesday, August']],{z:68}),
end:T.who(C.bad,M('worried'),[['One person in every box','So every box',74],['And it STILL went wrong','And it still',80,Y]]),
turn:T.turn(5,'Find the five','What <em>size</em> is it?','And then ask')};
