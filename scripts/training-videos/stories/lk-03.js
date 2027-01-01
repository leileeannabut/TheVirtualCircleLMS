const {T,C,N,Y,P,G,R}=require('./kit.js');const p=(w)=>(m,x={})=>({who:w,mood:m,...x}),M=p('mia'),O=p('maude'),E=p('grady');
module.exports={
h1:T.who(C.blue,O('worried'),[['This is Maude','This is',84],['There’s $30,000',"She's owed",84],['Four places want MORE','And four',76,Y]]),
h2:T.talk(C.deep,E('calm'),[['Mia','We can offer you $7,000.','We can'],['Mr. Grady','No.','No, says']],{z:84}),
h3:T.talk(C.black,E('happy'),[['Mia','What about $6,000?','A week'],['Mr. Grady','YES.','And he says']],{z:84}),
guess:T.guess('Why did he say yes to LESS?',[['heart','He was in a better mood','Was he'],['bolt','Mia was tougher','Was Mia'],['q','He found out something','Or did']]),
c1:T.sheet(C.blue,'Maude’s money',['What','How much'],[['The settlement','$30,000'],['Fee and costs','− $10,500'],['What’s left to share','$19,500']],{marks:[[0,1,"It's thirty",Y],[1,1,'But take',R],[2,1,"And there's",G]]}),
c2:T.talk(C.deep,M('worried'),[['Mr. Grady','What’s everybody ELSE getting?',"What's"],['','I’m afraid I can’t share that.',"I'm afraid"],['Mr. Grady','Then it’s no.',"Then it's"]],{z:68}),
c3:T.who(C.blue,O('calm'),[['A cast, for an ARM',"There's a cast",84],['Maude broke her LEG','Maude broke',76],['“My arm’s very well”',"My arm's",76,Y]]),
c4:T.who(C.black,E('calm'),[['Tap, tap, tap',"There's a noise",84],['It’s a RULER',"It's a ruler",100,Y,'pop'],['He’s the fourth of six',"And he's",72]]),
c5:T.cards(C.deep,'They’ve all said yes. Nearly.',[['ok','Ambulance','“If everybody else does”','One says, if every'],['ok','Surgeon','“If the hospital does”','One says, if the'],['q','Hospital','…',"And nobody's"]]),
end:T.who(C.bad,M('worried'),[['More? No','She offered',88],['Less? YES','and he said',88],['So what WAS it about?',"So it wasn't",76,Y]]),
turn:T.turn(5,'Find the five','What’s the <em>ruler</em> for?','And then ask')};
