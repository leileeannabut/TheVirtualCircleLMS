const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('jane','calm'),[['This is Jane','This is',100],['September 3','On the third',110],['It hurt her BACK','It hurt',84,Y]]),
h2:T.who(C.deep,M('calm'),[['The bill',"Mia's got",110],['A ruler',"She's got a ruler",110],['Line by line','She goes',92]]),
h3:T.who(C.bad,M('worried'),[['AUGUST 15','The first line',130,Y,'pop'],['19 days BEFORE',"That's nineteen",84],['She’s never said',"Jane's never",76]]),
guess:T.guess('What was she doing there?',[['warn','Her back already hurt','Did her back'],['who','It’s somebody else’s','Is it somebody'],['q','Something else','Or was']]),
c1:T.talk(C.blue,A('jane','happy',{arm:'phone'}),[['Jane','My password’s BIS—',"I'll just"],['Mia','DON’T!',"Don't"],['Mia','It’s your whole BODY, in there.',"It's your"]],{z:92}),
c2:T.talk(C.deep,A('jane','happy',{arm:'phone'}),[['Jane','So that’s EVERYTHING!',"So that's"],['Mia','It’s the same key.',"It's the same"],['Mia','It’s another HOTEL.',"It's another"]],{z:94}),
c3:T.talk(C.blue,A('jane','calm',{arm:'phone'}),[['Mia','Click the menu.','Click'],['Jane','The THINGY?','The thingy?'],['Mia','The thingy.','The thingy.'],['Jane','It’s MOVED!',"It's moved"]],{z:88}),
c4:T.talk(C.deep,A('harper','calm',{arm:'phone'}),[['Ms. Harper','That’s a POSTCARD.',"That's a"],['Ms. Harper','I need the LETTER.','I need']],{z:104}),
c5:T.sheet(C.black,'City Hospital: itemized bill',['Date','What','Charge'],[['Aug 15','Office visit','$240'],['Sep 3','Emergency','$2,900'],['Oct 20','MRI','$1,200']],{marks:[[0,0,'It still says',Y]]}),
end:T.who(C.bad,M('worried'),[['They’ve got the same bill',"The other side's",68],['And a RULER',"And they've",96,Y]]),
turn:T.turn(5,'Find the five','Touch your <em>toes</em>.','And then touch')};
