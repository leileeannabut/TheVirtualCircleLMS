const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'clem',mood:m,...x}),H=(m,x={})=>({who:'rhea',mood:m,...x}),O=(m,x={})=>({who:'ngo',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Mia’s first Zap',[['dog','14 dogs','Booked for a bath','Fourteen people'],['bolt','1 Zap','It starts by itself',"And Mia's"],['mail','14 emails','One each','sends fourteen']]),
h2:T.sheet(C.deep,'“Is your dog all right with a dryer?”',['Email','Sent'],[['Number 1','Success'],['Number 2','Success'],['Number 3','Success'],['… number 14','Success']],{marks:[[0,1,'Success, says',G],[1,1,.72,G],[2,1,.88,G],[3,1,.94,G]]}),
h3:T.talk(C.bad,O('worried',{arm:'phone'}),[['Mr. Ngo','I never GOT it.','I never'],['Mr. Ngo','I’ve looked in the other place, too.','And nobody']],{z:84}),
guess:T.guess('Where are the emails?',[['warn','They went to spam','Did they all go to spam'],['house','All to the same place','Did they all go to the same'],['no','They never left','Or did they']]),
c1:T.talk(C.blue,K('calm'),[['Clem','People book. Then I write.','People book'],['Mia','And what happens FIRST?','And what'],['Clem','I have a coffee.','I have a']],{z:78}),
c2:T.who(C.deep,M('happy'),[['She needs a dog','Mia needs',78],['“Biscuit”','So she makes',130,Y,'pop'],['He isn’t real.','His name',78]]),
c3:T.talk(C.blue,H('calm'),[['Rhea','“Dear Biscuit’s family…”','Dear Biscuit'],['Rhea','And what will it say when it’s WAFFLES?','And what will']],{z:80}),
c4:T.talk(C.deep,K('happy'),[['Mia','It’s FINISHED!',"It's finished"],['Clem','So it’s WORKING?',"So it's"],['Mia','…','And Mia looks']],{z:92}),
c5:T.who(C.blue,M('calm'),[['Success × 14','It says success',110],['She opens ONE','So she opens',92,Y],['From the very top','And she reads',72]]),
end:T.who(C.bad,H('worried'),[['Tomorrow: 14 dogs','There are fourteen',84],['Who’s scared of the dryer?','nobody knows',80,Y]]),
turn:T.turn(5,'Find the five','Who did it <em>really</em> write to?','And then ask')};
