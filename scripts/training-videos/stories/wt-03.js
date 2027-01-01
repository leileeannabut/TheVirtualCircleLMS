const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'6:00 in the evening',[['form','Coco writes the page','Every evening','Every evening'],['star','Tomorrow’s bake','Sourdough!','Tomorrow'],['lens','It’s right','She checks it',"And it's right"]]),
h2:T.cards(C.night,'7:00 in the morning',[['house','She opens the shop','Every morning','And every morning'],['clock','It’s YESTERDAY’S','It says rye',"And it's yesterday"],['form','Her words are gone','All of them','All her']]),
h3:T.who(C.bad,K('worried',{arm:'phone'}),[['NINE days',"It's been",110],['She’s asked everybody',"She's asked",76],['Nobody’s touched it',"And nobody",80,Y]]),
guess:T.guess('Who keeps putting yesterday back?',[['folder','An old backup','Is it an'],['moon','Somebody’s getting in','Is somebody'],['heart','Somebody’s HELPING','Or is somebody']]),
c1:T.talk(C.deep,K('worried',{arm:'phone'}),[['Coco','It says, “click My Sites”.','The help'],['Coco','I haven’t GOT a My Sites!',"I haven't"],['Mia','There are two of them.','There are']],{z:76}),
c2:T.who(C.blue,K('worried'),[['It’s May',"It's May",90],['And it’s SNOWING',"And it's snowing",90],['31 plugins','Thirty-one',100,Y]]),
c3:T.cards(C.black,'The history',[['form','Somebody saves it','Every night','Somebody'],['moon','3:10 AM','Ten past three',"It's ten"],['who','“I was ASLEEP!”','says Coco','I was']]),
c4:T.talk(C.deep,K('happy',{arm:'phone'}),[['Mia','Who uses “admin”?','Who uses'],['Coco','Just us.','Just us'],['Coco','Oh, and my COUSIN.','Oh, and']],{z:84}),
c5:T.who(C.black,M('worried'),[['Two windows','Mia opens',90],['She changes ONE number','She only',76],['And then she sees it','And then',80,Y]]),
end:T.cards(C.bad,'So who was it?',[['clock','6:00 PM','It’s right','The page'],['clock','7:00 AM','It’s wrong',"It's wrong"],['who','Nobody’s lying','Nobody at all','And nobody']]),
turn:T.turn(5,'Find the five','Who’s awake at <em>3:10?</em>','And then ask')};
