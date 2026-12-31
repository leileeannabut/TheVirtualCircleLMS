const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),U=(m,x={})=>({who:'gus',mood:m,...x}),I=(m,x={})=>({who:'ines',mood:m,...x}),X=(m,x={})=>({who:'rex',mood:m,...x});
module.exports={
h1:T.who(C.blue,X('happy'),[['This is Rex','This is',110],['Everybody LOVES Rex','Everybody',72],['2 references',"And he's",92,Y]]),
h2:T.who(C.deep,M('calm',{arm:'phone'}),[['Ohio, 10:00','The first',110],['Cuckoo!','And behind',92],['10 times','Ten times',120,Y,'pop']]),
h3:T.who(C.bad,M('worried',{arm:'phone'}),[['Texas, 9:00','The next',110],['7, 8, 9…','Seven',110],['…10','And one more',170,Y,'pop']]),
guess:T.guess('Why did it say ten?',[['clock','The clock in Texas is wrong','Is the clock'],['house','Everybody’s got one','Has everybody'],['q','It’s the same clock','Or is it']]),
c1:T.cards(C.blue,'“Interview at 9:00”',[['cal','Idaho','9:00','And at nine','Ines: READY',G,'Ines is'],['clock','Portland','8:00','But in','Odette: on the BUS',R,"Odette's"]]),
c2:T.talk(C.deep,I('worried'),[['Gus','So, Ines! Married? KIDS?','So, Ines'],['Odette','*cough* *cough*','Odette coughs'],['Odette','You DON’T have to answer that.',"You don't"]],{z:72}),
c3:T.who(C.blue,U('happy'),[['“A GOOD feeling!”',"I've got",80],['Ines: 4 questions','They asked Ines',76],['Rex: 1. SURFING.','They asked Rex',76,Y]]),
c4:T.talk(C.deep,M('worried',{arm:'phone'}),[['Mia','(I’ll find the number MYSELF.)','Mia finds'],['Mia','Could I speak to Ms. Vale, please?','Could I'],['Cedar Kennels','WHO?','Who?']],{z:74}),
c5:T.talk(C.blue,U('happy',{arm:'phone'}),[['Gus','I’ll tell her 28 dollars!',"I'll tell"],['Odette','IS it 28?','Is it'],['Gus','Can I shout it?','Can I'],['Odette','When you’ve SIGNED it.','When']],{z:62}),
end:T.cards(C.bad,'They’ve never met',[['clock','Ohio','10 cuckoos','Two references'],['clock','Texas','10 cuckoos','in two'],['q','Mia','A very small question mark','And one']]),
turn:T.turn(5,'Find the five','Whose <em>clock</em> is it?','And then ask')};
