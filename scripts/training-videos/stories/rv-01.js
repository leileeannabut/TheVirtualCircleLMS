const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),D=(m,x={})=>({who:'devan',mood:m,...x}),K=(m,x={})=>({who:'colette',mood:m,...x});
module.exports={
h1:T.who(C.blue,D('happy'),[['91 Foundry Street',"This is",84],['A BLUE door',"It's got a blue",96,Y,'pop'],['The price is right','And the price',78]]),
h2:T.sheet(C.deep,'Foundry Street',['House','Days','Calls'],[['Next door','3','SOLD'],['Number 91','11','0']],{marks:[[0,2,'sold in three',G],[1,1,"This one's had",Y],[1,2,'And not one',Y]]}),
h3:T.who(C.bad,D('worried',{arm:'phone'}),[['Everybody LOVES it','Everybody who',82],['Dev’s MOTHER loves it',"Dev's mother",74],['So why no CALLS?','So why',82,Y]]),
guess:T.guess('Why hasn’t anybody called?',[['cash','It costs too much','Does it cost'],['pic','The photos are bad','Are the photos'],['lens','Buyers can’t find it',"Or can't"]]),
c1:T.talk(C.blue,D('happy'),[['Mia','How BIG is it?','How big'],['Dev','COZY.','Cozy'],['The napkin','(jam)',"And there's jam"]],{z:76}),
c2:T.talk(C.deep,K('calm'),[['Dev','Perfect for a young FAMILY!','Perfect for'],['Colette','Describe the HOUSE.','Describe the house'],['Colette','Not the PEOPLE.','Not the people']],{z:74}),
c3:T.big(C.night,[['94 boxes','There are ninety',150],['11:40 PM',"It's nearly",120],['SAVED','She presses',180,G,'pop']]),
c4:T.search(C.blue,'What Beatrix wants',[['2 bedrooms','Beatrix wants'],['garage','She wants a']],['6 houses. Not ours.','And the system']),
c5:T.talk(C.deep,D('happy',{arm:'phone'}),[['Dev','My MOTHER found it!','My mother'],['Mia','HOW did she find it?','How did she'],['Dev','I sent her the LINK.','I sent her']],{z:74}),
end:T.who(C.bad,M('worried'),[['It’s for SALE',"It's for sale",84],['It’s on every website',"It's on every",70],['And nobody’s SEEN it',"And nobody's ever",76,Y]]),
turn:T.turn(5,'Find the five','What does a buyer <em>type?</em>','And then ask')};
