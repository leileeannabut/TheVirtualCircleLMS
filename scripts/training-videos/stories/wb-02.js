const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'nadiay',mood:m,...x});
module.exports={
h1:T.talk(C.blue,A('worried',{arm:'phone'}),[['Nadia','It’s GONE!',"It's gone"],['Nadia','It’s just WHITE.',"It's just"],['Nadia','There’s nothing there.',"There's nothing"]],{z:96}),
h2:T.who(C.deep,M('worried'),[['Computer 1: white',"She's tried",80],['Computer 2: white','And on the other',80],['Mia changed something…','And Mia',68,Y]]),
h3:T.who(C.bad,M('worried'),[['Ping!',"And then there's",150,Y,'pop'],['Somebody’s just BOOKED',"Somebody's just",68],['On a site that isn’t there','On the website',60]]),
guess:T.guess('Where did it go?',[['bolt','Mia broke it','Did Mia'],['lock','Somebody’s broken in','Has somebody'],['q','It hasn’t gone anywhere',"Or hasn't"]]),
c1:T.who(C.blue,M('worried'),[['Every night: ✓',"There's a green",84,G],['She OPENS it','Mia opens',84],['EMPTY',"It's empty",130,Y]]),
c2:T.talk(C.deep,{who:'theod',mood:'calm',arm:'phone'},[['The button','UPDATE ALL','Update all'],['Theo','Please don’t.','Please'],['Theo','You’d have TEN suspects.',"You'd have"]],{z:92}),
c3:T.talk(C.blue,A('calm',{arm:'phone'}),[['Mia','Who’s KEVIN?',"Who's Kevin"],['Nadia','Kevin LEFT.','Kevin left'],['Nadia','In 2022.','In twenty']],{z:104}),
c4:T.talk(C.deep,A('worried',{arm:'phone'}),[['The letter','URGENT! Pay $89 TODAY!','Urgent'],['Mia','Yours is $15. In November.','Yours is'],['Nadia','(They ALL go in the bin.)','Nadia throws']],{z:80}),
c5:T.talk(C.black,A('worried',{arm:'phone'}),[['Nadia','It says that it’s GONE!','It says'],['Mia','No. What are the WORDS?','What are'],['Nadia','There’s a small DINOSAUR.',"There's a very"]],{z:84}),
end:T.who(C.bad,A('worried',{arm:'phone'}),[['$400, to “rescue” it','A man',76],['Her card’s OUT',"Nadia's got",88,Y]]),
turn:T.turn(5,'Find the five','Is it <em>everyone</em>?','And then ask')};
