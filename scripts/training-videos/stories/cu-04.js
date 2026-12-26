const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('worried'),[['40 letters',"Mia's written",120],['A whole page each',"They're a whole",80],['0 answers',"Nobody's",110,Y]]),
h2:T.who(C.deep,M('happy'),[['Number 41',"It's number",110],['4 lines',"She's done",120],['The GOOD part…',"She's just",88,Y]]),
h3:T.big(C.bad,[['A CAT','The cat',160,Y,'pop'],['Sent.',"It's sent",110],['9 minutes later: “Hi Mia!”','Nine minutes',84]]),
guess:T.guess('Why that one?',[['heart','He felt sorry','Did he'],['mail','Nobody else wrote','Had nobody'],['star','It was BETTER','Or was']]),
c1:T.talk(C.blue,M('happy'),[['A man in the lift','What do you DO?','What do you'],['Mia','Oh, I can do ANYTHING!','Oh, I can'],['','(He gets out at 3.)','He gets']],{z:86}),
c2:T.talk(C.deep,M('worried'),[['Mia','I haven’t got anything to SHOW.',"I haven't"],['Her mother','Make something UP.','Make something'],['Mia','Pickle and PICKLE.',"So that's"]],{z:86}),
c3:T.who(C.blue,A('joyb','calm'),[['“I”: 23','I, I, I',130],['“you”: 1',"And there's one",130,Y],['(It’s in “thank you”)',"It's in",68]]),
c4:T.talk(C.deep,A('markd','calm',{arm:'phone'}),[['Mia','What made you start looking NOW?','What made'],['Mark','(11 minutes.)','And Mark'],['Mark','That’s all that I WANT.',"That's all"]],{z:84}),
c5:T.talk(C.blue,A('markd','happy',{arm:'phone'}),[['Mia','(She says her PRICE.)','She says'],['Mark','…',"It's very"],['Mark','Sorry! I dropped the baby’s SOCK.','Sorry, says']],{z:84}),
end:T.who(C.bad,A('markd','calm'),[['112 letters','He had',130],['He read ONE','He only',110,Y]]),
turn:T.turn(5,'Find the last','Thank the <em>cat</em>.','And then,')};
