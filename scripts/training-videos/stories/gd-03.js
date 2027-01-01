const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),W=(m,x={})=>({who:'gwen',mood:m,...x}),B=(m,x={})=>({who:'barnaby',mood:m,...x}),D=(m,x={})=>({who:'dolores',mood:m,...x}),R1=(m,x={})=>({who:'perry',mood:m,...x});
module.exports={
h1:T.who(C.blue,W('worried'),[['A plumber’s van',"There's a plumber",88],['There’s a worm on it',"And there's a worm",80],['It’s GWEN’S worm',"And it's Gwen",88,Y]]),
h2:T.talk(C.deep,R1('calm'),[['Gwen','I’ve had mine for TWO years.',"I've had mine for two"],['Perry','I’ve had mine for THREE.',"I've had mine for three"],['Gwen','…','And they look']],{z:76}),
h3:T.who(C.bad,M('worried'),[['It’s the same smile',"It's the same",82],['Nobody copied ANYBODY','And nobody',78],['And tomorrow: 9 FEET wide','And tomorrow',72,Y]]),
guess:T.guess('Whose worm is it?',[['who','Her cousin copied the van','Did her cousin'],['star','Perry copied the mini golf','Did Perry'],['lens','They both FOUND him','Or did they both']]),
c1:T.talk(C.blue,W('happy'),[['Gwen','Can he be more WORMY?','Can he be'],['Gwen','And make it POP!','And make it pop'],['Mia','What’s BOTHERING you?',"what's bothering"]],{z:80}),
c2:T.who(C.win,B('worried'),[['40 new shirts','Forty new',92],['The worm’s in a white box',"And the worm's",72],['“He’s on TELEVISION”','He looks like',82,Y]]),
c3:T.talk(C.deep,D('calm'),[['Dolores','I’ve stopped your flyers.',"I've stopped"],['Dolores','There’ll be a white line.',"There'll be"],['Dolores','Give me something to CUT.','Give me']],{z:78}),
c4:T.talk(C.night,R1('happy'),[['Perry','My niece made him.','My niece'],['Perry','She typed in WORM.','She typed'],['Mia','Typed it in WHERE?','typed it in where']],{z:82}),
c5:T.talk(C.blue,W('worried',{arm:'phone'}),[['Cousin','It’s on my old laptop.',"It's on my old"],['Gwen','And WHERE’S the laptop?',"And where's the laptop"],['Cousin','You know that RIVER?','You know that']],{z:78}),
end:T.who(C.bad,W('worried'),[['It isn’t Perry’s fault',"It isn't Perry",80],['It isn’t her cousin’s',"It isn't her cousin",80],['So WHOSE is he?','So who does',92,Y]]),
turn:T.turn(5,'Find the five','What did they both <em>type?</em>','And then ask')};
