const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('oscar','happy'),[['This is Oscar','This is',100],['La Paloma, Orlando',"He's got a bakery",80],['A queue round the BLOCK',"There's a queue",72,Y]]),
h2:T.who(C.deep,A('oscar','happy'),[['Shop number 2!',"He's found",96],['A blue door',"It's got",100],['His pen’s OUT',"He's got his",96,Y]]),
h3:T.talk(C.bad,A('oscar','worried',{arm:'phone'}),[['The landlord','I looked you UP.','I looked'],['The landlord','Your company doesn’t EXIST.','Your company'],['Oscar','(There’s FLOUR on his hands.)','Oscar looks']],{z:82}),
guess:T.guess('What happened to it?',[['form','He never signed up','Did he'],['lock','Somebody stole it','Has somebody'],['q','It DIED','Or did']]),
c1:T.talk(C.blue,A('duarte','calm',{arm:'phone'}),[['Mia','So who’s SUING whom?','So who'],['Ms. Duarte','Nobody. YET.','Nobody'],['Ms. Duarte','They call you when the taps still WORK.','They call']],{z:82}),
c2:T.talk(C.deep,A('oscar','worried',{arm:'phone'}),[['Printers','She knows me VERY well!','She knows'],['Oscar','I’m OSCAR!',"I'm Oscar"],['Oscar','I don’t EXIST!',"I don't"]],{z:96}),
c3:T.talk(C.blue,A('oscar','calm',{arm:'phone'}),[['Mia','Is there anybody ELSE?','Is there'],['Oscar','My cousin TITO.','My cousin'],['Oscar','…Well. He WAS.','Well, he']],{z:96}),
c4:T.talk(C.deep,A('duarte','calm',{arm:'phone'}),[['Page 1','Oscar ✓',"It's ready"],['Page 3','Moonlight Medi Spa','And on page'],['Ms. Duarte','He does EYEBROWS now?','He does']],{z:92}),
c5:T.who(C.blue,A('oscar','worried'),[['A drawer',"There's a drawer",110],['14 letters','There are fourteen',120,Y],['“They’re for TITO.”','I thought',84]]),
end:T.who(C.bad,A('oscar','worried'),[['Until FRIDAY','The landlord will',104],['Then it’s vapes','Then the',92,Y]]),
turn:T.turn(5,'Find the five','Open the <em>letters</em>.','And then,')};
