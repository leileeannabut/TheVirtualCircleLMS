const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('lila','happy'),[['This is Lila','This is',100],['Fern and Oak',"She's got",92],['May: $20,000!','In May',104,Y]]),
h2:T.big(C.deep,[['The BEST month ever',"It's the best",110,Y,'pop'],['She rings her mother','She rings',76],['Lunch for everybody','She buys',76]]),
h3:T.who(C.bad,A('lila','worried',{arm:'phone'}),[['June 2, 5:00 AM',"It's the second",84],['$180 of peonies',"It's a hundred",84],['DECLINED','Her card',120,Y,'pop']]),
guess:T.guess('Where’s the money?',[['who','Somebody took it','Has somebody'],['pay','She’s spent it','Has she spent'],['bolt','It was never hers','Or was']]),
c1:T.steps(C.blue,'Three questions',[['Am I rich?','Am I'],['What have I got?','What have'],['Can I BUY these peonies?','And can']]),
c2:T.steps(C.deep,'Five flower pots',[['What I own','What I own'],['What I owe','What I owe'],['Mine','Mine'],['In','In.'],['Out','And, out']]),
c3:T.talk(C.blue,A('lila','happy',{arm:'phone'}),[['Lila','It’s all in HERE!',"It's all"],['Mia','…There’s a SANDWICH.',"There's half"],['Mia','Who owes WHO?','Who owes']],{z:96}),
c4:T.who(C.deep,M('worried'),[['SQ*1147. $36.20',"It's probably",76],['Supplies? S…','She types',92],['She doesn’t KNOW',"She doesn't",84,Y]]),
c5:T.talk(C.blue,M('worried',{arm:'phone'}),[['An email','We’ve changed our BANK!',"We've changed"],['Mia','(She calls the number on the VAN.)','So Mia'],['The van man','We haven’t changed ANYTHING.',"We haven't"]],{z:78}),
end:T.who(C.bad,A('lila','worried'),[['She’s hired Sam',"Lila's hired",100],['They start MONDAY','They start',84,Y]]),
turn:T.turn(5,'Find the five','Does she get to <em>keep</em> it?','And then ask')};
