const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'nadiay',mood:m,...x});
module.exports={
h1:T.who(C.blue,A('happy'),[['This is Nadia','This is',100],['Harbor Yoga',"She's got",92],['6:00 → 6:30','The Monday',110,Y]]),
h2:T.steps(C.deep,'Changed to 6:30',[['The schedule','Mia changes'],['The banner','And the banner'],['The bottom of the page','And the bottom']]),
h3:T.who(C.bad,A('worried'),[['Monday, 6:00 PM',"It's Monday",84],['A lady, in the SNOW',"There's a lady",72],['“It says SIX.”','It says six',92,Y]]),
guess:T.guess('Where does it still say six?',[['phone','She’s got an old page','Is she looking'],['who','She got it wrong','Did she'],['q','It isn’t on the page','Or is']]),
c1:T.steps(C.blue,'Three bills',[['The address','The address'],['The land','The land'],['The house','And the house']]),
c2:T.who(C.deep,M('happy'),[['Her OWN key',"Mia's got",96],['Kitchen: yes','It opens',88],['Roof: no',"It doesn't",88,Y]]),
c3:T.steps(C.blue,'One small change',[['A copy','A copy'],['A change','A change'],['A look','A look'],['Walk in, like a stranger','And then she']]),
c4:T.talk(C.deep,M('worried'),[['The page','Welcome to our journey of mindful movement.','Welcome'],['Her mother','How MUCH is it?','How much']],{z:88}),
c5:T.talk(C.blue,{who:'theod',mood:'calm',arm:'phone'},[['Theo','Can you UNDO it in one minute?','Can you'],['Mia','What’s the red box?',"What's the"],['Theo','We don’t TOUCH it.',"We don't"]],{z:86}),
end:T.who(C.bad,M('worried'),[['11 people','Eleven',130],['Next Monday: −4°',"It's going",84,Y]]),
turn:T.turn(5,'Find the five','<em>Book</em> a class yourself.','And then book')};
