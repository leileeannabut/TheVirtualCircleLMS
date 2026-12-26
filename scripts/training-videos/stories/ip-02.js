const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('wes','happy'),[['Coffee, outside a hospital','Wes sells',64],['3:00 AM','At three',120],['The BEST name',"And he's",90,Y,'pop']]),
h2:T.big(C.deep,[['KNIGHT OWL','Knight Owl',150,Y,'pop'],['With a K!','With a K',90],['0 results','Zero',120],['Nobody’s got it!',"Nobody's",90]]),
h3:T.who(C.bad,A('wes','worried',{arm:'phone'}),[['The cart’s painted','So he paints',72],['4,000 cups','He buys',96],['REFUSED','Refused',120,Y]]),
guess:T.guess('What did Mia miss?',[['cal','It’s too ordinary','Is the name'],['ai','She spelled it wrong','Did she spell'],['phone','She didn’t LISTEN','Or did']]),
c1:T.talk(C.blue,A('wes','happy',{arm:'phone'}),[['Wes','They don’t know my NAME.',"They don't"],['Wes','They say, “Meet you at the OWL.”','They say'],['Mia','So you can’t have TWO owls.',"So you can't"]],{z:88}),
c2:T.cards(C.deep,'Is it strong?',[['no','“Coffee”','It’s everybody’s','Coffee?'],['warn','“Hot Fresh Coffee”','Weak','Hot Fresh'],['star','“Knight Owl”','Oh, that’s LOVELY','Knight Owl']]),
c3:T.who(C.blue,M('happy'),[['The spelling: check','She checks the',72],['Check it TWICE','She checks it twice',84],['And she tells WES…','And she tells',76,Y]]),
c4:T.steps(C.deep,'A letter',[['REFUSED','It says'],['Find the DATE first','So find'],['3 months',"You've got"],['Somebody’s got it. It’s a TEA',"Somebody's"]]),
c5:T.talk(C.blue,A('grace','happy',{arm:'phone'}),[['Grace','I’m DRINKING it!',"I've got"],['Mia','You can’t be. I LOOKED!',"You can't"],['Mia','Grace. Can you SPELL it?','Grace. Can']],{z:86}),
end:T.who(C.bad,A('wes','worried'),[['4,000 cups','There are',110],['And an OWL on every one',"They've all",72,Y]]),
turn:T.turn(5,'Find the five','Say it <em>out loud</em>.','And then,')};
