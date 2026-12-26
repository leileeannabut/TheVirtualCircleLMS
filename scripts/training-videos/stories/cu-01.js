const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.talk(C.blue,A('barlow','happy',{arm:'phone'}),[["Mr. Barlow",'Could you order some lunch?','Could you'],["Mr. Barlow",'There are FIFTEEN of us.','There are fifteen']],{z:88}),
h2:T.who(C.deep,M('happy',{arm:'phone'}),[['She can DO that!','She can',96],['The pizza place','She calls',92],['15 pizzas, please','The boy',92,Y]]),
h3:T.big(C.bad,[['A van','An hour',100],['ANOTHER van','And then there',110],['50','fifty pizzas',300,Y,'pop']]),
guess:T.guess('Who got it wrong?',[['who','The boy','Was it the boy'],['phone','Mia','Was it Mia'],['q','They’re both RIGHT','Or are']]),
c1:T.talk(C.blue,M('happy',{arm:'phone'}),[['Mia','HOWDY! Whaddaya wanna order?','Howdy'],['Joy','WHO is this?','Who is'],['Joy','*click*','She hangs']],{z:92}),
c2:T.talk(C.deep,M('worried',{arm:'phone'}),[['Mia','Hihellogoodmorning idliketoorder','Hihello'],['Her mother','BREATHE.','Breathe'],['Her mother','Where’s the FIRE?',"Where's the"]],{z:80}),
c3:T.steps(C.blue,'In the bathroom mirror',[['File','File.'],['Pile','Pile.'],['“Who are you BITING?”','Who are']]),
c4:T.talk(C.deep,A('grace','calm',{arm:'phone'}),[['Grace','Every word’s got a LOUD bit, dear.','Every word'],['Grace','Put it in the wrong place…','Put it'],['Grace','And it’s ANOTHER word.',"And it's"]],{z:80}),
c5:T.talk(C.blue,A('joyb','happy'),[['Mia','I don’t say UM!',"I don't"],['Mia','Um.','Um.'],['Joy','TWELVE.','Twelve']],{z:110}),
end:T.who(C.bad,A('barlow','calm',{arm:'phone'}),[['Tomorrow: 15 again',"There's another",80],['“Shall I ask somebody ELSE?”','Shall I',68,Y]]),
turn:T.turn(5,'Find the five','Say it <em>out loud</em>.','And then say')};
