const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'ben',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),H=(m,x={})=>({who:'robert',mood:m,...x});
module.exports={
h1:T.who(C.blue,B('calm'),[['Ben','This is Ben',150],['Drives a forklift','He drives',84],['Hit on the way home','A driver',76,Y]]),
h2:T.mail(C.win,'The boss','Get well soon!',[['Take all the time that you need.','His boss'],['We’re all thinking of you.','Get well']]),
h3:T.who(C.black,B('worried'),[['A letter','And then',90],['$11,200','Eleven',160],['ALL of it','They want',120,Y,'pop']]),
guess:T.guess('Who’s really asking?',[['mail','Rawlings','Is it Rawlings'],['form','UMR','Is it U M R'],['who','Somebody that he knows','Or is it']]),
c1:T.talk(C.deep,A('worried'),[['Grace','Walter’s clinic was a kitten.',"Walter's"],['Grace','This one is a BEAR.','This one'],['Grace','It has its own law. ERISA.','It has']],{z:60}),
c2:T.who(C.blue,M('happy'),[['Without the thumb, please','Without',74],['“ADMINISTERED by”','Administered',84,Y,'pop'],['not “insured by”',"It doesn't",74]]),
c3:T.who(C.blue,H('happy'),[['Mr. Hayes, 70','This is Mr',96],['One red bicycle','He wants',84],['Medicare paid','And Medicare',100,Y,'pop']]),
c4:T.mail(C.deep,'Medicare','CONDITIONAL payment',[['Amount: $8,400','Eight thousand'],['[Conditional] = so far','That means','so far']]),
wait:T.cards(C.bad,'Two lines about his eyes',[['lens','His eyes?','','And two'],['no','The truck didn’t hit them','','The truck'],['clock','Wait for the last letter','','So we wait']]),
c5:T.sheet(C.blue,'Read every line',['What they paid for','Amount'],[['Ambulance','✓'],['X-ray','✓'],['8 visits, an old football injury','$2,400']],{marks:[[2,0,'Eight visits',Y],[2,1,'Two thousand',R]]}),
page:T.mail(C.black,'The plan document','Page 14',[['Plan Sponsor: Acme Logistics','Page fourteen'],['[Benefits are paid by the employer.]','Benefits','employer']]),
reveal:T.talk(C.win,B('worried'),[['Ben','But that’s where I WORK.',"But that's"],['Ben','He sent me a CARD!','He sent']],{z:72}),
end:T.who(C.win,H('happy',{arm:'wave'}),[['$11,200 → $8,800','The eight',84],['1 red bicycle','Mr Hayes',84],['1 cake','And at work',140,Y,'pop']]),
turn:T.turn(5,'Find the last','<em>Whose money</em> was it?','And then ask')};
