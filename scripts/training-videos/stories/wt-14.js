const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),B=W('bram'),S=W('sveta'),K=W('coco'),L=W('mrlund');
module.exports={
h1:T.who(C.night,M('happy'),[['Mia’s made something',"Mia's made",80],['A little CALCULATOR',"It's a little",84,Y],['With an owl on it',"and it's got",72]]),
h2:T.who(C.blue,K('happy'),[['Next to her flour bag','Coco tries',68],['Right. Right. Right.',"It's right",80],['41 times: RIGHT','Forty-one',96,Y]]),
h3:T.split([C.deep,'The calculator',M('worried'),['$100','The calculator'],0],[C.bad,'The flour bag',K('worried'),['$90','The flour bag'],'The flour bag']),
guess:T.guess('Why’s it wrong for one?',[['ai','The AI made a mistake','Did the A I'],['type','Coco added it up wrong','Did Coco'],['q','There’s something it doesn’t know','Or is there']]),
c1:T.talk(C.blue,K('happy'),[['Mia','What are the rules?','What are'],['Coco','50 or more, 10% off.','Fifty or more'],['Coco','That’s ALL of them.',"That's it"]],{z:74}),
c2:T.who(C.deep,S('calm'),[['“It isn’t WRONG,”',"It isn't",88],['“It’s doing what you SAID.”',"It's doing",84,Y]]),
c3:T.steps(C.win,'Mia’s test sheet',[['11 tests','There are eleven'],['All green',"They're all"],['Every customer’s MADE UP','And every']]),
c4:T.talk(C.deep,K('happy',{arm:'phone'}),[['Coco','I’ll paste in the WHOLE list!',"I'll paste"],['Mia','Please don’t.','Please'],['Mia','It wouldn’t know, anyway.',"It wouldn't"]],{z:72}),
c5:T.who(C.black,K('worried'),[['Who knows ALL the rules?','Who knows',80],['She looks at the ceiling','Coco looks',68],['Somebody’s SNORING','Upstairs',84,Y]]),
end:T.who(C.bad,L('calm'),[['The code’s right',"The code's",80],['The sums are right','The sums',80],['And Mr. Lund’s still WRONG','And Mister',76,Y]]),
turn:T.turn(5,'Find the five','What did <em>nobody</em> tell it?','And then ask')};
