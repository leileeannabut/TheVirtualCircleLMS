const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),I=(m,x={})=>({who:'nina',mood:m,...x}),V=(m,x={})=>({who:'alvarez',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('happy'),[['Mr. Alvarez','This is',110],['He plays the piano','He plays',80],['A bus hit his car','And a bus',84,Y]]),
h2:T.cards(C.deep,'',[['heart','A new hip','',"He's got"],['house','A week in the hospital','',"He's had"]]),
h3:T.who(C.black,M('worried'),[['Medicare paid…','And he',90],['$0.00','Zero dollars',180,Y,'pop']]),
free:T.talk(C.win,V('happy'),[['Mr. Alvarez','It was FREE!','It was free'],['Mr. Alvarez','I’ve chosen a piano.',"He's already"]],{z:80}),
guess:T.guess('Who paid for the hip?',[['no','Nobody has yet','Has nobody'],['warn','The portal’s wrong','Is the portal'],['q','Somebody else','Or did']]),
c1:T.talk(C.blue,D('worried'),[['Mr. Alvarez','So the bus company doesn’t have to pay!','So the bus'],['Dana','They’d LOVE that.',"They'd love"],['Dana','Please never say it again.','Please never']],{z:58}),
c2:T.cards(P,'Medicare’s money',[['cash','It pays now','','Medicare pays'],['q','There’s a string on it','','But there'],['no','It pulls the string','','And one day']]),
c3:T.steps(C.deep,'The Medicare portal',[['A warning page',"There's a warning"],['A page about the warning page',"There's a page"],['Mr. Alvarez: $0.00','And then']]),
c4:T.talk(C.bad,D('worried'),[['Dana','They had TWELVE months.','They had'],['Dana','It’s been fourteen.',"It's been"],['Dana','And now they’d like HER to pay?','And now']],{z:62}),
c5:T.talk(C.blue,I('worried'),[['Nina','They’re the same WORD!',"They're the"],['','CARE is for age.','Care is'],['','AID is for help.','Aid is']],{z:74}),
turn:T.turn(5,'Find the five','What’s in his <em>wallet</em>?','And then ask')};
