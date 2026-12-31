const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('gil','calm'),[['His mom’s 84',"Gil's mother",100],['She couldn’t open a JAR','And she',68],['So: the GARAGE','So he',90,Y,'pop']]),
h2:T.big(C.deep,[['A ring. A hook.',"It's got",100],['POP!','pop!',200,Y,'pop'],['11 jars. For FUN.','She opened',96]]),
h3:T.who(C.bad,A('gil','worried',{arm:'phone'}),[['A patent?','So he asked',100],['NO','And they said',150,Y],['The whole WORLD’s seen it',"Somebody's shown",66]]),
guess:T.guess('Who got there first?',[['cash','A big company','Was it a big'],['who','Somebody far, far away','Was it somebody on'],['house','Somebody who’s been in his GARAGE','Or was']]),
c1:T.steps(C.blue,'It’s a swap',[['You tell EVERYBODY how it works','You tell'],['You get 20 YEARS','And you get'],['But if they know it already…?','But if']]),
c2:T.talk(C.deep,A('gil','happy',{arm:'phone'}),[['Mia','Is it useful?','Is it useful'],['Gil','ELEVEN JARS.','Eleven jars'],['Mia','Is it new?','Is it new'],['Gil','Yes! I’d KNOW!','Yes, says']],{z:84}),
c3:T.talk(C.blue,M('worried'),[['Mia','When did you first SHOW it to anybody?','When did'],['Gil','Just my mom. 🙂','Just my'],['Mia','…JUST?','Just?']],{z:92}),
c4:T.talk(C.deep,A('gil','happy',{arm:'phone'}),[['Gil','My nephew held the flashlight.','My nephew'],['Gil','He thought of the NOISE!','He thought'],['Gil','And he FILMED it for me.','And he filmed']],{z:88}),
c5:T.sheet(C.blue,'Side by side',['Gil’s','The other one'],[['The ring','The SAME'],['The hook','The SAME'],['The spring','The SAME'],['In the corner','A jar of PICKLES']],{marks:[[0,1,"The ring's"],[1,1,"The hook's"],[2,1,"The spring's"],[3,1,'And there',R]]}),
end:T.who(C.bad,A('gil','worried'),[['There’s a LINK',"There's a link",110],['Nobody’s clicked it',"And nobody's",80,Y]]),
turn:T.turn(5,'Find the five','Click the <em>link</em>.','And then,')};
