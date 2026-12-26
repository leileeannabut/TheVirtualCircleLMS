const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'lee',mood:m,...x}),K=(m,x={})=>({who:'ana',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['Her first robot',"Mia's built",92],['5 tests',"She's tested",84],['Every light’s GREEN','Every light',84,Y]]),
h2:T.who(C.black,V('worried'),[['4:00 AM',"It's four",150],['It’s black outside',"It's black",68],['One kitchen light',"And there's",76,Y]]),
h3:T.who(C.bad,K('worried'),[['Ana’s 9',"Ana's nine",110],['Her pencil’s ready',"She's got",72],['She’s waiting for MATH',"She's waiting",76,Y,'pop']]),
guess:T.guess('Who wrote 4 AM?',[['who','Her father typed it wrong','Did her'],['warn','The robot broke','Did the robot'],['clock','It changed on the way','Or did']]),
c1:T.talk(C.blue,M('calm'),[['The tool','Which account?','Which account'],['Mia','If I fall off a BOAT…','If I fall'],['Mia','…who’s got the keys?',"who's got"]],{z:82}),
c2:T.mail(C.deep,'Bright Path','Welcome!',[['Hello, [555-0142!]','Hello'],['We’re so happy to have you.',"We're so"]]),
c3:T.steps(C.blue,'What subject?',[['Math: send the math email',"If it's math"],['Reading: send the reading email',"If it's reading"],['TROMBONE: …?','Somebody wrote']]),
c4:T.who(C.deep,M('happy'),[['5 families who don’t exist','Mia invents',72],['One signs up TWICE','One of them',72],['It BREAKS','And it breaks',110,Y,'pop'],['Good!','Good',84]]),
c5:T.who(C.black,M('worried'),[['It’s green',"It's green",100],['Has anybody READ it?','But has',88,Y,'pop']]),
end:T.who(C.bad,V('worried',{arm:'phone'}),[['11 more families','There are eleven',96],['What time do THEIRS say?','What time',72,Y]]),
turn:T.turn(5,'Find the five','How does a 9 turn into a <em>4</em>?','And then ask')};
