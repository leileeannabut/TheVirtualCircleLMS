const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'marnie',mood:m,...x}),H=(m,x={})=>({who:'hollis',mood:m,...x}),B=(m,x={})=>({who:'birdie',mood:m,...x}),D=(m,x={})=>({who:'gideon',mood:m,...x});
module.exports={
h1:T.who(C.win,D('happy',{arm:'phone'}),[['“We’ve made a VIDEO”',"We've made",80],['It’s 10 seconds long',"It's ten",82],['“They’re watching 14!”',"And they're watching",80,Y]]),
h2:T.sheet(C.deep,'The numbers',['The short video','This week'],[['People who saw it','31,000'],['How much they watched','140%'],['More than ALL of it?','?']],{marks:[[0,1,'Thirty-one',Y],[1,1,"They're watching",Y],[2,1,'How can you',Y]]}),
h3:T.who(C.bad,M('worried'),[['A free class, on Saturday',"It's for a free",70],['And how many came?','And how many',82],['FOUR','Four.',130,Y]]),
guess:T.guess('Why do they watch it again?',[['heart','They love it','Do they love'],['no','The number’s wrong','Is the number'],['lens','They’re LOOKING for something','Or are they']]),
c1:T.who(C.blue,D('calm'),[['“It was very professional”','My first one',70],['“I said hello. And my name.”','I said hello',66],['“And there was only my AUNT”','And then there',68,Y]]),
c2:T.who(C.deep,H('worried'),[['“I had the whole shop in it”','I had the whole',68],['“It was like a PAINTING”','It was like',74],['A wall. And an ELBOW.',"And now there's",84,Y]]),
c3:T.talk(C.win,A('calm',{arm:'phone'}),[['Marnie','On the computer: 10 AM.','On the computer'],['Marnie','On the phone: there’s a HEART on it.','On the phone'],['Marnie','Is it at ten in the EVENING?','Is it at ten']],{z:72}),
c4:T.who(C.night,M('calm'),[['Nearly everybody stays','Nearly everybody',76],['And then the line goes UP','And right at',74],['How can it go UP?','How can it',90,Y]]),
c5:T.who(C.blue,B('calm',{arm:'phone'}),[['She’s watched it 11 times',"Birdie's watched",72],['She had a pencil','She had',86],['“SATUR”',"And she's written",120,Y]]),
end:T.who(C.bad,D('worried'),[['The BEST one they’ve made',"It's the best",72],['The numbers say so','The numbers',80],['And nobody’s COMING','And nobody',80,Y]]),
turn:T.turn(5,'Find the five','What were they going <em>back for?</em>','And then ask')};
