const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bram',mood:m,...x}),V=(m,x={})=>({who:'sveta',mood:m,...x});
module.exports={
h1:T.who(C.blue,B('happy'),[['A little program',"Bram's got",84],['It adds up my WEEK','It adds',78],['No errors!',"There aren't",92,G,'pop']]),
h2:T.big(C.black,[['$215','And it says',240,Y],['For a WEEK','For a week',110],['No oven','And Bram',110,R]]),
h3:T.who(C.bad,M('worried'),[['A wedding on TUESDAY','But there was',74],['A very big cake','There was a very',78],['So WHERE did it go?','So where',82,Y]]),
guess:T.guess('Where did Tuesday go?',[['file','Nobody wrote it down','Did nobody'],['table','The program can’t add',"Can't the"],['ai','It left it out','Or did']]),
c1:T.talk(C.blue,B('worried'),[['Mia','How much was the wedding CAKE?','How much'],['Bram','A thousand. A bit more.','A thousand'],['Bram','But it’s a COMPUTER.',"But it's"]],{z:72}),
c2:T.sheet(C.deep,'What goes in',['Day','Item','Total'],[['Mon','Rye bread','24'],['Mon','Cinnamon buns','60'],['Tue','Wedding cake','$1,240']],{marks:[[2,0,'And the wedding',Y],[2,1,'And the wedding',Y],[2,2,'And the wedding',Y]]}),
c3:T.talk(C.blue,V('happy',{arm:'phone'}),[['Mia','I can’t READ Python.',"I can't"],['Sveta','Yes, you CAN.','Yes, you'],['Sveta','Just say what it says.','Just say']],{z:76}),
c4:T.talk(C.deep,B('happy'),[['Bram','An AI wrote it. Very POLITE.','An A I'],['Mia','What did you ask it for?','And what'],['Bram','NO MORE ERRORS.','No more']],{z:76}),
c5:T.who(C.blue,M('worried'),[['5 went in','Five went',120],['4 came OUT','Four came',120,Y,'pop']]),
end:T.who(C.bad,B('worried'),[['It can add','It can add',84],['It didn’t crash',"It didn't",84],['And Tuesday’s GONE','And the biggest',80,Y]]),
turn:T.turn(5,'Find the five','What was different about that <em>cake?</em>','And then ask')};
