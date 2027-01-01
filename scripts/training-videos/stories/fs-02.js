const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),I=(m,x={})=>({who:'ingrid',mood:m,...x}),F=(m,x={})=>({who:'faye',mood:m,...x});
module.exports={
h1:T.who(C.win,I('happy',{arm:'phone'}),[['“We’re NUMBER ONE!”',"We're number",80],['And it’s true',"And it's true",80],['9 people came','And last month',92,Y]]),
h2:T.steps(C.deep,'Every morning',[['She’s the first on the page',"She's the first"],['She checks it','She checks'],['The phone doesn’t ring','And the phone']]),
h3:T.who(C.bad,M('worried'),[['11,000 people live here','There are eleven',72],['She’s at the TOP','How can you',84],['And nobody SEES her','and nobody',76,Y]]),
guess:T.guess('Why did nobody find her?',[['no','Google’s got it wrong','Has Google'],['heart','Nobody wants pottery','Does nobody'],['lens','Nobody’s searching for THAT','Or is nobody']]),
c1:T.talk(C.blue,I('happy'),[['Ingrid','I don’t call it a CLASS.','I don'],['Ingrid','It’s a Tactile Clay JOURNEY.',"It's a Tactile"],['Mia','What does your SISTER call it?','And what']],{z:74}),
c2:T.cards(C.deep,'Every single week',[['q','Is it hard?','','Is it hard'],['who','What do I wear?','','What do I'],['heart','Can I bring my kid?','No answer on the page','Can I bring']]),
c3:T.who(C.deep,I('calm'),[['The dates? On the poster','The dates',68],['The price? On the poster','The price',68],['The poster’s a PICTURE','And the poster',76,Y]]),
c4:T.cards(C.black,'Which one’s new?',[['file','“7 Benefits of Pottery”','Everybody’s got one',"Everybody's"],['star','“Put your elbows on your knees”','Nobody else has got this one',"Nobody's"]]),
c5:T.who(C.night,M('worried'),[['She opens the table','Mia opens',74],['Position: 1.0','Position',100],['And what’s NEXT to it?','And then she',74,Y]]),
end:T.who(C.bad,I('happy',{arm:'phone'}),[['Number one',"She's number",100],['REALLY number one',"She's really",82],['For WHAT?','Number one for',110,Y]]),
turn:T.turn(5,'Find the five','What does Ingrid <em>type?</em>','And then ask')};
