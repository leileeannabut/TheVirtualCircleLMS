const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),O=(m,x={})=>({who:'leo',mood:m,...x}),V=(m,x={})=>({who:'okoye',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Everybody sends a bill',[['mail','Hospital','','The hospital'],['mail','Therapist','','The therapist'],['mail','Ambulance','1 blanket: $11','The ambulance']]),
h2:T.who(C.deep,V('happy'),[['This is Dr. Okoye','And this is',90],['She’s seen Leo',"She's seen",76],['THREE times','three times',110,Y,'pop']]),
h3:T.steps(C.black,'From Dr. Okoye',[['No bill',"She hasn't sent a"],['No envelope',"She hasn't sent an envelope"],['Nothing',"She hasn't sent anything"]]),
guess:T.guess('Where’s the bill?',[['mail','Lost in the mail','Is it lost'],['clock','They forgot','Did they'],['heart','She doesn’t want his money','Or doesn']]),
c1:T.talk(C.blue,A('calm'),[['Grace','A bill’s a WITNESS.',"A bill's"],['Grace','It says, he was here.','It says'],['','This one says that he was COLD.','And this']],{z:68}),
c2:T.talk(C.deep,O('worried'),[['Leo','Is there a list?','Is there'],['Leo','Finger, foot, NOSE?','Finger'],['Leo','How much is a nose?','How much']],{z:74}),
c3:T.sheet(C.black,'Leo’s bills',['Line','Who','Billed'],[['7','Core PT','$6,960'],['8','Imaging','$2,100'],['9','Dr. Okoye','?']],{marks:[[0,2,'Line seven',G],[1,2,'Line eight',G],[2,2,"And there's",R]]}),
c4:T.talk(C.blue,D('happy'),[['Dana','This slice is for the hospital.','This slice'],['Dana','This one’s ME.',"This one's"],['Dana','And this is YOU.','And this']],{z:68}),
c5:T.talk(C.deep,A('happy'),[['The bill','Newborn hearing test: $210','Newborn'],['Grace','Has Leo had a BABY?','Has Leo']],{z:74}),
end:T.who(C.bad,M('worried',{arm:'phone'}),[['Ring… ring…','Mia picks',96],['It isn’t the office',"It isn't",76],['It’s DR. OKOYE',"It's Doctor",92,Y,'pop']]),
turn:T.turn(5,'Find the five','Why is it <em>zero</em>?','And then ask')};
