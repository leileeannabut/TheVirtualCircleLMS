const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('samk','calm'),[['9 years ago: a storm','Nine years',76],['A new roof','Sam got',100],['PAID. Every penny','He paid',84,Y]]),
h2:T.big(C.deep,[['A man called Dale','There was a man',110],['A ladder','He had a ladder',90],['A very small dog','a very small',110,Y,'pop']]),
h3:T.who(C.bad,A('hankt','worried',{arm:'phone'}),[['The roof’s still OWED',"The roof's still",76],['Not by Sam',"And it isn't",92],['By the HOUSE',"It's the house",96,Y]]),
guess:T.guess('Why does the house owe it?',[['cash','He never paid','Did Sam'],['warn','The roofers are cheating','Are the'],['heart','Everybody’s telling the truth','Or is']]),
c1:T.talk(C.blue,A('hankt','happy',{arm:'phone'}),[['Hank','It’s like GUM on a shoe.',"It's like"],['Hank','You sell the shoe.','You sell'],['Hank','And the gum goes TOO.','And the gum']],{z:84}),
c2:T.talk(C.deep,A('mswebb','worried',{arm:'phone'}),[['Mia','It says LINA!','It says'],['Mia','It’s only one letter!',"It's only"],['Ms. Webb','Then LINA owns the house.','Then Lina']],{z:92}),
c3:T.talk(C.blue,A('lenao','happy',{arm:'phone'}),[['Lena','I’m going to put a POOL there!',"I'm going"],['Mia','…There’s a PIPE under the lemon tree.',"There's a pipe"]],{z:84}),
c4:T.steps(C.deep,'Who’s GOT it?',[['The bank','The bank'],['Hank','Hank.'],['Nobody. So it’s ME','Nobody']]),
c5:T.talk(C.blue,A('lenao','happy',{arm:'phone'}),[['Lena','I’ve bought a TRUCK! I sign at noon!',"I've bought"],['Mia','(It’s 11:40.)',"It's eleven"],['Lena','But it’s got HEATED SEATS.',"But it's"]],{z:80}),
end:T.who(C.bad,A('lenao','worried'),[['3 weeks to go','It closes',100],['No apartment',"Lena's given",92,Y]]),
turn:T.turn(5,'Find the five','Under the <em>pizza menus</em>.','And then,')};
