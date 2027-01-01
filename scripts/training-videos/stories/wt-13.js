const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),B=W('bram'),S=W('sveta'),K=W('coco');
module.exports={
h1:T.who(C.blue,B('happy'),[['Tuesday morning',"It's Tuesday",72],['Bram’s DANCING',"and Bram's",88],['84 orders!','Eighty-four',120,Y]]),
h2:T.sheet(C.deep,'The report',['Monday','Orders'],[['November 1','40'],['November 8','84']],{marks:[[1,1,"It's doubled",Y]],end:['So he’s ordered more FLOUR',"So he's ordered",72,Y]}),
h3:T.who(C.bad,K('worried'),[['Coco’s counted the till',"And Coco's",76],['Twice','Twice',76],['It’s 42',"It's forty-two",140,Y]]),
guess:T.guess('Where are the other 42?',[['cash','They ordered, and didn’t pay','Did people'],['pay','The till’s missed some','Has the till'],['q','Something’s counted wrong','Or is something']]),
c1:T.cards(C.blue,'Two Mondays',[['cash','Orders','','Twice as many orders','Twice',P,'Twice as many orders'],['file','Pages','','Twice as many pages','Twice',P,'Twice as many pages'],['who','People','','And how many people','The SAME',R,'The same']]),
c2:T.talk(C.deep,S('calm'),[['Sveta','There’s ONE tag.',"There's one"],['Sveta','I’d know if there were two.',"I'd know"]],{z:76}),
c3:T.who(C.blue,K('happy'),[['“I was on the RADIO!”','I was on',80],['“Maybe it’s me!”',"Maybe it's",80],['Nobody can put a label on a VOICE','But nobody',66,Y]]),
c4:T.mail(C.deep,'A lady in Denmark','A small question',[['What does your website [know about me]?','What does','know about']],{}),
c5:T.who(C.black,M('calm'),[['ONE cinnamon roll','Mia orders',92,Y],['She watches the screen','And she watches',72],['Everybody leans in','And everybody',72]]),
end:T.split([C.win,'The report',B('happy'),['84','Eighty-four'],0],[C.bad,'The till',K('worried'),['42','Forty-two'],'Forty-two']),
turn:T.turn(5,'Find the five','Who’s doing the <em>counting?</em>','And then ask')};
