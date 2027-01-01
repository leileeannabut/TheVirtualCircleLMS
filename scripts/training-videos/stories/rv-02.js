const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'philippa',mood:m,...x}),K=(m,x={})=>({who:'colette',mood:m,...x});
module.exports={
h1:T.who(C.blue,H('happy'),[['Philippa’s selling',"Philippa's selling",84],['THREE offers','And today',104,Y,'pop'],['She’s got her lipstick on',"She's put",66]]),
h2:T.big(C.deep,[['$430,000',"One's for four hundred and thirty",120],['$442,000',"One's for four hundred and forty",140],['$455,000',"And one's for",210,Y,'pop']]),
h3:T.talk(C.bad,K('calm'),[['Philippa','I’ll take the BIG one!',"I'll take"],['Colette','(puts on her glasses)','And Colette'],['Colette','That’s the SMALLEST.',"That's the smallest"]],{z:72}),
guess:T.guess('How can it be the smallest?',[['warn','Colette’s made a mistake','Has Colette'],['cash','It isn’t real money',"Isn't it"],['seed','Something comes off it','Or does']]),
c1:T.talk(C.blue,H('happy',{arm:'phone'}),[['Philippa','I need two HOURS.','I need two'],['Philippa','Don’t talk to ADMIRAL.','And please'],['Mia','…Admiral?',"He's a parrot"]],{z:74}),
c2:T.who(C.deep,M('worried'),[['“Too SMALL!” ×3','Three people',88],['It’s the BIGGEST',"It's the biggest",88],['So WHO told them?','And who told',82,Y]]),
c3:T.big(C.night,[['41 pages','There are forty',150],['Page 1: $455,000',"Page one's",110],['Keep reading…','And Mia keeps',110,Y]]),
c4:T.talk(C.blue,K('happy'),[['Colette','People look at the TOP line.','People look'],['(the old calculator)','tap tap tap','And she gets'],['Colette','I like the BOTTOM one.','I like the']],{z:70}),
c5:T.mail(C.deep,'Offer A','Dear Philippa…',[['[a photo: three children and a dog]',"There's a letter"],['“We can see ourselves there…”','There are three'],['“Don’t send her that,” says Colette',"Don't send","Don't send"]]),
end:T.who(C.bad,H('worried'),[['$455,000','It says four',110],['In black and white',"It's in black",78],['And it ISN’T the biggest',"And it isn't",68,Y]]),
turn:T.turn(5,'Find the five','What’s on page <em>six?</em>','And then ask')};
