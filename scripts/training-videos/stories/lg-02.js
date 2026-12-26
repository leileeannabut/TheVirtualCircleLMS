const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'mchen',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['To a stranger','Mia writes',92],['4 lines',"It's four",120],['About the FOOTPRINT',"It's about",68,Y]]),
h2:T.steps(C.deep,'To Maria',[['Day 1','There'],['Day 4','So she'],['Day 9','And then once']]),
h3:T.who(C.bad,M('worried'),[['3 messages','Three',120],['0 words','Not one',120],['“Does she HATE me?”','Does she',72,Y]]),
guess:T.guess('Why doesn’t Maria answer?',[['warn','She isn’t interested',"Isn't she"],['mail','They’re in the junk','Are they'],['heart','She’s read every one','Or has']]),
c1:T.talk(C.blue,M('worried'),[['Mia','I hope this finds you WELL.','I hope'],['Her mother','Finds me WHERE?','Finds me'],['Her mother','I’m in the KITCHEN.',"I'm in"]],{z:88}),
c2:T.talk(C.deep,M('calm'),[['Mia','Could we book a 30-minute call?','Could we'],['Her mother','You’ve just MET her!',"You've just"]],{z:92}),
c3:T.talk(C.blue,{who:'tomc',mood:'worried',arm:'phone'},[['A man','Take me off your list.','Take me'],['Tom','We’ve got TEN DAYS.',"We've got"],['Mia','And how long does it TAKE?','And how']],{z:86}),
c4:T.talk(C.deep,A('worried',{arm:'phone'}),[['Maria','NOT ON THE CARPET!','Not on'],['Maria','Sorry. Yes?','Sorry'],['Mia','Shall I put it in an email?','Shall I']],{z:90}),
c5:T.talk(C.blue,M('calm'),[['Mia','Just checking in!','Just checking'],['Her mother','What’s in it for MARIA?',"What's in it"],['Mia','…a small PRESENT.','So every']],{z:90}),
end:T.who(C.bad,M('worried'),[['One more','Mia can',110],['Just ONE','Just one',130,Y]]),
turn:T.turn(5,'Find the five','A <em>sofa</em>, in the door?','And then ask')};
