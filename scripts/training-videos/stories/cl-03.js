const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),J=(m,x={})=>({who:'joyb',mood:m,...x}),H=(m,x={})=>({who:'hale',mood:m,...x});
module.exports={
h1:T.who(C.blue,J('happy'),[['She GOT it!','Joy got',110],['She’s good at it',"And she's",84],['One month',"It's been",100,Y]]),
h2:T.who(C.deep,J('calm'),[['A note, in her calendar',"And there's",68],['Friday, 3:00','Friday',110,Y]]),
h3:T.big(C.bad,[['“We need','We need',150],['to TALK.”','to talk',190,Y,'pop'],['That’s ALL it says','And that',76]]),
guess:T.guess('What does Ms. Hale want?',[['warn','To let Joy go','Is she going'],['cal','To talk about Mr. Ellis','Is it about'],['q','Joy’s forgotten something','Or has']]),
c1:T.talk(C.blue,J('worried'),[['Joy','Um, maybe NINE?','Um, maybe'],['Joy','But I’m flexible! Or EIGHT!','But I'],['Mia','I haven’t said anything YET.',"I haven't"]],{z:84}),
c2:T.talk(C.deep,H('calm',{arm:'phone'}),[['Ms. Hale','That’s a bit more than I’d planned.',"That's a bit"],['Joy','(She bites her lip.)','Joy bites'],['Joy','What did you have in MIND?','What did']],{z:80}),
c3:T.talk(C.blue,M('calm'),[['Joy','Just sign it! She’s NICE!','Just sign'],['Mia','Nice people FORGET things, too.','Nice people'],['Mia','Read me page TWO.','Read me']],{z:84}),
c4:T.talk(C.deep,H('happy'),[['Joy','What may I decide BY MYSELF?','What may'],['Ms. Hale','(She has to sit down.)','Miss Hale has']],{z:92}),
c5:T.talk(C.blue,J('worried'),[['Joy','I gave Mr. Ellis the WRONG time.','I gave'],['Joy','I’ve called him.',"I've called"],['Ms. Hale','Thanks.','And there']],{z:86}),
end:T.who(C.bad,J('worried'),[['Wednesday',"It's Wednesday",110],['Read it 11 times',"She's read",84],['Not sleeping',"She isn't",92,Y]]),
turn:T.turn(5,'Find the last','Whose <em>idea</em> was it?','And then ask')};
