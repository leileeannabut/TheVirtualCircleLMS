const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bell',mood:m,...x}),J=(m,x={})=>({who:'joy',mood:m,...x}),L=(m,x={})=>({who:'leona',mood:m,...x});
module.exports={
h1:T.who(C.blue,B('calm'),[['This is Mr. Bell','This is',92],['He’s 74',"He's seventy",92],['Minnesota. JANUARY.','He lives',76,Y]]),
h2:T.who(C.deep,B('worried'),[['90°','The screen',170],['Two coats',"He's wearing",92,Y,'pop'],['He can see his breath','He can see',68]]),
h3:T.steps(C.bad,'All evening',[['He turns it UP','He turns it up.'],['It goes DOWN','It goes down'],['He turns it UP','He turns it up again']]),
guess:T.guess('Where’s the heat going?',[['warn','The screen’s broken','Is the screen'],['q','He’s pressing the wrong thing','Is he'],['house','Into another house','Or is it']]),
c1:T.talk(C.blue,L('calm'),[['Mia','There are 14 messages.','There are'],['Leona','Make each of them a TICKET.','Make each'],['Leona','Or it’s behind the SOFA.',"Or it's"]],{z:76}),
c2:T.talk(C.deep,L('calm'),[['Message 2','THE BLUE IS WRONG!!!','The blue'],['Message 9','No beep on the smoke alarm. Thank you.','No beep'],['Leona','Who could be HURT tonight?','Who could']],{z:68}),
c3:T.talk(C.black,J('worried'),[['Joy, in Arizona','This’ll sound silly.',"This'll"],['Joy','I think my house is HAUNTED.','I think'],['Joy','It gets hotter, by itself.','It gets']],{z:74}),
c4:T.talk(C.blue,M('happy'),[['Mia','Yes, Agnes! She can.','Yes, Agnes'],['Mia','1. 2. 3.','Three steps'],['Mia','…just as if she were IN it.','Just as']],{z:80}),
c5:T.talk(C.deep,B('worried',{arm:'phone'}),[['Mia','What’s the address on the screen?','Could you'],['Mr. Bell','14 Lake Road. No, wait.','Fourteen'],['Mr. Bell','It says DESERT DRIVE.','It says']],{z:74}),
end:T.cards(C.bad,'The same night',[['house','Minnesota','Freezing','A cold man'],['house','Arizona','“Haunted”','And a haunted']]),
turn:T.turn(5,'Find the five','<em>Whose</em> house is it?','And then ask')};
