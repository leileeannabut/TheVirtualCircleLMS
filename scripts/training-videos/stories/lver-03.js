const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),J=(m,x={})=>({who:'jane',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),B=(m,x={})=>({who:'marcy',mood:m,...x});
module.exports={
h1:T.who(C.win,J('happy'),[['Wednesday',"It's Wed",84],['Friday: the piano!','On Friday',90],['Every line is green','Every line',84,Y,'pop']]),
h2:T.who(C.blue,B('happy'),[['Marcy, at Core PT','This is',84],['$3,100','Jane owes',160,Y],['In writing',"And she's",84]]),
h3:T.mail(C.bad,'MedRecovery Funding','Notice of lien: Jane Rivera',[['Services at: Core PT','They want'],['Amount: $3,100.00','three thousand'],['Dates: [the same visits]','For the same']]),
who:T.talk(C.black,B('worried',{arm:'phone'}),[['','Marcy, who are they?','Marcy'],['Marcy','Med-WHO?','Med, who']],{z:78}),
guess:T.guess('Who gets the $3,100?',[['heart','Core PT','Is it Core'],['mail','MedRecovery','Is it Med'],['cash','Both','Or is']]),
c1:T.cards(P,'Who ARE they?',[['no','Not doctors','','They aren'],['who','Never met Jane','',"They've"],['pay','But you can BUY a debt','','But you']]),
c2:T.sheet(C.deep,'Side by side',['Core PT','MedRecovery'],[['Core PT','Core PT'],['09/08 to 11/24','09/08 to 11/24'],['$3,100','$3,100']],{marks:[[0,1,'The same clinic',Y],[1,1,'The same dates',Y],[2,1,'The same number',Y]]}),
c3:T.talk(C.blue,B('worried',{arm:'phone'}),[['','Did you SELL it?','Did you'],['Marcy','I’d know if we had.',"I'd know"],['Marcy','Hold on. I’m going UPSTAIRS.','Hold on']],{z:60}),
c4:T.who(C.bad,M('worried'),[['“Broken TOE?”','A broken',96],['1998','She typed',150,Y],['It should be 1988',"So it's",80]]),
tell:T.talk(C.deep,{who:'dana',mood:'calm'},[['','I opened the wrong file.','And she'],['Dana','Good that you told me.','right away']],{z:66}),
c5:T.talk(C.blue,A('calm'),[['Grace','Core PT. $3,100.','Core PT'],['Grace','Paid to WHOM?','Paid to']],{z:78,tag:'Thursday, 4 PM'}),
mail:T.mail(C.black,'Marcy, Core PT','Upstairs',[['Mia, I’m so sorry.',"It's from"],['It’s about a [date].',"And it's"]],{at:.2}),
turn:T.turn(5,'Find the last','Who gets <em>the check</em>?','And then')};
