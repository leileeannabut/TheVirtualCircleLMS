const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),O=(m,x={})=>({who:'leo',mood:m,...x}),K=(m,x={})=>({who:'crane',mood:m,...x});
module.exports={
h1:T.who(C.deep,K('calm'),[['This is Mr. Crane','This is',96],['He’s got a picture',"He's got",76],['of the INSIDE of Leo’s head','of the inside',62,Y]]),
h2:T.cards(C.win,'The scan',[['ok','Bones','fine',"And it's"],['ok','Blood','none',"There isn't"],['ok','“Perfect”','','with it']]),
h3:T.who(C.bad,O('worried'),[['He can’t smell bread','But Leo',76],['He can’t smell smoke',"He can't smell smoke",76],['He can’t smell ANYTHING',"He can't smell anything",68,Y,'pop']]),
guess:T.guess('Why can’t he smell?',[['no','The picture’s wrong','Is the picture'],['talk','He’s making it up','Is he making'],['lens','It can’t see it','Or is there']]),
c1:T.talk(C.blue,A('happy'),[['Grace','This is Kevin.','This is Kevin'],['Grace','C is for the NECK.','C is'],['Grace','Count down, dear.','Count down']],{z:74}),
c2:T.talk(C.deep,D('calm'),[['Dana','A photo of a radio: does it WORK?','If I'],['','No.','No'],['','You’d have to turn it on.',"You'd have"]],{z:66}),
c3:T.steps(C.black,'An egg in a jar',[['She pushes it','She pushes'],['It hits the BACK','It hits the back'],['Then it hits the FRONT','And then it hits']]),
c4:T.talk(C.blue,O('calm'),[['','Did you hurt anything else?','Did you'],['Leo','No.','No'],['Leo','Well… it CLICKS.','Well']],{z:72}),
c5:T.talk(C.deep,M('worried'),[['','Who SAID that?','Who said'],['','Me.','Me'],['','And an EGG.','And an egg']],{z:84}),
end:T.cards(C.bad,'“A perfect picture”',[['pic','The picture’s lying','','So the picture'],['q','Or Leo is','','Or Leo']]),
turn:T.turn(5,'Find the five','What can’t a picture <em>see</em>?','And then ask')};
