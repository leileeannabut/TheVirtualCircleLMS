const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),I=(m,x={})=>({who:'ingrid',mood:m,...x}),F=(m,x={})=>({who:'faye',mood:m,...x});
module.exports={
h1:T.talk(C.blue,F('worried'),[['A lady at work','It’s so sad about Slow River.',"It's so sad"],['A lady at work','They’ve CLOSED.',"They've closed"],['A lady at work','I asked my phone.','I asked']],{z:78}),
h2:T.who(C.deep,F('worried'),[['There’s clay on her sleeve',"Faye's got",68],['She was there YESTERDAY','She was there',70],['With 14 other people','And so were',76,Y]]),
h3:T.phone(C.bad,'Is Slow River Pottery open?',[['Slow River Pottery has permanently closed. [1] [2]','It has permanently']],[['Closed?','It has permanently'],['Very polite',"It's very polite"],['Very SURE',"And it's very"]]),
guess:T.guess('Who told it that?',[['ai','It made it up','Did it make'],['house','The school down the road','Was it the'],['who','Ingrid did','Or was it']]),
c1:T.sheet(C.deep,'Is Slow River open?',['Time','The answer'],[['First','Closed'],['Second','Closed'],['Third','Open on SUNDAYS']],{marks:[[0,1,'Mia asks it once',Y],[1,1,'She asks it twice',Y],[2,1,'She asks it again',Y]]}),
c2:T.who(C.blue,M('calm'),[['“Closed [2]”',"There's a little two",92],['It’s a LINK',"It's a link",88],['So what’s the [1]?',"There's a little one",80,Y]]),
c3:T.talk(C.deep,I('happy'),[['Ingrid','Everybody KNOWS we moved!','Everybody knows'],['Mia','Where does it SAY that?','And where'],['Ingrid','I made a POSTER!','I made']],{z:80}),
c4:T.cards(C.black,'One small pottery school',[['house','2 addresses','','Two addresses'],['phone','3 phone numbers','','Three phone'],['pay','4 prices','And some fish','Four prices']]),
c5:T.talk(C.deep,I('worried',{arm:'phone'}),[['Ingrid','My cousin says, keep the robots OUT.','My cousin'],['Mia','Which ones?','Which ones'],['Mia','They don’t all do the same thing.','They don']],{z:74}),
end:T.who(C.bad,M('worried'),[['It didn’t make it up',"It didn't",78],['It was QUOTING somebody','It was quoting',70],['Mia never clicked on [1]','And Mia',70,Y]]),
turn:T.turn(5,'Find the five','What’s the little <em>number one?</em>','And then ask')};
