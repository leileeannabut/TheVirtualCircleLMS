const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'priya',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('happy'),[['This is Priya','This is',100],['She’s got a school',"She's got",80],['It closes at 5:00','It closes',80,Y]]),
h2:T.who(C.black,V('worried'),[['11:00 PM','And every',140],['Her light’s still ON','her light',80,Y,'pop'],['Cereal, at her desk',"She's having",64]]),
h3:T.talk(C.bad,V('worried'),[['Priya','It’s the INVOICES.',"It's the"],['Priya','I need a ROBOT.','I need'],['','It isn’t the invoices.','But it']],{z:80}),
guess:T.guess('What’s keeping her there?',[['pay','The invoices','Is it the invoices'],['phone','The phone','Is it the phone'],['q','Something very small','Or is it']]),
c1:T.talk(C.blue,V('worried',{arm:'phone'}),[['Priya','I need a ROBOT.','I need'],['Mia','You’ve already got about SIX.',"You've already"]],{z:88}),
c2:T.talk(C.deep,V('calm'),[['Mia','Write down EVERYTHING.','Write down'],['Priya','The small things don’t matter.','The small things'],['Mia','★','Mia puts']],{z:76}),
c3:T.talk(C.blue,V('worried'),[['Mia','What would YOU say to her?','What would'],['Priya','I failed that test, TOO.',"I'd say"],['Mia','A robot can’t say that.','A robot']],{z:76}),
c4:T.who(C.deep,V('happy'),[['Priya says 3 steps','There are',76],['Mia counts 9','Mia counts',100,Y,'pop'],['One’s a SNIFF','One of',84]]),
c5:T.talk(C.blue,V('happy'),[['Mia','It would be a surprise!','It would'],['Priya','There’s a SWITCH?',"There's a switch"],['Mia','There’s ALWAYS a switch.',"There's always"]],{z:78}),
end:T.steps(C.bad,'The notebook',[['4 minutes','Four minutes, says'],['4 minutes','And then'],['4 minutes','And again']]),
turn:T.turn(5,'Find the five','What’s <em>eating</em> her evenings?','And then ask')};
