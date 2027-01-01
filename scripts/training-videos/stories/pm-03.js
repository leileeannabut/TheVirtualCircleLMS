const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),F=(m,x={})=>({who:'mrfitch',mood:m,...x}),K=(m,x={})=>({who:'mack',mood:m,...x}),E=(m,x={})=>({who:'eustace',mood:m,...x}),V=(m,x={})=>({who:'vonda',mood:m,...x});
module.exports={
h1:T.who(C.blue,E('happy'),[['Six YEARS','Eustace has',104],['Never LATE',"He's never",96],['He irons the CURTAINS','And when he',68,Y]]),
h2:T.big(C.deep,[['The bedroom','And then they look',110],['A HOLE',"There's a hole",190,Y,'pop'],['in the shape of a TUBA',"And it's in the exact",100]]),
h3:T.who(C.bad,E('worried',{arm:'phone'}),[['He PLAYS the tuba','Eustace plays',78],['He’s GOT one',"He's got one",92],['“I didn’t DO it”',"I didn't do it",84,Y]]),
guess:T.guess('How can it be true?',[['talk','He’s too shy to say','Is he too shy'],['q','He’s forgotten','Has he'],['who','Somebody else did it','Or did']]),
c1:T.talk(C.blue,V('calm'),[['Mr. Fitch','She’s got a nice VOICE!','I like number four'],['Vonda','Here’s the LIST.','And Vonda gets'],['Vonda','No line for voices.',"It hasn't got"]],{z:74}),
c2:T.sheet(C.deep,'12 Mill Lane',['Month','Paid','Note'],[['May','the 1st, 9:00',''],['June','the 1st, 9:00','boat sank'],['July','the 1st, 9:00','']],{marks:[[0,1,"They're all",G],[1,1,"They're all",G],[2,1,"They're all",G],[1,2,'He even paid',Y]]}),
c3:T.who(C.blue,K('worried',{arm:'phone'}),[['FOUR feet wide',"It's four feet",88],['A ROUND end',"It's got a round",92],['And BUTTONS',"And it's got buttons",100,Y,'pop']]),
c4:T.talk(C.deep,F('calm'),[['Mr. Fitch','It’s $900!',"It's nine hundred"],['Vonda','Can you PROVE it?','Can you prove'],['Mr. Fitch','(draws a tuba)','And he draws']],{z:78}),
c5:T.files(C.night,'The blue folder',[['01 Lease',"There's a blue"],['(a coffee ring)','It was under'],['An envelope',"And there's an envelope"]]),
end:T.who(C.bad,F('worried'),[['A man with a TUBA',"There's a man",76],['A hole LIKE a tuba',"And there's a hole",74],['And everybody’s SURE',"And everybody's",70,Y]]),
turn:T.turn(5,'Find the five','Which came <em>first?</em>','And then ask')};
