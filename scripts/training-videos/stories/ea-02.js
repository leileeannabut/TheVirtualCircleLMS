const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['Not sure? ASK',"When Mia isn't",96],['Monday: 1 question','So on Monday',80],['No answer',"And there's no",100,Y]]),
h2:T.big(C.deep,[['Tuesday: 8','On Tuesday',110],['Thursday: 31','By Thursday',140,Y,'pop'],['Replies: 0',"And there isn't",110]]),
h3:T.who(C.bad,A('mchen','worried',{arm:'phone'}),[['“I ANSWERED you.”','I answered you',90],['“ALL of them.”','I answered all',110,Y]]),
guess:T.guess('Where did the answers go?',[['mail','They’re in the junk','Are they'],['warn','She’s cross','Is she cross'],['q','She answered. Just not to MIA','Or did']]),
c1:T.steps(C.blue,'31 questions',[['9: “We’re out of paper. Should I buy some?”','Number nine'],['It’s $14',"It's fourteen"],['12: “There’s a LAWSUIT”','Number twelve']]),
c2:T.talk(C.deep,A('bernard','happy',{arm:'phone'}),[['Mia','How do YOU ask her things?','How do'],['Bernard','I don’t ask her. I TELL her.',"I don't"],['Bernard','And she says YES.','And she says']],{z:86}),
c3:T.who(C.blue,A('mchen','worried'),[['He called her HIMSELF','The man',74],['In front of 6 people','In front',74],['It was number 12','It was number',90,Y]]),
c4:T.who(C.deep,M('worried'),[['31 questions','So Mia counts',96],['She already KNEW 26',"she'd already",80,Y]]),
c5:T.talk(C.blue,A('mchen','calm'),[['Maria','(Oh, yes. The QUIET one.)','She thinks'],['The elevator','DING!','The doors'],['4 people','Maria! Have you got a minute?','And there are']],{z:92}),
end:T.who(C.bad,M('worried'),[['Until 5:00',"The hotel's",120],['It’s 4:50',"It's ten",130,Y]]),
turn:T.turn(5,'Find the five','Yes, with <em>one thumb</em>.','And then,')};
