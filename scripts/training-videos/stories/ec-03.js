const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),W=(m,x={})=>({who:'wren',mood:m,...x}),O=(m,x={})=>({who:'milo',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('calm'),[['Friday night',"It's Friday",96],['2 orders','Two orders',120],['Nearly TWINS',"They're nearly",88,Y]]),
h2:T.cards(C.deep,'Tomorrow, please!',[['form','9 cutting boards','','One\'s for nine'],['heart','$310 of linen','“For my sister”',"One's for a lot"]]),
h3:T.who(C.bad,M('worried'),[['One’s a THIEF','One of these',110,Y,'pop'],['One’s having her worst day','And one',68]]),
guess:T.guess('Which one’s the thief?',[['form','The cutting boards','Is it the cutting'],['heart','The linen','Is it the linen'],['q','You can’t tell',"Or can't"]]),
c1:T.talk(C.blue,W('worried',{arm:'phone'}),[['Wren','He was SO polite.','He was'],['Wren','I lost the blankets AND the money.','I lost'],['Wren','Milo drew a SNOWMAN on the card.','Milo drew']],{z:70}),
c2:T.steps(C.black,'Four signs',[['A strange address','A strange'],['3 cards','Three cards'],['A big first order','A big'],['“It’s URGENT!”','And, it']]),
c3:T.talk(C.deep,O('worried'),[['Milo','It’s the cutting boards.',"It's the cutting"],['Milo','The other one’s got a nice NAME.','The other'],['Milo','…Oh.','Oh, he']],{z:76}),
c4:T.talk(C.blue,M('calm'),[['Mia','We suspect that your order…','We suspect'],['Mia','No.','No.'],['Mia','Hello! Could you CONFIRM it, please?','Hello']],{z:74}),
c5:T.who(C.deep,M('happy'),[['The best week EVER!',"It's the best",80],['If you count that one','If you',72],['She takes it OUT','Mia takes',84,Y]]),
end:T.who(C.bad,M('worried'),[['The truck goes at 6:00','The truck',72],['The SAME email, twice','Mia sends',76,Y]]),
turn:T.turn(5,'Find the last','Which one <em>can’t</em> answer?','And then ask')};
