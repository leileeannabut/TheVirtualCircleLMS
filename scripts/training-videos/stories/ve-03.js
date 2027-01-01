const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'marnie',mood:m,...x}),H=(m,x={})=>({who:'hollis',mood:m,...x}),B=(m,x={})=>({who:'birdie',mood:m,...x}),D=(m,x={})=>({who:'gideon',mood:m,...x});
module.exports={
h1:T.who(C.win,B('happy'),[['Birdie’s 71',"There's a film",100],['She’s riding around a lake',"She's riding",74],['And there’s a SONG',"And there's a song",88,Y]]),
h2:T.steps(C.deep,'The same film',[['Friday: everybody cried','On Friday'],['Monday: she plays it again','On Monday'],['There isn’t a SOUND',"And there isn't"]]),
h3:T.who(C.bad,M('worried'),[['Same film. Same link.',"It's the same film",78],['Nobody’s TOUCHED it',"Nobody's touched",82],['Thursday: the BIG screen','And on Thursday',74,Y]]),
guess:T.guess('Who turned it off?',[['who','Somebody at the shop','Did somebody at'],['file','The file’s broken','Is the file'],['no','Somebody said it wasn’t ALLOWED','Or did somebody']]),
c1:T.files(C.blue,'Seven files',[['BIRDIE_FINAL.mp4',"There's Birdie final"],['BIRDIE_FINAL_REAL.mp4',"And there's Birdie"]]),
c2:T.who(C.deep,H('calm'),[['“On my laptop, it SINGS”','On my laptop',74],['So the file isn’t broken',"So the file",76],['It’s only quiet ONLINE',"It's only quiet",78,Y]]),
c3:T.who(C.win,B('happy',{arm:'phone'}),[['“My grandson wrote it”','My grandson',78],['“And he said YES!”','And he said',88],['“Sure, Grandma.” ❤','Sure, Grandma',88,Y]]),
c4:T.who(C.night,D('worried'),[['A little gray line',"There's a little",84],['“Somebody’s made a CLAIM”',"Somebody's made",70],['At 3:02 in the MORNING','At two minutes',76,Y]]),
c5:T.talk(C.blue,B('calm',{arm:'phone'}),[['Grandson','They asked me some questions.','They asked'],['Grandson','And there was a BOX.','And there was a box'],['Mia','What did the box SAY?','And what did']],{z:76}),
end:T.who(C.bad,B('worried',{arm:'phone'}),[['He wrote it','He wrote it.',100],['He sang it','He sang it.',100],['And he said YES','And he said yes.',100,Y]]),
turn:T.turn(5,'Find the five','Who was <em>awake</em> at three in the morning?','And then ask')};
