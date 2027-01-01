const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),U=W('ruben'),H=W('thorne');
module.exports={
h1:T.who(C.blue,M('surprised'),[['A box of evidence',"There's a box",80],['312 pages','Three hundred',110,Y],['3 videos','and three videos',96]]),
h2:T.cards(C.deep,'In the report',[['who','Cole','1 camera','Cole'],['who','Haas','1 camera','Haas'],['who','Lim','1 camera','And Lim']]),
h3:T.who(C.bad,U('think'),[['Ruben plays them all','And Ruben',76],['He counts again','And then he counts',76],['FOUR voices','There are four',120,Y]]),
guess:T.guess('Who’s the fourth?',[['house','The man from the garage','Is it the man'],['phone','The police radio','Is it the police'],['q','Somebody who isn’t in the report','Or is it somebody']]),
c1:T.cards(C.blue,'The witness statement',[['file','16','','Page sixteen','Here',G,'Page sixteen'],['q','17','',"So where's",'Missing',R,'page seventeen'],['file','18','','Page eighteen','Here',G,'Page eighteen']]),
c2:T.split([C.pur,'The report',M('think'),['7:00',"seven o'clock"],0],[C.win,'The laundromat',U('calm'),['6:02','two minutes'],'The laundromat']),
c3:T.talk(C.deep,M('calm'),[['✗','Send EVERYTHING, now!!','Send everything'],['✓','1. Page 17. 2. The dispatch log. 3. The 911 call…','So Mia asks']],{z:56}),
c4:T.who(C.blue,H('worried'),[['Every date, TWICE',"Every date's",84,Y],['“If I’m late…',"if I'm late",72],['it isn’t my SORRY that counts.”',"it isn't my",76]]),
c5:T.mail(C.deep,'A cousin','A small question',[['Could I [just see the names]?','Could I','just see']],{}),
end:T.who(C.black,U('surprised'),[['“He came in when it was OPEN.”','He came in',80,Y],['“He said hi.”','He said hi',84],['A cough. A truck.','And then there',72]]),
turn:T.turn(5,'Find the five','Who did nobody <em>write down?</em>','And then ask')};
