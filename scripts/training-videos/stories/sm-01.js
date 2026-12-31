const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'marco',mood:m,...x});
module.exports={
h1:T.who(C.blue,A('happy'),[['This is Marco','This is',100],['He washes dogs','He washes',88],['“I want more FOLLOWERS.”','He says',68,Y]]),
h2:T.big(C.deep,[['1,000','So Mia',240,Y,'pop'],['They send hearts','They send',84],['They LOVE him','They love',84]]),
h3:T.who(C.bad,A('worried'),[['Tuesday, 11:00',"It's Tuesday",92],['0 dogs','There isn',150,Y]]),
guess:T.guess('Who are they?',[['who','They aren’t real',"Aren't they"],['heart','They’ve all come already','Have they'],['q','They CAN’T come',"Or can't"]]),
c1:T.talk(C.blue,A('happy',{arm:'phone'}),[['Marco','EVERYBODY with a dog!','Everybody'],['Mia','Who came LAST?','Who came'],['Marco','Oh. Dee.','Oh, says']],{z:92}),
c2:T.talk(C.deep,A('worried',{arm:'phone'}),[['Mia','Treat your FUR BABY today!','Treat'],['Marco','He’s a DOG. He’s got a name.',"He's a dog"],['Marco','I’d say, “Take your time.”',"I'd say"]],{z:82}),
c3:T.steps(C.blue,'Four jars',[['Look what he did','Look what'],['Here’s a little help',"Here's a"],['Come round the back','Come round'],['Come in (just ONE)','And, come']]),
c4:T.talk(C.black,A('happy',{arm:'phone'}),[['Marco','My password’s Bis—',"I'll just"],['Mia','DON’T!',"Don't"],['Marco','It’s the name of a SPANIEL.',"It's the name"]],{z:92}),
c5:T.who(C.deep,M('worried'),[['5:52',"It's eight",190],['Not a yes. Not a no.','Marco hasn',72],['A POODLE',"He's got",100,Y]]),
end:T.who(C.bad,A('worried'),[['Rent: the 30th','His rent',92],['Tuesdays: EMPTY','His Tuesdays',80,Y]]),
turn:T.turn(5,'Find the five','What did he want them <em>for</em>?','And then ask')};
