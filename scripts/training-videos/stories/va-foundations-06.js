const {T,C,N,Y,P,G,R}=require('./kit.js');const liza=(m)=>({who:'liza',mood:m,day:true});
module.exports={
h1:T.big(C.black,[['“Wait.','Wait',130],['Don’t press that.”',"Don't press",170,Y,'pop'],['One second before Enter','One second',70]]),
h2:T.who(C.day,{who:'liza',mood:'happy',day:true,arm:'wave'},[['Liza','This is Liza',110],['Mia’s cousin','She\'s Mia',58],['Her first client','and she has',58],['A mistake she couldn’t see','And she was about',58,R]]),
h3:T.cards(N,'What did Mia see?',[['ok','No virus','','There was no'],['ok','No fake website','','No fake'],['q','So what was it?','','So what']]),
fast:T.steps(C.deep,'Nine seconds',[['Paste','Paste.'],['Enter','Enter.'],['Copy','Copy.'],['Send','Send.']]),
stop:T.who(C.black,{who:'mia',mood:'worried',day:true},[['Email 31','So she pastes',64,Y],['“Write a nice reply”','write a nice',64],['STOP','Mia grabs',220,'#ff9b8a','pop']]),
guess:T.guess('What did Mia see?',[['type','A spelling mistake','A spelling'],['link','A fake website','A fake'],['who','A person','Or a person']]),
c1:T.cards(P,'Four steps',[['lens','Check','Is it allowed?','Check that'],['folder','Prepare','The facts','Prepare'],['ai','Ask','The tool’s part','Ask.'],['ok','Review','Before it goes','And review']]),
c2:T.talk(C.deep,liza('worried'),[['The AI’s draft','We’ll send you a full refund today!',"we'll send"]],{z:58,head:['Nobody agreed to that','Nobody had',64,Y]}),
c3:T.cards(C.bad,'What it can’t see',[['law','Your client’s rules','','It doesn\'t know your'],['table','What’s in your sheet',"","It doesn't know what"],['talk','“I don’t know”','It rarely says so','And it won']]),
c4:T.cards(P,'A person in the middle',[['ai','AI drafts','','The A I'],['who','A person reads','','A person reads'],['mail','Then it’s sent','','And then']]),
c5:T.mail(C.black,'a customer','Broken order',[['My name is [Maria Lopez]','as if she','A full name'],['My number is [512-555-0143]','as if she','A phone number'],['Order [#48213] arrived broken','as if she','An order'],['and [my daughter cut her hand]','as if she','And a little']]),
reveal:T.big(N,[['Liza saw email number 31.','Liza had',90],['Mia saw a person.','Mia had',170,Y,'pop']]),
share:T.big(C.black,[['Paste = share','Whatever you paste',220,Y,'pop'],['And you can’t un-share it','And you can',84]]),
clean:T.cards(C.deep,'Take the person out',[['who','[Customer]','not her name','The customer'],['warn','A broken order','not the number','A broken'],['heart','A minor injury','not whose','A minor'],['ok','Nobody can tell','','And nobody']]),
calm:T.talk(C.win,liza('happy'),[['The owner','Can I have your checklist, for the whole team?','Can I have']],{z:62,tag:'Monday'}),
turn:T.turn(5,'Now it','What will <em>you</em> paste?','What will')};
