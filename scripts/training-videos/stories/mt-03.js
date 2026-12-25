const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),O=(m,x={})=>({who:'ortiz',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x});
module.exports={
h1:T.who(C.blue,O('calm'),[['Mr. Ortiz','Mr Ortiz',110],['He was a marine','he was a',76],['He drank the water','He drank',84,Y]]),
h2:T.big(C.black,[['1953 – 1987','For more',150],['The water was poisoned','the water',100],['Nobody told them','And nobody',100,Y,'pop']]),
h3:T.cards(C.deep,'Thirty days',[['law','A law','','a law'],['cal','30 days','what he needs','he needs'],['file','20 days','what the papers show','His papers']]),
guess:T.guess('Where are the other ten?',[['q','He’s wrong','Is he'],['no','The paper’s lost','Is the paper'],['cal','He was there twice','Or was he']]),
c1:T.cards(P,'Camp Lejeune',[['warn','Bad water','','Bad water'],['heart','People got ill','','People who'],['law','A law','2022','And a law']]),
c2:T.cards(P,'Who can have a claim?',[['star','Marines','','Marines'],['house','Their families','','Their fam'],['who','People who worked there','','And people'],['no','New claims','closed August 2024','But new']]),
c3:T.who(C.black,A('worried'),[['“Me and Hank”','Two young',90],['It was hot, he said','It was hot',70],['So why the COATS?','So why',120,Y,'pop']]),
reveal:T.big(C.win,[['It isn’t the same trip!',"It isn't",110],['February 1980','in February',170,Y,'pop']]),
count:T.big(C.win,[['20 days','Twenty',100],['+ 16 days','And sixteen',100],['36!','Thirty-six',230,Y,'pop']]),
orders:T.files(C.blue,'Show your work',[['Training orders, June 1978','Training'],['Temporary duty orders, Feb 1980','Temporary']]),
c4:T.steps(P,'Where does a claim go?',[['To the Navy','The claim'],['Six months to answer','They have'],['And then, perhaps, a court','And after']]),
c5:T.talk(C.bad,O('worried'),[['The offer','60 days to answer','Sixty days'],['Mr. Ortiz','What would YOU do, miss?','What would'],['','Let’s ask the attorney.',"Let's ask"]]),
turn:T.turn(5,'Find the five','What are they <em>wearing</em>?','And in your')};
