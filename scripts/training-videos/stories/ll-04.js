const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'nadia',mood:m,...x});
module.exports={
h1:T.who(C.blue,D('happy',{arm:'phone'}),[['4 visits','Nadia took',120],['She remembers them ALL','She remembers',72],['even the cookie','She even',72,Y]]),
h2:T.steps(C.deep,'The washing line',[['June','June'],['July','July'],['September','September'],['November','November']]),
h3:T.who(C.bad,M('worried'),[['A tiny line','And at the bottom',84],['“See RO 42903”','See R O',100,Y,'pop'],['It isn’t one of the four',"It isn't",68]]),
guess:T.guess('What’s RO 42903?',[['q','Somebody else’s car','Is it'],['clock','She forgot','Did Nadia'],['key','Somebody else took it in','Or did']]),
c1:T.who(C.blue,M('happy'),[['Not four papers',"It isn't",80],['It’s a YEAR',"It's a year",110],['August?','So what',110,Y,'pop']]),
c2:T.talk(C.deep,A('happy',{arm:'phone'}),[['The papers','It’s slow. It hesitates. It stalled.',"It's slow"],['Grace','You’re tired, you yawn, you fall asleep.',"You're tired"],['Grace','How many PEOPLE is that?','How many']],{z:64}),
c3:T.talk(C.blue,M('calm'),[['Mia','Four.','Four'],['Mia','Or three.','Or three'],['Mia','It’s BOTH.',"It's both"]],{z:92}),
c4:T.talk(C.deep,D('calm',{arm:'phone'}),[['Nadia','It was waiting for a part.','It was waiting'],['Mia','Where were YOU?','Where were'],['Nadia','On the BUS.','On the bus']],{z:78}),
c5:T.talk(C.black,D('worried',{arm:'phone'}),[['Mia','Did you go in, in August?','Did you'],['Nadia','I COULDN’T have.','I couldn'],['Nadia','I was in the hospital.','I was in']],{z:78}),
end:T.talk(C.bad,D('worried',{arm:'phone'}),[['Mia','So who had your CAR?','So who'],['Nadia','…','And there']],{z:92}),
turn:T.turn(5,'Find the five','Who had the <em>keys</em>?','And then ask')};
