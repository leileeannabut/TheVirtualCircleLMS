const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'harper',mood:m,...x}),J=(m,x={})=>({who:'jordan',mood:m,...x});
module.exports={
h1:T.mail(C.black,'Northline’s lawyer','Dear Ms. Harper,',[['Your client is Jordan Davies.','Your client'],['So who is Jordan [Davis]?','So who','Davis?']]),
h2:T.big(C.deep,[['Complaint: Davies','The complaint',110],['Summons: Davis','The summons',110,Y],['No “E”',"There's no",150,'','pop']]),
h3:T.cards(C.bad,'“A case about a contract”',[['pay','What contract?','','What contract'],['warn','A truck','',"There's a truck"],['no','A red light','','And a red']]),
guess:T.guess('Who is Jordan Davis?',[['type','A typing mistake','Is it just'],['who','Somebody in the crash','Is it another'],['folder','Somebody else’s case','Or is it']]),
c1:T.cards(P,'Three papers, one story',[['file','Complaint','the story','One tells'],['mail','Summons','“you’ve been sued”','One says'],['folder','Cover sheet','which shelf','And one']]),
c2:T.who(C.blue,M('calm'),[['D-A-V-I-E-S','D, A, V',130,Y],['The cat has left','Her cat',72]],{tag:'12:30 AM'}),
c3:T.who(C.deep,H('happy'),[['“The careless driver came flying…”','The careless',66],['A lovely sentence',"It's a lovely",80],['Can you prove it?','Now take',90,Y,'pop']]),
fact:T.steps(C.win,'What’s left?',[['A truck','A truck'],['A red light','A red'],['8:10 AM','Ten past'],['Much stronger',"It's much"]]),
c4:T.cards(P,'If it hurt, ask for it',[['form','The bills','','The bills'],['cash','The pay','','The pay'],['heart','The pain','','The pain']]),
c5:T.sheet(C.blue,'Read it to me',['','Complaint','The other papers'],[['Name','Davies','Davis'],['Case type','Motor vehicle','Breach of contract']],{marks:[[0,1,'Davies',G],[0,2,'Davis.',R],[1,1,'Motor',G],[1,2,'Breach',R]]}),
two:T.talk(C.black,M('worried',{arm:'phone'}),[['','They fit each other.','And they'],['','Did you ever have a CONTRACT case?','Did you ever']],{z:62}),
reveal:T.who(C.win,H('happy'),[['Box 7, 2023','Box seven',84],['Davis v. Sunny Kitchens','Jordan Davis',76],['Yellow','He wanted',90],['MUSTARD','They gave',140,Y,'pop']]),
old:T.steps(C.deep,'An old case, typed over',[['She changed almost everything','She changed'],['Almost','Almost.']]),
turn:T.turn(5,'Find the five','Do they tell the <em>same story</em>?','And then ask')};
