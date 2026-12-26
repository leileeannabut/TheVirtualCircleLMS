const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'gloria',mood:m,arm:'phone',...x}),D=(m,x={})=>({who:'drlin',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('worried'),[['A lovely voice',"It's a lovely",92],['“I’m Marta’s mother.”',"I'm Marta's",76],['She’s CRYING',"She's crying",88,Y]]),
h2:T.steps(C.deep,'She knows…',[['Marta’s birthday',"She knows Marta's"],['Her address','She knows her address'],['That her son was a tree','She knows that']]),
h3:T.talk(C.bad,V('worried'),[['The voice','I just want to know if she’s all right.','I just'],['The voice','Does she COME to you?','Does she']],{z:82}),
guess:T.guess('Who’s on the phone?',[['warn','She’s pretending','Is she pretending'],['heart','She’s really her mother','Is she really'],['q','It doesn’t matter',"Or doesn't"]]),
c1:T.talk(C.blue,M('happy'),[['Mia','There’s a baker, with a parrot…',"There's a baker"],['Mia','I didn’t say his NAME!',"I didn't"],['Her friend','How many bakers have got a PARROT?','How many']],{z:76}),
c2:T.who(C.deep,M('worried'),[['The WRONG Marta',"Mia's sent",88],['Nobody’s seen it',"Nobody's seen",76],['She tells her manager','She picks',68,Y]]),
c3:T.talk(C.blue,V('calm'),[['The voice','If she didn’t come, you’d say NO.','If she'],['Mia','I say the same thing to EVERYBODY.','So Mia']],{z:84}),
c4:T.cards(C.black,'Two messages',[['mail','WHERE is my RECEIPT?!','5 red flags','Where is'],['heart','It’s got much worse.','“Sorry to bother you.”',"It's got"]]),
c5:T.talk(C.deep,D('calm',{arm:'phone'}),[['The screen','Delivered.','It says'],['Mia','Delivered to WHAT?','Delivered to'],['Dr. Lin','I HAVE it.','I have']],{z:96}),
end:T.who(C.bad,M('worried'),[['Marta doesn’t know',"Marta doesn't",80],['She’s here on FRIDAY',"She's coming",76,Y]]),
turn:T.turn(5,'Find the five','<em>Whose</em> story is it?','And then ask')};
