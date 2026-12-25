const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'harper',mood:m,...x}),J=(m,x={})=>({who:'jordan',mood:m,...x});
module.exports={
h1:T.who(C.blue,H('calm'),[['Ms. Harper','Ms Harper',120],['One lawsuit','in the middle',84],['No paralegal','And her paralegal',100,Y,'pop']],{tag:'Los Angeles'}),
h2:T.who(C.deep,J('worried'),[['Jordan Davies','Jordan Davies',100],['v. Northline Freight','Jordan is suing',76],['Answer by April 10','They had until',84,Y,'pop']]),
h3:T.big(C.black,[['April 14',"It's the",150],['Nothing.','Nothing',130],['Not one word.','Not one',130,Y]]),
h4:T.talk(C.blue,H('happy',{arm:'phone'}),[['Ms. Harper','They didn’t ANSWER!',"They didn't"],['Ms. Harper','We might win on Tuesday!','We might'],['','Can I check two things first?','Can I check']]),
guess:T.guess('Why so quiet?',[['no','They’re ignoring it','Are they ignoring'],['q','They never got it','Did they never'],['mail','They answered','Or did they']]),
c1:T.steps(P,'A lawsuit is a road',[['The papers','The papers'],['The answer','The answer'],['The questions','The questions'],['The trial','And at the']]),
c2:T.split([C.bad,'“I sent it”',H('worried'),['Not filed yet',"sent isn't"]],[C.win,'“ACCEPTED”',H('happy'),['Now it’s filed',"It's filed"],'when the court']),
c3:T.cards(C.bad,'The proof that they got it',[['ok','Signed','','Signed'],['cal','Dated','','Dated'],['house','A warehouse?','','But the address']]),
c4:T.steps(C.deep,'If they really are late',[['Go on without them','you can ask'],['It’s called a default',"It's called"],['Be very sure','But be']]),
where:T.cards(P,'Where could an answer be?',[['law','The court’s list','',"On the court's"],['file','The notes','','In the notes'],['mail','An email','','Or in']]),
beth:T.talk(C.black,M('worried'),[['','Who’s Beth?',"Who's Beth"],['Ms. Harper','Beth LEFT.','Beth left'],['Ms. Harper','…Oh no.','three weeks']],{z:64}),
reveal:T.inbox(C.win,'Beth’s inbox',[['Office','Happy birthday, Carl!','Eleven'],['Office','Who ate Carl’s cake?','birthday'],['The court','Answer filed, April 9','And one']],{hit:2,hitAt:'Answer filed'}),
c5:T.who(C.deep,H('worried'),[['They weren’t late',"They weren't",84],['A day EARLY','a day early',120,Y,'pop'],['“I was going to tell the judge”','And Ms Harper',60]]),
turn:T.turn(5,'Find the five','<em>Whose inbox</em> does it go to?','And next')};
