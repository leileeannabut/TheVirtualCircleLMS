const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'calloway',mood:m,...x}),D=(m,x={})=>({who:'nadia',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy',{arm:'phone'}),[['A phone call','This is a story',100],['Nobody shouted','Nobody shouted',76],['Nobody cried','Nobody cried',76]]),
h2:T.steps(C.deep,'Monday, 8:55 PM',[['35 minutes','Thirty-five'],['31 questions','Mia asked'],['“Goodbye!”','And they']]),
h3:T.who(C.bad,M('worried',{arm:'phone'}),[['9 more words','And then Nadia',100],['She dropped her pen','Mia dropped',76],['And she RAN','And she ran',116,Y,'pop']]),
guess:T.guess('Why did she run?',[['warn','It nearly killed somebody','Did the car'],['law','She’s got another lawyer','Has Nadia'],['clock','She’s about to do something','Or is she']]),
c1:T.talk(C.blue,D('worried',{arm:'phone'}),[['Mia','What’s been happening with the car?',"What's been"],['Mia','…','And then'],['Nadia','My daughter COUNTS.','My daughter']],{z:70}),
c2:T.talk(C.deep,M('calm',{arm:'phone'}),[['Nadia','It just acts weird.','It just'],['Mia','If I were next to you, what would I SEE?','If I'],['Nadia','You’d hold on to the DOOR.',"You'd hold"]],{z:66}),
c3:T.talk(C.blue,D('calm',{arm:'phone'}),[['Mia','How many visits?','How many'],['Nadia','A LOT.','A lot'],['Mia','One at a time. Like beads.',"Let's do"]],{z:76}),
c4:T.who(C.black,V('worried',{arm:'phone'}),[['5:30 AM',"It's half",140],['Mia calls her ANYWAY','Mia calls',84,Y,'pop']]),
c5:T.talk(C.deep,D('happy',{arm:'phone'}),[['Mia','I’ll call on Thursday, at noon.',"I'll call"],['Nadia','Even if there’s NOTHING?','Even if'],['Mia','That’s the most important one.',"That's the"]],{z:68}),
end:T.talk(C.bad,M('worried',{arm:'phone'}),[['Mia','Please don’t hang UP.',"Please don't"],['Mia','ONE minute.','One minute'],['Mia','Just one minute.','Just']],{z:86}),
turn:T.turn(5,'Find the five','What did <em>Nadia</em> say?','And then ask')};
