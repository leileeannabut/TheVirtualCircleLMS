const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('tomc','worried',{arm:'phone'}),[['A truck',"There's a truck",130],['A clipboard',"And there's a man",110],['“Where do you want them?”','Where do',68,Y,'pop']]),
h2:T.big(C.deep,[['CHAIRS',"They're chairs",170],['ORANGE ones',"They're orange",130,Y,'pop'],['200 of them','And there are',130]]),
h3:T.talk(C.bad,A('tomc','worried'),[['Tom','Who said YES to this?','Who said'],['Everybody','Not me.','Not me'],['Everybody','Not ME.','And they']],{z:100}),
guess:T.guess('Who ordered the chairs?',[['who','One of them did','Did one'],['cash','The chair man tricked them','Did the chair'],['ai','SomeTHING said that they did','Or did']]),
c1:T.talk(C.blue,M('worried'),[['Mia','Who’s THAT?',"There's somebody"],['The chair man','Hello! I’m from the CHAIRS!','Hello'],['The chair man','It’ll only take two minutes!','He said']],{z:92}),
c2:T.steps(C.deep,'Who agreed?',[['A biscuit for everybody','He gives'],['They all NOD','And they all'],['Nodding isn’t YES','But nodding']]),
c3:T.steps(C.blue,'What a noise',[['A leaf blower',"There's a leaf"],['Somebody’s eating crisps',"Somebody's"],['Maria says 9 words','And Maria'],['Mia hears 7','Mia hears']]),
c4:T.cards(C.deep,'The robot’s notes',[['ai','It wrote it ALL','every word','But the robot'],['form','Headings','so neat',"It's got headings"],['star','Bullet points','so it must be TRUE',"It's got bullet"]]),
c5:T.talk(C.blue,A('tomc','worried',{arm:'phone'}),[['Tom','There’s no MONEY for chairs.',"there's no money"],['Priya','The new office HAS chairs.','the new office'],['Both','Nobody ASKED me!',"has got chairs"]],{z:78}),
end:T.who(C.bad,A('tomc','worried'),[['$46,000','Forty six',140],['“Who’s SIGNING?”',"Who's signing",90,Y]]),
turn:T.turn(5,'Find the five','Play the <em>recording</em>.','And then,')};
