const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'priya',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['Two weeks',"The robot's",110],['0 errors',"There isn't",130,Y,'pop'],['Not ONE','Not one',84]]),
h2:T.who(C.deep,V('happy',{arm:'phone'}),[['It’s very quiet today',"It's very",80],['Ring… ring…','And then',110,Y,'pop']]),
h3:T.talk(C.bad,V('worried',{arm:'phone'}),[['A mother','I filled it in on Monday.','I filled'],['A mother','Don’t you WANT us?',"Don't you"]],{z:84}),
guess:T.guess('Where did 9 families go?',[['mail','Into spam','Did it go'],['warn','The robot made a mistake','Did the robot'],['q','It didn’t do anything','Or did']]),
c1:T.talk(C.blue,M('worried'),[['Mia','Dear Valued PARENT…','Dear Valued'],['Her mother','Who’s it for?',"Who's it"],['Her mother','Then it isn’t for ME.','Then it']],{z:78}),
c2:T.talk(C.deep,M('calm'),[['Mia','My uncle had a guard dog.','My uncle'],['Mia','It never BARKED.','It never'],['Mia','And one day, they found out why.','And one day']],{z:74}),
c3:T.talk(C.blue,A('calm',{arm:'phone'}),[['Mia','It’s one button!',"It's one"],['Grace','Who’s WAITING, dear?',"Who's waiting"]],{z:92}),
c4:T.talk(C.deep,V('calm'),[['Mia','Why does it carry this?','Why does'],['Priya','Just in case.','Just in'],['Mia','In case of WHAT?','In case of']],{z:84}),
c5:T.who(C.blue,M('happy'),[['7 hours!','Seven hours',120],['…about 6','And then she',100,Y],['“I’d know.”','Nobody would',72]]),
end:T.who(C.bad,V('worried'),[['1 mother called','One mother',92],['8 DIDN’T','There are eight',130,Y,'pop']]),
turn:T.turn(5,'Find the last','Was it <em>awake</em>?','And then ask')};
