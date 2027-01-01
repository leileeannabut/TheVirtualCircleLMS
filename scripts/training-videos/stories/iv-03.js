const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'pettigrew',mood:m,...x}),A=(m,x={})=>({who:'augie',mood:m,...x}),F=(m,x={})=>({who:'ferris',mood:m,...x}),D=(m,x={})=>({who:'delphine',mood:m,...x});
module.exports={
h1:T.who(C.night,K('worried',{arm:'phone'}),[['It rains for two days','It rains',80],['6:10 in the morning','And at ten',80],['Water in my KITCHEN, dear!',"There's water",74,Y]]),
h2:T.who(C.night,A('worried',{arm:'phone'}),[['The other line rings','And then',80],['It’s Augie, next door',"It's Augie",80],['Four inches, TOO',"And he's got",88,Y]]),
h3:T.cards(C.bad,'The same, and the same',[['house','The same street','Next door',"It's the same street"],['moon','The same night','The same rain',"And it's the same"],['q','One new floor. One NOTHING','Why?','One gets']]),
guess:T.guess('What’s the difference?',[['form','One of them forgot to pay','Did one'],['star','One’s got flood insurance','Has one'],['lens','It isn’t the SAME WATER','Or is it']]),
c1:T.talk(C.deep,K('happy',{arm:'phone'}),[['Mrs. Pettigrew','It’s quite pleasant.',"It's quite"],['Mrs. Pettigrew','It’s like the SEASIDE.',"It's like"],['Mia','Please get on a chair!','Please get']],{z:80}),
c2:T.cards(C.blue,'What happened?',[['form','Mrs. Pettigrew','FLOOD','Ferris writes'],['form','Augie','FLOOD','Flood'],['q','Who SAID so?','It’s on the news','Who said']]),
c3:T.cards(C.black,'Two kitchens',[['warn','Augie’s is BROWN','Under the back door',"Augie's water"],['pic','There’s a FROG','It’s looking at him',"There's a frog"],['lens','Next door','You can count the tiles','And next door']]),
c4:T.talk(C.deep,A('worried',{arm:'phone'}),[['The letter','No.','The letter'],['Augie','Cancel it. ALL of it!','Cancel it'],['Mia','Nothing’s canceled yet.',"Nothing's"]],{z:80}),
c5:T.talk(C.blue,F('calm',{arm:'phone'}),[['Ferris','Hers will be a no, too.','Hers will'],['Ferris','Shall I tell her?','Shall I'],['Mia','Did the adjuster SAY so?','Is that']],{z:78}),
end:T.cards(C.bad,'The same rain',[['lens','4 inches','And 4 inches','Four inches'],['moon','One storm','One street','The same rain'],['house','Her steps are DRY','All five of them','But her']]),
turn:T.turn(5,'Find the five','Why was it so <em>pleasant?</em>','And then ask')};
