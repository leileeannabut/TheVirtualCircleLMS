const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'calloway',mood:m,...x}),D=(m,x={})=>({who:'nadia',mood:m,...x}),L=(m,x={})=>({who:'luz',mood:m,...x});
module.exports={
h1:T.steps(C.blue,'What they said',[['“It’s perfect.”','They said that it was perfect'],['“It’s fine.”','They said that it was fine'],['“We’ll buy it back.”','And now']]),
h2:T.who(C.deep,V('calm'),[['A page of numbers',"There's a page",84],['Blue pen','Ms Calloway',72],['Red pen','And a red',72],['Green pen: it’s RIGHT','And a green',84,Y]]),
h3:T.talk(C.bad,V('worried'),[['Ms. Calloway','It’s $3,000 SHORT.',"It's three"],['Ms. Calloway','I can FEEL it.','I can']],{z:92}),
guess:T.guess('Where’s the $3,000?',[['q','They left something out','Did they'],['table','A wrong number went in','Is one'],['who','She’s wrong this time','Or is']]),
c1:T.cards(P,'Three endings',[['cash','Buyback','They take it back','Buy it'],['star','Another one','The same, but new','Give her'],['key','Keep it','And some money','Or keep']]),
c2:T.talk(C.deep,D('happy',{arm:'phone'}),[['Mia','There’s no news.',"There's no"],['Nadia','A man offered me CASH.','A man'],['Nadia','I said, I’ve got to ask MIA first.','I said']],{z:72}),
c3:T.who(C.blue,M('worried'),[['The recipe: perfect','My aunt',88],['She used SALT','And she used',116,Y,'pop']]),
c4:T.talk(C.deep,D('happy'),[['Nadia','I’ve only got the receipts.',"I've only"],['Nadia','They’re in the PIRATE HAT.',"They're in"]],{z:82}),
c5:T.who(C.blue,L('happy'),[['Two sets of keys','Two sets',72],['The book','The book',72],['A photo of the miles','A photo',72],['A very old COOKIE','And a very',88,Y,'pop']]),
end:T.who(C.bad,V('worried'),[['10 days',"Nadia's got",120],['She’ll sign it','If nobody',84],['She’ll never KNOW',"And she'll",84,Y]]),
turn:T.turn(5,'Find the last','What went into the <em>cake</em>?','And then ask')};
