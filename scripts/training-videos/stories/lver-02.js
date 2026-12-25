const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),J=(m,x={})=>({who:'jane',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),K=(m,x={})=>({who:'pike',mood:m,...x});
module.exports={
h1:T.who(C.blue,J('happy'),[['Soup','Jane',130],['Ring, ring','And the',110,Y,'pop']],{tag:'7:10 PM'}),
h2:T.talk(C.black,K('calm',{arm:'phone'}),[['Mr. Pike','You owe $1,223.21.','You owe'],['Mr. Pike','For the ambulance.','For the']],{z:68}),
h3:T.mail(C.win,'Metro EMS (the ambulance)','Re: Jane Rivera',[['Signed: March 10',"It's signed"],['Balance: [$0.00]','And it says']]),
guess:T.guess('Who’s right?',[['mail','The letter: $0','Is it the letter'],['phone','Mr. Pike: $1,223.21','Is it Mr'],['ok','Both of them','Or are']]),
c1:T.talk(C.deep,A('calm'),[['Grace','Don’t pay him.',"Don't pay"],['Grace','Don’t SHOUT at him, either.',"And don't"],['Grace','He may be right, dear.','Because']],{z:62}),
c2:T.cards(C.bad,'Sent back',[['form','Jane’s form','','The X-ray'],['no','Can’t read the signature','',"They can't"],['q','A cat’s foot?!','',"There's a cat"]]),
cat:T.talk(C.blue,J('happy'),[['Jane','His name’s Mozart.','His name'],['Jane','He likes the scanner.','He likes'],['Jane','It’s warm.',"It's warm"]],{z:66}),
c3:T.cards(C.deep,'Which one is it?',[['file','scan','','Scan.'],['file','scan1','','Scan one'],['file','letter final','','Letter final'],['q','final_FINAL2','','Or, final']]),
c4:T.steps(P,'Read it slowly',[['The name','The name'],['The date','The date'],['The zero','The zero'],['…and one small word','And one']]),
word:T.big(C.black,[['It doesn’t say “paid”',"It doesn't",100],['“Transferred”','It says, trans',190,Y,'pop']]),
c5:T.talk(C.blue,K('happy',{arm:'phone'}),[['','Good morning, Mr. Pike.','Good morning'],['','I think that you might be RIGHT.','I think'],['Mr. Pike','…Could you say that again?','He drops']],{z:60}),
turn:T.turn(5,'Find the five','Paid, or <em>moved</em>?','And then ask')};
