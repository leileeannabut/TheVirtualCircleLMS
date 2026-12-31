const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('mrshale','happy'),[['This is Mrs. Hale','This is',92],['20 years of flowers',"She's bought",80],['NEVER late',"She's never",110,Y]]),
h2:T.big(C.deep,[['A big dinner','In May',96],['Flowers on every table','There were',84],['$850','It was eight',220,Y,'pop']]),
h3:T.who(C.bad,A('mrshale','calm'),[['47 DAYS ago','That was',110,Y],['She buys sweet peas','She comes',76],['“Lovely morning!”','Lovely',84]]),
guess:T.guess('Why hasn’t she paid?',[['clock','She’s forgotten','Has she forgotten'],['cash','She can’t afford it',"Can't she"],['q','She doesn’t know',"Or doesn't"]]),
c1:T.talk(C.blue,M('worried'),[['The bill','Services. $850.','Services'],['The bill','Net 15.','Net fifteen'],['Mia','Is that a FISHING thing?','Is that']],{z:94}),
c2:T.talk(C.deep,A('grace','calm',{arm:'phone'}),[['Mia','Start with the BIGGEST one?','Start with the biggest'],['Grace','Start with the OLDEST, dear.','Start with the oldest'],['Grace','Money’s like MILK.',"Money's like"]],{z:84}),
c3:T.talk(C.blue,A('lila','worried',{arm:'phone'}),[['Lila','I CAN’T ask her!',"I can't"],['Lila','She came to my mother’s funeral.','She came'],['Lila','She did the SANDWICHES.','She did']],{z:84}),
c4:T.talk(C.deep,A('sam','calm',{arm:'phone'}),[['The bill','400 tulips.',"It's a bill"],['Sam','We got FORTY.','We got'],['Sam','I SANG to them.','I sang']],{z:104}),
c5:T.who(C.blue,A('lila','worried'),[['41 pages',"The report's",130],['BEEEEEP','Lila falls',110,Y,'pop'],['“Tell me ONE thing.”','Tell me',76]]),
end:T.who(C.bad,A('lila','worried'),[['Tuesday: $2,900','Everybody',92],['Without her? Tight','Without',84,Y]]),
turn:T.turn(5,'Find the last','Ask her one <em>small</em> question.','And then ask')};
