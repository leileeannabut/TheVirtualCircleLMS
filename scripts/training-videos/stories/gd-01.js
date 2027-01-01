const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),W=(m,x={})=>({who:'gwen',mood:m,...x}),B=(m,x={})=>({who:'barnaby',mood:m,...x}),D=(m,x={})=>({who:'dolores',mood:m,...x}),R1=(m,x={})=>({who:'perry',mood:m,...x});
module.exports={
h1:T.who(C.blue,R1('calm'),[['“It’s a LOVELY flyer”',"It's a lovely",78],['He’s read it 4 times',"He's read",80],['“How MUCH is it?”','And how much',90,Y]]),
h2:T.talk(C.deep,W('worried'),[['Gwen','It’s ON there!',"It's on there"],['Gwen','There! Look!','She puts'],['Perry','That’s a bit of GRASS.',"that's a bit"]],{z:78}),
h3:T.who(C.bad,M('worried',{arm:'phone'}),[['31 people have called','Thirty-one',78],['“How much is it?”','to ask for',78],['It’s the BIGGEST number on it',"it's the biggest",70,Y]]),
guess:T.guess('Why can’t they find it?',[['lens','They aren’t looking',"Aren't they"],['file','It’s an old flyer','Is it an old'],['q','It’s there, and they can’t SEE it','Or is it there']]),
c1:T.talk(C.blue,W('happy'),[['Mia','What did you ask for?','What did you ask'],['Gwen','I said, make it FUN!','I said'],['Mia','And what should people DO?','And what should']],{z:74}),
c2:T.cards(C.deep,'Which one’s us?',[['star','7 purples','','seven purples'],['file','5 fonts','','five fonts'],['heart','2 worms','One’s got a hat','two worms']]),
c3:T.who(C.win,M('calm'),[['One. Two. Three.','Mia holds',92],['“What did you SEE?”','What did you see',82],['“A dragon”','A dragon',104,Y]]),
c4:T.sheet(C.black,'How different are they?',['The two colors','The number'],[['Black on white','21'],['Exactly the same','1'],['The price, on the grass','?']],{marks:[[0,1,'Different would be',Y],[1,1,'The same would',Y],[2,1,'And she reads',Y]]}),
c5:T.who(C.night,D('calm'),[['A copy, in black and white','Dolores made',70],['The dragon. The grass.',"There's the dragon",76],['And a HOLE',"And there's a hole",104,Y]]),
end:T.who(C.bad,R1('worried'),[['Gwen can see it','Gwen can',84],['Barnaby can see it','Barnaby can',80],['Perry’s telling the TRUTH',"And Perry's",76,Y]]),
turn:T.turn(5,'Find the five','What does Perry <em>see?</em>','And then ask')};
