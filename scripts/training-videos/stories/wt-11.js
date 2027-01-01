const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bram',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x}),V=(m,x={})=>({who:'sveta',mood:m,...x}),L=(m,x={})=>({who:'mrlund',mood:m,...x});
module.exports={
h1:T.who(C.blue,B('happy'),[['10 YEARS OLD',"The bakery's",110,Y,'pop'],['A mug for every customer','And Bram',76],['With a little owl on it',"It's got",64]]),
h2:T.cards(C.deep,'',[['table','The report','212 customers','The report'],['pay','Bram buys','212 mugs','So he buys'],['who','Who comes?','Everybody','And everybody']]),
h3:T.big(C.bad,[['Every name’s ticked off.','Every name',90],['Nobody’s missing.',"Nobody's",90],['32 mugs left','And there are',190,Y,'pop']]),
guess:T.guess('Who are they for?',[['house','Customers who’ve moved away','Have some'],['type','Somebody typed it wrong','Did somebody'],['q','It counted something else','Or did it']]),
c1:T.talk(C.blue,V('calm',{arm:'phone'}),[['Sveta','The report’s right.',"The report's"],['Sveta','212 rows.','There are two'],['Mia','Rows of WHAT?','Rows of']],{z:82}),
c2:T.talk(C.deep,V('happy',{arm:'phone'}),[['Sveta','Here’s a door that only LOOKS.',"Here's a door"],['Sveta','You can’t break anything.',"You can't"],['Sveta','I’ve tried.',"I've tried"]],{z:74}),
c3:T.talk(C.blue,L('happy',{arm:'phone'}),[['Mr. Lund','I only came in for my RYE.','I only'],['Mr. Lund','Nobody told me there was a party!','Nobody told'],['His email','NULL',"There's nothing"]],{z:66}),
c4:T.talk(C.deep,K('worried',{arm:'phone'}),[['Coco','I washed 90 CUPS.','I washed'],['Coco','We didn’t have 90 people.',"We didn't"],['Coco','Bram had ELEVEN coffees.','Bram had']],{z:74}),
c5:T.cards(C.black,'Two tables',[['who','Customers','Their names','I put'],['pay','Orders','What they bought','two tables'],['link','Together','Everybody does it','Everybody does']]),
end:T.who(C.bad,B('worried'),[['The report’s true',"The report's",84],['The list’s right',"The list's",84],['And a BOX of mugs',"And there's",88,Y]]),
turn:T.turn(5,'Find the five','212 <em>what</em>?','And then ask')};
