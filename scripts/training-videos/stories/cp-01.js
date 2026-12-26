const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('jane','calm'),[['October: a scan','In October',92],['The blue socks','She remembers the blue',88],['The NOISE','She remembers the noise',110,Y]]),
h2:T.big(C.deep,[['A robot, falling downstairs','It sounded',88],['So she SANG','So she',120,Y,'pop'],['About a frog','It was a song',88]]),
h3:T.who(C.bad,M('worried'),[['Mia asks for it',"And now Mia's",84],['“No record found.”','No record',80,Y,'pop']]),
guess:T.guess('Why can’t they find her?',[['cal','The wrong day','Is it the wrong day'],['house','The wrong place','Is it the wrong place'],['who','The wrong name','Or is']]),
c1:T.talk(C.blue,A('harper','calm',{arm:'phone'}),[['Ms. Harper','Could you get the MRI?','Could you'],['Mia','YES!','Yes!'],['Mia','…The MRI WHAT?','The scan, what']],{z:100}),
c2:T.sheet(C.deep,'What Mia typed',['Day','Answer'],[['Oct 6','No record found'],['Oct 20','No record found']],{marks:[[0,1,'She types the sixth',R],[1,1,'She types the twentieth',R]]}),
c3:T.who(C.blue,M('worried'),[['Signed. Clear.',"It's signed",100],['To: City Hospital',"And it's to",80],['The wrong DOOR',"It's a very",88,Y]]),
c4:T.talk(C.deep,M('calm'),[['Mia','What if I fell off a HORSE?','What if'],['Her mother','You haven’t GOT a horse.',"You haven't"]],{z:96}),
c5:T.talk(C.blue,A('bernice','calm',{arm:'phone'}),[['Bernice','(She’s got a cold.)',"It's a lady"],['Bernice','It’s the same BIRTHDAY.',"It's the same"],['Bernice','It isn’t a RIVERA.',"But it isn't"]],{z:92}),
end:T.who(C.bad,A('jane','worried'),[['The letter: FRIDAY',"Ms. Harper's",80],['“It hurts.”','Without the scan',100,Y]]),
turn:T.turn(5,'Find the five','Ask Jane about <em>May</em>.','And then ask')};
