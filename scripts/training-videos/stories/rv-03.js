const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),Q=(m,x={})=>({who:'marisaq',mood:m,...x}),A=(m,x={})=>({who:'nasser',mood:m,...x});
module.exports={
h1:T.who(C.blue,A('happy'),[['Her FIRST house',"Ms. Nasser's",92],['It’s all SIGNED','The papers',88],['She’s got the KEY',"And she's got",88,Y,'pop']]),
h2:T.who(C.deep,A('calm'),[['She’s got a plant',"She's got a plant",80],['Her OWN front door','She opens',76],['And there’s WATER running','And upstairs',66,Y]]),
h3:T.who(C.bad,A('worried',{arm:'phone'}),[['A MAN in the bath',"There's a man",80],['He’s SINGING',"And he's singing",92],['So WHO is he?','So who',88,Y]]),
guess:T.guess('Who’s the man in the bath?',[['lock','Somebody broke in','Did somebody'],['house','It’s the wrong house','Is it the'],['talk','Someone said that he could','Or did']]),
c1:T.talk(C.blue,Q('happy'),[['Mia','Where’s the FILE?',"Where's the file"],['Marisa','It’s all in my EMAIL.',"It's all in"],['Inbox','11,406',"She's got eleven"]],{z:76}),
c2:T.who(C.deep,Q('worried',{arm:'phone'}),[['A RACCOON',"There's a raccoon",110],['He’s got a CHAIR',"He's got a chair",88],['And TWO days left','And there are two',82,Y]]),
c3:T.steps(C.blue,'Who’s waiting?',[['Lender: waiting for the appraiser',"The lender's"],['Appraiser: waiting for a key',"The appraiser's"],['Seller’s agent: nobody asked',"And nobody's"]]),
c4:T.inbox(C.night,'11:50 PM',[['Seller’s agent','One small thing','One small'],['scan_0047.pdf','Signed by everybody',"It's signed by"],['Mia','Saved. Good night!','So Mia saves']]),
c5:T.who(C.deep,Q('happy'),[['The taps WORK','The taps',88],['The attic’s EMPTY',"the attic's",82],['A toothbrush?',"And there's a toothbrush",92,Y]]),
end:T.who(C.bad,A('worried'),[['Everything was on TIME','Everything was on',70],['Everything was SIGNED','Everything was signed',70],['And there’s a man in her BATH',"And there's a man",62,Y]]),
turn:T.turn(5,'Find the five','Who <em>knew?</em>','And then ask')};
