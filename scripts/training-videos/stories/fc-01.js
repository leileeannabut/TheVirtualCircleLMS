const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('kowalski','worried',{arm:'phone'}),[['A crash, in October','Mister Kowalski',76],['11 calls',"He's called",120],['He SHOUTED. Every time',"He's shouted",68,Y,'pop']]),
h2:T.big(C.deep,[['He shouted at Dana','He shouted at Dana',84],['He shouted at Tim','He shouted at Tim',84],['Tim’s in INSURANCE now',"Tim's in",96,Y,'pop']]),
h3:T.who(C.bad,M('worried'),[['“Careful. Horrible.”','It says',90],['Tonight, he’s MIA’S','And tonight',84,Y]]),
guess:T.guess('Why is he shouting?',[['cash','He’s furious about the money','Is he furious'],['who','He’s just like that','Is he just'],['q','He doesn’t KNOW that he’s doing it','Or doesn']]),
c1:T.talk(C.blue,A('kowalski','worried',{arm:'phone'}),[['Mia','Could I have your date of birth?','Could I'],['Mr. Kowalski','It was a TUESDAY!','It was a'],['Mia','That isn’t what I asked…',"That isn't"]],{z:92}),
c2:T.mail(C.deep,'Mr. Kowalski','So sorry to trouble you',[['Dear Miss, I hope that you’re well.','Dear Miss'],['I’ve drawn you a bird. 🐦',"And he's drawn"],['He’s only horrible on the PHONE',"He's only"]]),
c3:T.talk(C.blue,A('kowalski','worried',{arm:'phone'}),[['Mia','(softly) It’s 30 more days…',"She's got"],['Mr. Kowalski','WHAT?','What?'],['Mr. Kowalski','STOP WHISPERING!','Stop']],{z:104}),
c4:T.talk(C.deep,A('kowalski','calm',{arm:'phone'}),[['The kettle','WHEEEEE!',"It's whistling"],['Mia','Do you need to get that?','Do you'],['Mr. Kowalski','GET WHAT?','Get what']],{z:104}),
c5:T.talk(C.blue,A('wanda','worried',{arm:'phone'}),[['Mia','I can’t talk about his case.','Mia can'],['Mia','Could you ask him to read his EMAIL?','Could you'],['Wanda','Oh, he’s much better with THOSE.',"Oh, he's"]],{z:72}),
end:T.who(C.bad,M('worried'),[['9:00 PM. Line 2',"There's another",96],['Everybody’s making TEA',"Everybody's gone",72,Y]]),
turn:T.turn(5,'Find the five','Listen to the <em>kettle</em>.','And then,')};
