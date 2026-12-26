const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'rosa',mood:m,...x}),H=(m,x={})=>({who:'hale',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('calm'),[['This is Rosa','This is',100],['Hit, at a GREEN light','Somebody hit',72],['Her car’s in a tow yard',"Her car's",68]]),
h2:T.who(C.deep,V('calm'),[['She wants the teddy bear',"She's come",64],['Row C, space 14',"It's in row",84,Y]]),
h3:T.who(C.bad,V('worried'),[['Raining',"It's raining",100],['A dry patch',"There's a dry",92],['And NO CAR',"And there's no",110,Y,'pop']]),
guess:T.guess('Who took the car?',[['warn','Somebody stole it','Did somebody steal'],['cash','The yard sold it','Did the yard'],['q','Somebody asked for it','Or did']]),
c1:T.cards(C.blue,'One crash',[['form','Paul P.','The car',"One's for the car"],['heart','Paul B.','Rosa',"One's for Rosa"]]),
c2:T.talk(C.deep,V('worried',{arm:'phone'}),[['Rosa','Why would I use MY insurance?','It was his'],['Mia','There are two roads.','There are two'],['Mia','I’ll draw you the MAP.',"I'll draw"]],{z:80}),
c3:T.talk(C.blue,V('calm',{arm:'phone'}),[['Mia','Was there a child seat?','Was there'],['Rosa','It was empty. Not a scratch!','It was empty'],['Mia','It’s been in a CRASH.',"It's been"]],{z:82}),
c4:T.who(C.deep,M('worried'),[['$50 a day','Fifty dollars',130],['For SITTING there','For sitting',84,Y]]),
c5:T.talk(C.black,M('worried'),[['The log','Called insurance. Waiting.','Called insurance'],['Mia','Who WRITES that?','Who writes']],{z:90}),
end:T.who(C.bad,H('worried'),[['No photos of the inside','There are no',68],['If it’s crushed…','If they',84],['the proof’s GONE',"the proof's",88,Y]]),
turn:T.turn(5,'Find the five','Who had one <em>shoe</em> on?','And then ask')};
