const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),W=(m,x={})=>({who:'gwen',mood:m,...x}),B=(m,x={})=>({who:'barnaby',mood:m,...x}),D=(m,x={})=>({who:'dolores',mood:m,...x}),R1=(m,x={})=>({who:'perry',mood:m,...x});
module.exports={
h1:T.who(C.blue,W('worried',{arm:'phone'}),[['Monday. Rain.',"It's a Monday",92],['60 people outside','And there are sixty',86],['“We’re CLOSED on Mondays”',"And Wormhole's closed",72,Y]]),
h2:T.cards(C.deep,'On every phone',[['phone','It’s the right color','',"It's the right color"],['heart','It’s the right worm','',"it's the right worm"],['star','“OPEN MONDAYS”','','And it says']]),
h3:T.who(C.bad,W('worried'),[['Gwen didn’t write it',"Gwen didn't",80],['Barnaby didn’t write it',"Barnaby didn't",76],['It’s on their OWN page',"And it's on",78,Y]]),
guess:T.guess('Who wrote “Open Mondays”?',[['talk','It’s somebody’s joke',"Is it somebody"],['who','Barnaby made a mistake','Did Barnaby'],['q','It said something ELSE','Or did it say']]),
c1:T.talk(C.blue,W('worried',{arm:'phone'}),[['Gwen','That’s our FONT. That’s our WORM.',"That's our font"],['Gwen','And it’s a square.',"And it's a square"],['Mia','What shape’s YOURS?',"What shape's"]],{z:76}),
c2:T.who(C.win,B('happy'),[['Last week: 212 words',"Last week's",78],['This one: THREE','This one had',88],['“I thought you’d be proud”','I thought',74,Y]]),
c3:T.who(C.deep,D('calm'),[['As big as a stamp',"The code's",84],['And 7 feet up',"And it's seven",88],['“He stood on his FRIEND”','A boy stood',74,Y]]),
c4:T.talk(C.night,R1('calm',{arm:'phone'}),[['Perry','I’m at the back.',"Perry's in"],['Mia','What does it SAY?','What does it say'],['Perry','I can read the word GOLF.','I can read']],{z:78}),
c5:T.who(C.blue,B('worried'),[['He opens his file','Barnaby opens',84],['3 words. One’s in a circle',"It's three words",72],['“So nobody could MISS it”','So nobody',74,Y]]),
end:T.who(C.bad,M('worried'),[['They all read it','They all read it.',84],['They read it CORRECTLY','They all read it correctly',76],['It isn’t what he WROTE',"And it isn't what",76,Y]]),
turn:T.turn(5,'Find the five','What shape was it when it <em>left?</em>','And then ask')};
