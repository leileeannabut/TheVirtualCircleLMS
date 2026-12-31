const {T,C,N,Y,P,G,R}=require('./kit.js');
module.exports={
h1:T.who(C.black,{who:'mia',mood:'worried'},[['3:07 AM',0,170,Y,'pop'],['New email','An email',72],['From: Dana Reyes','from Dana',72]]),
h2:T.mail(C.black,'Dana Reyes','Need this done now',[['I’m in court and [can’t talk].',"I'm in court"],['Our supplier has [changed banks].','Our supplier'],['Send [$8,400] to the new account.','Please send'],['You have [one hour].','You have']]),
h3:T.cards(C.bad,'It all fits',[['ok','The right name','','The name'],['ok','It sounds like her','','It sounds'],['ok','She is in court','','And she really'],['pay','$8,400','one click away','Mia is']]),
odd:T.who(C.blue,{who:'mia',mood:'worried'},[['“Does this look odd to you?”','does this',72,Y],['There’s only you','There\'s only',90]],{tag:'Everyone else is asleep'}),
guess:T.guess('Is it really Dana?',[['ok','Yes. Who else could know?','Yes,'],['no','No. She’d never ask','No,'],['q','I can’t tell by looking',"Or can't"]]),
c1:T.cards(P,'Ready before it happens',[['phone','A second network','','A second way'],['bolt','Power for a brownout','','Power'],['talk','A message you’ve practised','','And a message']]),
c2:T.inbox(C.deep,'How does Dana ask for payments?',[['Slack','Payment 9: court reporter','Mia scrolls'],['Slack','Payment 10: records request','In three'],['Slack','Payment 11: office rent','eleven'],['Email','Need this done now: $8,400','This one']],{hit:3,hitAt:'came by email'}),
c3:T.cards(P,'Who else has the key?',[['key','One password everywhere','One key for every door','One password','Risky',R,'one key'],['lock','Long and different','plus a second lock','So make','Safe',G,'And add']]),
c4a:T.big(C.black,[['Dana Reyes','Then she looks',90],['dana@reyes<em>1</em>aw','The address. ',190,'','pop'],['The number 1, not the letter L',"There's a number",84,'#ff9b8a']]),
c4b:T.cards(C.deep,'How do you check?',[['mail','Reply to the email','You’ll get a very good answer',"She doesn't",'Never',R,"You'll get"],['talk','Use the channel you know','Slack, or her own number','She uses','Always',G,'that she already']]),
send:T.chat(C.black,'',[['','An email in your name asked me to pay $8,400.','An email'],['','I haven’t paid anything.','I haven'],['','Did you send it?','Did you']],{z:64,tag:'Slack · 3:20 AM'}),
c5:T.who(C.black,{who:'mia',mood:'worried',dark:1},[['10 minutes','Ten',90],['30 minutes','Thirty',90],['An hour','An hour',90],['What if it’s real?','What if it',84,Y]],{tag:'No answer'}),
reveal:T.who(C.day,{who:'dana',mood:'worried',arm:'phone'},[['3:04 PM','Four',150,P,'pop'],['Out of the courtroom','Dana walks',64],['She stops walking','And she stops',84,R]]),
calm:T.talk(C.win,{who:'dana',mood:'worried',arm:'phone'},[['Dana','That was NOT me.','That was'],['Dana','Please tell me that you didn’t pay it.','Please'],['','I didn’t. I was waiting for you.','didn\'t pay it.']],{z:58}),
how:T.cards(C.deep,'How did they know?',[['law','Court calendars are often public','','Court'],['clock','They knew the hour','','They chose'],['phone','She couldn’t pick up','','when she']]),
turn:T.turn(5,'Now it','What will <em>you</em> do?','What will')};
