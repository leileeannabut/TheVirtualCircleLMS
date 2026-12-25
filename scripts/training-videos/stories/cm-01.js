const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),O=(m,x={})=>({who:'rosa',mood:m,...x});
module.exports={
h1:T.who(C.blue,O('happy'),[['This is Rosa','This is Rosa',110],['She sells shoes','She sells',80],['A car hit hers, from behind','A man drove',72,Y]]),
h2:T.cards(C.deep,'Therapy, twice a week',[['ok','Monday','','Twice'],['no','Wednesday','She didn’t come','And last','?',R,"she didn't"]]),
h3:T.mail(C.bad,'(nobody)','Case note',[['Called client.','Called client'],['[She’s fine.]',"She's fine",'Nobody']]),
guess:T.guess('Why has Rosa stopped coming?',[['heart','She’s better','Is she better'],['moon','She’s lost interest','Has she'],['q','Something that nobody asked about','Or is it']]),
c1:T.cards(P,'Who knows?',[['heart','The clinic?','','The clinic','No',R,"doesn't know"],['law','The attorney?','','The attorney','No',R,0.45],['who','YOU','in the middle','Somebody has']]),
c2:T.who(C.blue,M('worried'),[['8 stops','Every case',110],['The file: stop 5','The file says',72],['The clinic: she got off','The clinic says',72,Y,'pop']]),
c3:T.talk(C.deep,O('calm',{arm:'phone'}),[['','Are you still treating?','Are you'],['Rosa','I’m fine. Thank you.',"I'm fine"]],{z:66,end:0}),
c4:T.talk(C.blue,A('calm'),[['Grace','It isn’t the clinic’s job.',"It isn't the clinic"],['Grace','It isn’t the attorney’s.',"It isn't the attorney"],['Grace','Things fall between desks, dear.','Things']],{z:58}),
c5:T.talk(C.black,D('happy'),[['Dana, as the insurance company','She’s FINE? Lovely.',"She's fine"],['Dana, as the insurance company','Then we don’t owe her anything.','Then we']],{z:62}),
again:T.talk(C.win,M('calm',{arm:'phone'}),[['','Rosa, how have your EVENINGS been?','Rosa, how']],{z:76}),
quiet:T.who(C.black,O('worried',{arm:'phone'}),[['…','And for',220,Y]]),
turn:T.turn(5,'Find the five','<em>How</em> do you ask?','And then ask')};
