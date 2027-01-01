const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'marnie',mood:m,...x}),H=(m,x={})=>({who:'hollis',mood:m,...x}),B=(m,x={})=>({who:'birdie',mood:m,...x}),D=(m,x={})=>({who:'gideon',mood:m,...x});
module.exports={
h1:T.who(C.win,A('happy'),[['1,000 wheels',"Marnie's put",100],['She’s never LOST one',"She's never",80],['So they made a VIDEO','So they made',80,Y]]),
h2:T.steps(C.deep,'How to put a wheel on',[['It’s 4 minutes, and it’s clear',"It's four minutes"],['9 people did exactly that','Nine people'],['9 wheels came OFF','And nine wheels']]),
h3:T.who(C.bad,M('worried',{arm:'phone'}),[['Nobody’s hurt',"Nobody's hurt",92],['They were going slowly','They were going',76],['2,000 MORE have watched it','But two thousand',72,Y]]),
guess:T.guess('What did they miss?',[['lens','They weren’t watching',"Weren't they"],['bolt','The bikes were broken','Were the bikes'],['q','It isn’t IN the video','Or is something']]),
c1:T.who(C.blue,H('calm'),[['“I never stop the camera”',"It's all in there",70],['The film: 14 minutes',"The film's",80],['The video: 4',"And the video's",100,Y]]),
c2:T.talk(C.deep,D('calm'),[['Gideon','It’s about a WHEEL.',"It isn't a story"],['Mia','And what do they WANT?','And what do they'],['Gideon','They’ve got a bike upside down in the KITCHEN.',"They've got a bike"]],{z:72}),
c3:T.talk(C.win,A('happy'),[['Marnie','And THAT’S where I… oh.',"And that's where"],['Marnie','That’s the DOG.',"That's the dog"],['Mia','Where you WHAT?','Where you what']],{z:80}),
c4:T.who(C.night,B('calm',{arm:'phone'}),[['She read the words','Birdie had',80],['“Put the REAL on the fork”','Put the real',70],['“Tighten your NIGHTS”','And tighten',80,Y]]),
c5:T.who(C.blue,B('happy'),[['She does it again','Birdie does',80],['She does what she SEES','She does everything',76],['And the wheel LEANS','And the wheel',84,Y]]),
end:T.who(C.bad,A('worried'),[['Marnie did every step','Marnie did',78],['Hollis filmed every step','Hollis filmed',74],['So where did it GO?','So where',84,Y]]),
turn:T.turn(5,'Find the five','What does she do when she isn’t <em>talking?</em>','And then ask')};
