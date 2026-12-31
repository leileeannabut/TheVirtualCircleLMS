const {T,C,N,Y,P,G,R}=require('./kit.js');
module.exports={
h1:T.mail(C.black,'Blue Pine','“We received your Rivera folder.”',[['[Was this meant for us?]','Was this','Was this']]),
h2:T.cards(C.bad,'What the stranger could read',[['file','Private agreements','','Private'],['house','A client’s address','','A client'],['type','His signature','','His signature']]),
h3:T.big(N,[['Nobody broke in.','Nobody',100],['No password was stolen.','No password',100],['Somebody opened the door.','Somebody',130,Y,'pop']]),
files:T.files(C.blue,'Which one did he sign?',[['final.pdf','Final. '],['final2.pdf','Final two'],['Final NEW.pdf','Final new'],['final (use this one).pdf','Final, use'],['final signed??.pdf','Eleven'],['FINAL final.docx','Eleven files'],['final - Copy.pdf','files,'],['…and 4 more','and only']]),
guess:T.guess('How did they get in?',[['key','A stolen password','Did somebody steal'],['phone','A laptop left open','Did somebody leave'],['link','Given, and passed on','Or was']]),
c1:e=>[P,`<h1 class="top">A name that says what it is</h1><div style="display:flex;flex-wrap:wrap;gap:26px;justify-content:center;max-width:1700px">${[['2026-12-09','The date'],['Rivera','The client'],['Purchase Agreement','The document'],['SIGNED','And the word']].map(([t,a],i)=>`<div class="c" style="width:auto;min-height:0;padding:36px 54px;${require('./kit.js').$a('pop',require('./kit.js').at(e,a),e.d)}"><h2 style="font-size:72px;${i===3?`color:${G}`:''}">${t}</h2></div>`).join('')}</div>`],
c2:T.cards(C.deep,'Who can open it?',[['lock','Restricted','Only the people you name','Restricted'],['link','Anyone with the link','The shop, their partner, and whoever is next','Anyone with','Anyone',R,'means anyone'],['who','You sent it to one person','The link can’t tell','You send it']]),
c3:T.cards(P,'What can they do inside?',[['lens','Viewer','Reads','A viewer'],['talk','Commenter','Reads, and leaves notes','A commenter'],['file','Editor','Can change everything','An editor']]),
c4:T.chat(C.deep,'Suggest. Don’t rewrite.',[['','I’ve suggested a clearer sentence. And what’s the date here?','She suggests'],['Dana','Much better, yes. It’s March 3.','Dana sees']],{z:58}),
c5:T.steps(P,'You prepare. They sign.',[['Prepare the form','Mia prepares'],['Send it for signature','and sends'],['Never sign for somebody else','She never']]),
tue:T.who(C.black,{who:'mia',mood:'worried'},[['Sent mail · Tuesday','Mia searches',64,Y],['To: the print shop','a print shop',58],['They needed: one page','one page',58],['She sent: the whole folder','to the whole',58,'#ff9b8a']]),
reveal:T.who(C.black,{who:'mia',mood:'worried',dark:1,arm:'none'},[['Sent by:','That',70],['Mia','was Mia',260,Y,'pop']]),
door:T.cards(C.deep,'What would you do?',[['link','Passed along','The shop, then Blue Pine','The print'],['who','Nobody else knows','','Nobody else'],['q','Close it, and say nothing?','','She could']]),
send:T.phone(C.black,'Dana',[['I made a mistake on Tuesday.','What happened'],['I sent a link to the whole folder.','Her own'],['It’s Restricted now.','What she'],['From now on: one file, by name.','And what will']],[['What happened','What happened'],['Her own part','Her own'],['What she’s fixed','What she'],['What will be different','And what will']]),
calm:T.talk(C.win,{who:'dana',mood:'happy'},[['Dana','Thank you for telling me before I had to ask.','Thank you']],{z:66,tag:'Texas · 10:55 AM'}),
turn:T.turn(5,'Now it','What will <em>you</em> say?','What will')};
