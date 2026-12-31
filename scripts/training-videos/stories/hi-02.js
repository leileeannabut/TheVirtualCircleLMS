const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),I=(m,x={})=>({who:'nina',mood:m,...x}),O=(m,x={})=>({who:'norman',mood:m,...x}),E=(m,x={})=>({who:'tess',mood:m,...x});
module.exports={
h1:T.who(C.blue,I('worried'),[['A letter',"Nina's got",110],['It’s in the FRIDGE',"She's put",84,Y,'pop'],['She doesn’t know why','She doesn',66]]),
h2:T.mail(C.bad,'Halden Recovery','How were you injured?',[['Who was driving?',"It's from"],['[Please answer in 10 days.]',"She's never"]]),
h3:T.cards(C.black,'What they know',[['cal','The day','','But they'],['heart','Her arm','','They know her'],['who','Her doctor','','They know the name']]),
guess:T.guess('Who told them?',[['lock','It’s a trick','Is it a'],['who','The other driver','Was it the'],['cash','Somebody that her family pays','Or was']]),
c1:T.cards(P,'Three hats',[['heart','Looks after you','','This one looks'],['cash','Pays for it','','This one pays'],['q','Wants it BACK','','And this']]),
c2:T.talk(C.deep,O('worried'),[['Norman','Why does THIS doctor cost more?','Why does'],['','She isn’t on the list.',"She isn't"],['Norman','She should wear a BADGE.','She should']],{z:62}),
c3:T.talk(C.blue,O('calm',{arm:'phone'}),[['Norman','It’s got a family on it.',"It's got a"],['Norman','They’re on a beach.',"They're on"],['','Norman, turn it OVER.','Norman, turn']],{z:64}),
c4:T.who(C.deep,E('worried'),[['This is Tess','This is Tess',110],['400 files, 1 cactus',"She's got",76],['“She’s a THIEF!”','Everybody',84,Y,'pop']]),
c5:T.talk(C.black,D('worried'),[['Dana','If it’s a trick,',"If it's"],['Dana','WHO’S going to answer?',"who's going"]],{z:76}),
pen:T.who(C.bad,O('happy'),[['Norman’s got a pen','And in the',90],['Question 1… Question 2…',"He's started",68,Y]]),
turn:T.turn(5,'Find the five','<em>Who</em> told them?','And then ask')};
