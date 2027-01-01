const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bram',mood:m,...x}),V=(m,x={})=>({who:'sveta',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x});
module.exports={
h1:T.mail(C.night,'Night Owl Bakery','FREE CAKE!',[['Click here!','Click here'],['[Nobody at the bakery wrote this.]','And nobody','And nobody']]),
h2:T.talk(C.deep,B('worried',{arm:'phone'}),[['Bram','I’ve changed the PASSWORD!',"I've changed"],['Bram','Three times!','Three times'],['New email','FREE CAKE!',"And there's"],['Bram','FOUR times!','Four times']],{z:66}),
h3:T.who(C.bad,M('worried'),[['Nobody told the password','Nobody told',70],['A code on his phone',"There's a code",74],['So HOW?','So how',130,Y]]),
guess:T.guess('How are they doing it?',[['key','Somebody guessed the password','Did somebody guess'],['who','Somebody in the team','Did somebody in'],['house','There’s another door','Or is']]),
c1:T.sheet(C.blue,'Who’s logged in?',['Who','Where'],[['Bram','The bakery'],['Mia','Manila'],['(nobody else)','']],{marks:[[0,0,"There's Bram",G],[1,0,"There's Mia",G],[2,0,'And there',Y]]}),
c2:T.talk(C.deep,V('worried',{arm:'phone'}),[['Mia','How does the WEBSITE send an email?','How does'],['Mia','Nobody logs in.','Nobody logs'],['Sveta','…oh.','And Sveta']],{z:74}),
c3:T.talk(C.blue,V('worried'),[['Mia','What can it DO?','What can'],['Sveta','Everything.','Everything'],['Mia','When does it stop?','And when'],['Sveta','NEVER.','Never']],{z:68}),
c4:T.talk(C.deep,K('happy'),[['Coco','Bram had a PROBLEM last week.','Bram had'],['Coco','He asked for help.','He asked'],['Coco','He got LOVELY answers.','He got']],{z:72}),
c5:T.talk(C.blue,M('worried',{arm:'phone'}),[['Bram','Shall I DELETE it?','Shall I'],['Mia','In a minute.','In a minute'],['Mia','Something else FIRST.',"There's something"]],{z:76}),
end:T.who(C.bad,B('worried'),[['The front door’s locked','The front',72],['Four times','four times',96],['And they’re STILL going out','And the emails',70,Y]]),
turn:T.turn(5,'Find the five','What did 4,000 bakers <em>see?</em>','And then ask')};
