const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'marta',mood:m,...x}),D=(m,x={})=>({who:'drlin',mood:m,...x});
module.exports={
h1:T.who(C.blue,A('worried',{arm:'phone'}),[['This is Marta','This is',100],['40 times. 2 years.','She picked',84],['Then she pressed it','And then',76,Y]]),
h2:T.who(C.deep,A('happy'),[['Thursday, 11:00','Her first',88],['Always 10 minutes EARLY',"She's always",68,Y]]),
h3:T.who(C.bad,D('worried'),[['11:20',"It's twenty",190],['An EMPTY chair','And there',88,Y,'pop']]),
guess:T.guess('Where’s Marta?',[['heart','She got scared','Did she get'],['cal','She forgot','Did she forget'],['house','She’s already been','Or has']]),
c1:T.talk(C.blue,M('calm'),[['A caller','My hands shake. Should I worry?','My hands'],['Mia','That’s a question for Dr. Lin.',"That's a question"],['Dr. Lin','You look after everything AROUND the chair.','You look']],{z:70}),
c2:T.talk(C.deep,M('calm'),[['Mia','(It’s that ACTOR!)','Mia sees'],['Her mother','Anything interesting at work?','Was there'],['Mia','…No.','No.']],{z:86}),
c3:T.steps(C.blue,'Three forms',[['Written','Three forms'],['Sent','Sent.'],['Signed?','But has']]),
c4:T.who(C.deep,A('worried',{arm:'phone'}),[['$160',"It's a hundred",190],['At the TOP','Mia puts',88],['“I hate surprises.”','I hate',76,Y]]),
c5:T.talk(C.blue,A('happy',{arm:'phone'}),[['Marta','Could we say Thursday?','Could we'],['Marta','My son’s a TREE.',"He's a tree"],['Mia','Of course! I’ll make a new one.','Of course']],{z:84}),
end:T.who(C.bad,A('worried'),[['Two YEARS to call','It took',84],['She may not call again','She may',68,Y]]),
turn:T.turn(5,'Find the five','What happened on <em>Tuesday</em>?','And then ask')};
