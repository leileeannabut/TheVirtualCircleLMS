const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'clem',mood:m,...x}),H=(m,x={})=>({who:'rhea',mood:m,...x}),O=(m,x={})=>({who:'ngo',mood:m,...x});
module.exports={
h1:T.talk(C.night,O('happy',{arm:'phone'}),[['10:20 PM','Thank you, Waffles!','Thank you'],['Mr. Ngo','That’s NICE.',"That's nice"]],{z:92}),
h2:T.phone(C.night,'Muddy Paws',[['Thank you, Waffles!','Thank you'],['Thank you, Waffles!',.8]],[['10:30 PM','Half past'],['10:40 PM','Twenty to'],['10:50 PM…',.93]]),
h3:T.who(C.bad,O('worried',{arm:'phone'}),[['6:00 AM',"It's six",92],['47','forty-seven',230,Y,'pop']]),
guess:T.guess('Who kept pressing the button?',[['table','Rhea’s computer','Was it Rhea'],['link','There are two Zaps','Are there'],['bolt','It was the Zap','Or was it']]),
c1:T.talk(C.blue,K('worried',{arm:'phone'}),[['Clem','DELETE it!','Delete it'],['Clem','Delete ALL of it!','Delete all'],['Mia','No. One switch.','No, says']],{z:88}),
c2:T.who(C.deep,M('calm'),[['0 errors',"There isn't",110],['10:20, 10:30, 10:40…','So she looks',66,Y],['Who DOES that?','Who does',92]]),
c3:T.who(C.blue,M('worried'),[['What did we CHANGE?','What did',84],['One TINY step','It was one',100,Y,'pop'],['“Only 4 minutes”',"It's only",66]]),
c4:T.talk(C.deep,H('happy'),[['Rhea','When he’s done, I put a RIBBON on him.','When I'],['Rhea','So nobody washes him AGAIN.','So nobody']],{z:78}),
c5:T.talk(C.blue,K('happy'),[['Clem','It says REPLAY.','It says'],['Clem','Shall I press it?','Shall I'],['Mia','What will it DO?','What will']],{z:88}),
end:T.cards(C.bad,'',[['ok','Nothing was broken','','Nothing was'],['moon','Nobody was awake','','Nobody was'],['bolt','47 times','','And it pressed']]),
turn:T.turn(5,'Find the last','What was it <em>listening</em> to?','And then ask')};
