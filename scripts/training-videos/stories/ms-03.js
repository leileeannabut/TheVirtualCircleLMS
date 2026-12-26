const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),K=(m,x={})=>({who:'crane',mood:m,...x}),V=(m,x={})=>({who:'okoye',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('calm'),[['She tested his nose',"A doctor's",76],['It doesn’t work',"It doesn't",84,Y],['And it’s from the crash',"And it's from",66]]),
h2:T.who(C.bad,K('calm'),[['He’s got a page, too','But Mr',72],['TWO YEARS before',"It's from",84,Y,'pop']]),
h3:T.mail(C.black,'A note from 2024','A bad cold',[['[Anosmia]','Anosmia'],['= can’t smell','It means']]),
h4:T.talk(C.deep,M('worried'),[['','I know that page.','And Mia'],['','I put it in the BOX.','She put']],{z:80}),
guess:T.guess('What does the page mean?',[['no','He couldn’t smell','Couldn'],['who','It’s another Leo','Is it another'],['q','It doesn’t say that','Or doesn']]),
c1:T.cards(P,'Like Lego',[['key','AN','without','An is'],['key','OSM','smell','Osm is'],['ok','Take it to pieces','','Take it']]),
c2:T.steps(C.deep,'34 lines',[['HPI','H P I'],['C/O','C slash'],['R/O','R slash']]),
c3:T.talk(C.blue,V('worried'),[['','It was POSITIVE!','My uncle'],['','We had a party!','We had'],['Dr. Okoye','Oh dear. Was he very ILL?','Oh dear']],{z:70}),
c4:T.talk(C.deep,D('happy'),[['The page','Fever. Cough. Throat.','Fever'],['Dana','It isn’t a list of problems.',"It isn't a list"],['Dana','It’s a list of QUESTIONS!',"It's a list"]],{z:62}),
c5:T.who(C.black,M('worried'),[['A tiny mark','There was',90],['“It’s only DIRT.”',"She'd thought",80,Y],['So she left it out','So she',72]]),
end:T.big(C.black,[['Bigger','She makes',110],['And bigger','And bigger',150],['It isn’t dirt',0.8,96,Y]]),
turn:T.turn(5,'Find the five','What was <em>beside</em> that word?','And then ask')};
