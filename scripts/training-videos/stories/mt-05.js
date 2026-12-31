const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'carol',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x});
module.exports={
h1:T.who(C.blue,K('calm'),[['Carol Diaz','Carol Diaz',110],['Zantac','Zantac',90,Y],['And then she got ill','And then',76]]),
h2:T.mail(C.black,'The law office','Dear client,',[['Your case has been [dismissed].','Your case','dismissed']]),
h3:T.mail(C.blue,'The law office','Dear client,',[['Your case is [going ahead].','Your case','going ahead']]),
guess:T.guess('Which one is true?',[['no','It’s over','Is it the first'],['ok','It’s going ahead','Is it the second'],['mail','Both of them','Or is it']]),
c1:T.cards(P,'What people say',[['warn','It could turn into something harmful','','the drug'],['talk','Nobody warned them','','And that']]),
c2:T.chat(C.deep,'What do you write?',[['Carol','I took it most days.','I took it'],['','“Most days, per client”','Write that']],{z:66}),
c3:T.who(C.blue,A('happy'),[['The pharmacy’s list','The pharmacy',76],['The supermarket?','But what',84],['11 loyalty cards','eleven',110,Y,'pop']]),
c4:T.cards(C.bad,'Florida, December 2022',[['talk','The experts','','the experts'],['no','They can’t speak',"",'speak'],['law','Those cases are finished','','And without']]),
where:T.who(C.deep,D('worried'),[['What happened?','Everybody',84],['WHERE?','where',200,Y,'pop']]),
reveal:T.split([C.bad,'Federal court',{who:'dana',mood:'worried'},['Dismissed','in that court']],[C.win,'State court',K('happy'),['Still open',"it's still"],'Her case']),
both:T.big(C.black,[['Both letters were true','So both',100],['One letter, sent to EVERYBODY','But somebody',104,Y,'pop']]),
c5:T.steps(P,'What do we tell her?',[['Not “great news”','Not, great'],['Not “we’ll win”',"Not, we'll"],['Just what’s true','Just what'],['A day for the next call','And a day']]),
turn:T.turn(5,'Find the five','Which <em>court</em> are they in?','And before')};
