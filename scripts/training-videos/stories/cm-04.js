const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),O=(m,x={})=>({who:'rosa',mood:m,...x}),B=(m,x={})=>({who:'beck',mood:m,...x});
module.exports={
h1:T.who(C.blue,O('calm'),[['Beck’s Shoes','Rosa sells',100],['The crash cost her money','The crash',72],['How much?','But how',130,Y,'pop']]),
h2:T.talk(C.deep,O('worried'),[['Rosa','I lost $2,960.','I lost'],['Rosa','I wrote it ALL down.','I wrote']],{z:74}),
h3:T.talk(C.blue,B('calm'),[['Mr. Beck','$2,072.','Two thousand'],['Mr. Beck','I counted it.','I counted'],['Mr. Beck','My WIFE counted it.','My wife']],{z:70}),
guess:T.guess('Who’s right?',[['who','Mr. Beck: $2,072','Is it Mr'],['heart','Rosa: $2,960','Is it Rosa'],['ok','Both of them','Or are']]),
c1:T.who(C.bad,A('worried'),[['Lot 9','After the',110],['$45 a day','Forty-five',130,Y,'pop'],['To PARK','To park',84]]),
c2:T.who(P,M('calm'),[['214 pages','Two hundred',110],['Page 31','On page',130,Y],['Two lines',"It's got",84]]),
c3:T.sheet(C.deep,'“Please pay us back”',['Date','What for'],[['July 3','A check-up'],['September 3','The hospital'],['September 8','Therapy']],{marks:[[0,0,'The seventh',R],[1,0,'The crash',Y]]}),
c4:T.talk(C.blue,A('happy'),[['Grace','A list in a drawer is a SURPRISE.','A list in'],['Grace','And there aren’t any nice ones.','And there']],{z:64}),
c5:T.talk(C.win,B('happy',{arm:'phone'}),[['Mr. Beck','Three and a half weeks.',"She wasn't"],['Mr. Beck','And then she came BACK!','And then'],['Mr. Beck','I bought a cake.','I bought']],{z:62}),
ask:T.talk(C.black,M('worried',{arm:'phone'}),[['','Mr. Beck… when Rosa came back,','Mr Beck'],['','was she SELLING shoes?','was she']],{z:68}),
turn:T.turn(5,'Find the five','Where’s <em>the $888</em>?','And then ask')};
