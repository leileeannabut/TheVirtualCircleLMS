const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),J=(m,x={})=>({who:'joyb',mood:m,...x});
module.exports={
h1:T.who(C.blue,J('happy'),[['This is Joy','This is',110],['Mia’s cousin',"She's Mia's",88],['She wants a JOB','She wants',84,Y]]),
h2:T.who(C.deep,J('calm'),[['A lovely letter',"She's written",88],['Not one mistake',"There isn't",80],['Sent 39 times',"She's sent",92,Y]]),
h3:T.who(C.bad,J('worried'),[['0 answers',"Nobody's answered",170,Y,'pop'],['Not even a “no”',"Nobody's even",80]]),
guess:T.guess('Why doesn’t anybody answer?',[['star','Not enough experience',"Hasn't she"],['who','Too many people','Are there'],['mail','They can tell she didn’t read it','Or can']]),
c1:T.talk(C.blue,J('worried'),[['Mia','You’re giving somebody your KEYS.','Imagine'],['Joy','Will she steal my SPOONS?','Will she'],['Mia','That’s what they’re all asking.',"That's what"]],{z:80}),
c2:T.talk(C.deep,J('calm'),[['Joy','I JUST answered the phone.','I just'],['Mia','Sixty times a DAY.','Sixty'],['Mia','And there were two BRIDES.','And there']],{z:86}),
c3:T.talk(C.blue,J('worried'),[['Joy','Three years as a legal VA.','Three years'],['Mia','Tell me about one of your CASES.','Tell me about one'],['Mia','Now tell me about the BRIDES.','Now tell']],{z:80}),
c4:T.who(C.deep,J('worried'),[['6 seconds',"You've got",140],['“She’s an individual.”',"She's an",72],['“She’s SEEKING.”',"And she's",84,Y]]),
c5:T.talk(C.black,J('happy',{arm:'phone'}),[['Joy','I GOT ONE! 🎉','I got'],['Joy','I start TOMORROW!','I start'],['Joy','I just have to pay $45…','I just have']],{z:94}),
end:T.who(C.bad,J('worried'),[['5 more weeks',"She's got",110],['This is number 40','This is number',84,Y]]),
turn:T.turn(5,'Find the five','Read it to the <em>bottom</em>.','And then,')};
