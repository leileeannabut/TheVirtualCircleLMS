const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),I=(m,x={})=>({who:'nina',mood:m,...x}),O=(m,x={})=>({who:'norman',mood:m,...x}),E=(m,x={})=>({who:'tess',mood:m,...x});
module.exports={
h1:T.who(C.blue,I('calm'),[['The case is over',"Nina's case",84],['$40,000','Forty thousand',140,Y,'pop'],['It’s all there is',"That's everything",72]]),
h2:T.who(C.black,I('worried'),[['For Nina: $10,300','When everybody',84],['She can’t lift her arm','And she can',72,Y]]),
h3:T.talk(C.bad,M('worried',{arm:'phone'}),[['The plan','We want $9,200.','Her dad'],['','Please take less.','Please take'],['The plan','NO.','No']],{z:74}),
h4:T.cards(C.deep,'',[['no','6 years','“No.”','In six'],['ok','August 5','“YES.”','And then']]),
guess:T.guess('Why did they say yes?',[['heart','They felt sorry for her','Did they feel'],['moon','They got tired of Mia','Did they get'],['file','It was in their own rules','Or was']]),
c1:T.who(C.blue,M('calm'),[['Not the big company',"It isn't",76],['It’s the PORT',"It's the port",110,Y,'pop'],['Whose rules?','So whose',76]]),
c2:T.cards(P,'',[['heart','The same arm','','The same arm'],['form','The same bill','','The same bill'],['q','A different answer','','A different card']]),
c3:T.talk(C.deep,E('calm',{arm:'phone'}),[['Tess','Your letter’s nice.','Your letter'],['Tess','There isn’t a box for SAD.','But there'],['Tess','Where’s the math?',"Where's the"]],{z:66}),
c4:T.talk(C.blue,O('calm'),[['Norman','There’s some PIP.','It says'],['Norman','Is it a kind of APPLE?','Is it a']],{z:80}),
c5:T.talk(C.deep,D('calm'),[['','112 pages?','A hundred'],['Dana','Find me ONE sentence.','Find me'],['Dana','Any sentence that helps.','Any']],{z:70}),
night:T.steps(C.black,'2:00 AM',[['Page 41…','Page forty-one'],['Page 42…','Page forty-two'],['Page 43…','Page forty-three']]),
turn:T.turn(5,'Find the last','What’s on <em>page 44</em>?','And then ask')};
