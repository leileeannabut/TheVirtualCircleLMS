const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'clem',mood:m,...x}),H=(m,x={})=>({who:'rhea',mood:m,...x}),O=(m,x={})=>({who:'ngo',mood:m,...x});
module.exports={
h1:T.who(C.blue,H('happy'),[['Waffles is in the bath','Waffles is',84],['Covered in FOAM',"He's covered",84,Y,'pop'],['And outside… ring!','And outside',70]]),
h2:T.talk(C.deep,O('worried',{arm:'phone'}),[['Muddy Paws','We MISS you, Waffles!','We miss'],['Muddy Paws','It’s been too long!',"It's been"],['Mr. Ngo','But I can HEAR him.','But he can']],{z:76}),
h3:T.cards(C.bad,'The rule',[['ok','He came','“Thank you!”','If the dog'],['no','He didn’t','“We miss you!”',"If he didn't"],['q','But he CAME','','But he did']]),
guess:T.guess('Who told it that he hadn’t?',[['dog','It’s the wrong Waffles','Is it the wrong'],['form','Rhea forgot to write it','Did Rhea'],['lens','It couldn’t read what she wrote','Or could']]),
c1:T.talk(C.blue,K('worried'),[['Clem','No CATS.','No cats'],['Mia','Do people BOOK cats?','Do people'],['Clem','Look at my arm.','And he shows']],{z:86}),
c2:T.cards(C.deep,'Two roads',[['ok','He came','Say thank you','He came'],['no','He didn’t','Say we miss him',"or he didn't"],['q','Anybody else?','','And who else']]),
c3:T.sheet(C.blue,'Rhea’s notes',['Dog','Status'],[['Duke','Came'],['Pip','came, such a sweetie!!'],['Olive','CAME (bit me)']],{marks:[[0,1,0.01,Y],[1,1,'Came, such',Y],[2,1,'Came, bit',Y]]}),
c4:T.talk(C.deep,K('worried'),[['Clem','We’ve got FOUR Waffleses.',"We've got"],['Mia','There’s only ONE of him.',"There's only"],['Mia','He’s had four baths.',"He's had"]],{z:78}),
c5:T.talk(C.blue,H('calm'),[['Rhea','He only got here at ELEVEN.','He only'],['Rhea','I hadn’t even got his EARS wet!',"I hadn't"]],{z:84}),
end:T.who(C.bad,M('worried'),[['11 more this week','And eleven',100],['“We miss you!”',"Somebody's told",100,Y,'pop']]),
turn:T.turn(5,'Find the five','What did the rule <em>really</em> say?','And then ask')};
