const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('lenao','happy'),[['This is Lena','This is',100],['She’s FOUND it!',"She's found",92,Y],['A lemon tree',"It's got",92]]),
h2:T.big(C.deep,[['10 days',"She's got ten",220,Y,'pop'],['to change her mind','change her mind',84],['Then: $5,000','After that',110]]),
h3:T.who(C.bad,A('lenao','worried',{arm:'phone'}),[['The agent: Monday','It ends',80],['The bank: Monday','Monday, says',80],['Mia: SATURDAY','And Mia',92,Y]]),
guess:T.guess('Which day is it?',[['cal','Saturday the 13th','Is it Saturday'],['cal','Monday the 15th','Is it Monday'],['cal','Wednesday the 17th','Or is it']]),
c1:T.talk(C.blue,A('mswebb','calm',{arm:'phone'}),[['Mia','…and there’s a man called HANK.',"There's a man"],['Ms. Webb','Who’s the one in the MIDDLE?',"And who's"],['Mia','…Me?','Me?']],{z:84}),
c2:T.who(C.deep,M('worried'),[['19 pages',"It's nineteen",120],['“Items that stay:”','The following',72],['(nothing)',"there's nothing",96,Y]]),
c3:T.talk(C.blue,M('worried'),[['Mia','One. Two. Three…','One.'],['Her mother','Are you counting to TEN?','Are you'],['Her mother','At your AGE?','At your']],{z:86}),
c4:T.talk(C.deep,A('samk','happy',{arm:'phone'}),[['Sam','SURE! No problem!','Sure, says'],['Mia','…Did he SIGN something?','Did he']],{z:96}),
c5:T.talk(C.blue,A('lenao','happy',{arm:'phone'}),[['Mia','CALL me before you send any money.','Call me'],['Lena','That’s a bit DRAMATIC!',"That's a bit"],['Mia','Stick it on the FRIDGE.','Stick']],{z:70}),
end:T.who(C.bad,M('worried'),[['Inspector: Friday',"The inspector's",84],['1 day left. Or 5.',"So there's",92,Y]]),
turn:T.turn(5,'Find the five','Read page <em>four</em>.','And then read')};
