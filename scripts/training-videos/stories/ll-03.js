const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),H=(m,x={})=>({who:'hugo',mood:m,...x}),D=(m,x={})=>({who:'nadia',mood:m,...x});
module.exports={
h1:T.who(C.black,D('worried'),[['It goes to SLEEP',"Nadia's car",100],['on the freeway','on the freeway',76],['Her daughter COUNTS','She counts',84,Y,'pop']]),
h2:T.talk(C.blue,H('happy'),[['Hugo','Our mechanic drove it himself.','Our mechanic'],['Hugo','It ran like a DREAM.','It ran']],{z:80}),
h3:T.steps(C.bad,'Who’s lying?',[['Not Nadia','Nadia isn'],['Not Hugo','Hugo isn'],['Not the mechanic','The mechanic isn']]),
guess:T.guess('How can both be true?',[['q','A different car','Was it'],['who','It only does it to Nadia','Does it'],['clock','He fixed it, and forgot','Or did']]),
c1:T.cards(C.blue,'Three yellow papers',[['q','Estimate','What they thought','What they thought'],['form','Work order','What you asked for','What you asked'],['star','Closed order','What HAPPENED','What happened']]),
c2:T.sheet(C.deep,'Repair order 41207',['Line','You pay','Type'],[['A','$0.00','W']],{marks:[[0,1,'Zero dollars',R],[0,2,'Look at',G]]}),
c3:T.talk(C.black,M('happy'),[['The paper','…lost power on freeway AGAIN','Customer states'],['Mia','WHO wrote “again”?','Who wrote']],{z:80}),
c4:T.talk(C.blue,A('happy',{arm:'phone'}),[['The paper','Could not duplicate','Could not'],['Grace','My KNEE does that, dear.','My knee'],['Grace','It never hurts at the doctor’s.','It never']],{z:70}),
c5:T.talk(C.deep,H('worried'),[['Hugo','What should I write?','What should'],['Hugo','That it broke, when it DIDN’T?','That it broke']],{z:80}),
end:T.who(C.bad,M('worried'),[['2 small numbers','There are two',100],['Nobody’s looked',"Nobody's",84,Y],['since June','since June',68]]),
turn:T.turn(5,'Find the five','How <em>far</em> did he drive?','And then ask')};
