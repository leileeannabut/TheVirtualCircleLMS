const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),O=(m,x={})=>({who:'rosa',mood:m,...x}),V=(m,x={})=>({who:'webb',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('calm'),[['Mr. Webb',"His name's",130],['He hit Rosa’s car',0.02,72],['Where IS he?',"And we can't",110,Y,'pop']]),
h2:T.cards(C.bad,'',[['file','The lawsuit','','A lawsuit'],['who','Into his hand','','until somebody'],['house','Knock, knock','','So we']]),
h3:T.cards(C.black,'Nobody’s home',[['no','March 5','','The fifth'],['no','March 8','','The eighth'],['no','March 11','','The eleventh']]),
guess:T.guess('Where is Mr. Webb?',[['lock','He’s hiding','Is he hiding'],['house','He’s moved away','Has he'],['q','He’s there. It’s US','Or is he']]),
c1:T.talk(C.deep,O('worried',{arm:'phone'}),[['Rosa','Will there be a HAMMER?','Will there'],['Rosa','On television, there’s always a hammer.','On television'],['','Today, there’s a PDF.',"Today, there's"]],{z:58}),
c2:T.cards(P,'14 Elm Street',[['house','Curtains: closed','','His curtains'],['ok','Milk bottle: clean','',"There's a clean"],['talk','“He’s out.”','His boss',"He's out"]]),
c3:T.talk(C.blue,O('worried'),[['The other side','Describe every pain since 2016.','Describe'],['Rosa','EVERY pain?','Every pain?'],['Rosa','I’ve had two BABIES!',"I've had"]],{z:60}),
c4:T.talk(C.win,O('calm'),[['Dana','Do you know what time it is?','Do you'],['Rosa','Yes.','Yes'],['Dana','PERFECT.','Perfect']],{z:68}),
c5:T.talk(C.deep,A('happy'),[['','Is a Saturday a DAY?','Is a'],['Grace','Look it up, dear.','Look it'],['Grace','Then ask Dana.','Then ask']],{z:66}),
log:T.sheet(C.black,'Bea’s visits',['Day','Time','Answer'],[['March 5','10:05 AM','—'],['March 8','10:10 AM','—'],['March 11','10:00 AM','—']],{marks:[[0,1,'Five past',Y],[1,1,'Ten past',Y],[2,1,"Ten o'clock",Y]]}),
turn:T.turn(5,'Find the last','What’s <em>the same</em>?','And then ask')};
