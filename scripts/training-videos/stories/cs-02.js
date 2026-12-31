const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'hank',mood:m,...x}),L=(m,x={})=>({who:'leona',mood:m,...x});
module.exports={
h1:T.who(C.blue,H('worried'),[['This is Hank','This is',100],['His camera’s broken',"His camera's",72],['For the THIRD time',"It's the third",84,Y,'pop']]),
h2:T.who(C.deep,H('worried'),[['He’s been robbed',"He's been",80],['He wants $389','He wants',88],['They give it to him','And they',72,Y]]),
h3:T.who(C.bad,H('worried'),[['He sends it BACK','And he sends',92,Y,'pop'],['“You people don’t READ.”','You people',68]]),
guess:T.guess('What does Hank want?',[['cash','More money','Does he want more'],['talk','Somebody to say sorry','Does he want somebody'],['pic','Something on the camera','Or is it']]),
c1:T.cards(C.blue,'Two Hanks',[['mail','6 messages','ALL CAPITALS',"One's written six"],['mail','1 message','Not opened',"And one's"]]),
c2:T.talk(C.deep,L('worried'),[['The note','See above.','See above'],['Mia','There’s nothing above.',"There's nothing"],['Leona','He’s told it THREE times.',"He's told"]],{z:80}),
c3:T.talk(C.blue,H('worried',{arm:'phone'}),[['Mia','That isn’t OK. I’m sorry.','Three broken'],['Hank','I don’t CARE about the television.',"I don't"]],{z:82}),
c4:T.talk(C.deep,L('calm'),[['Leona','Was he rude to you?','Was he'],['Mia','He was LOUD.','He was loud'],['Leona','If it’s the other kind, you call ME.',"If it's"]],{z:72}),
c5:T.talk(C.blue,H('worried',{arm:'phone'}),[['Hank','Can you get it back?','Can you'],['Mia','I don’t KNOW.',"I don't know"],['Mia','I’ll call by 5:00. Even if it’s bad.',"I'll call"]],{z:76}),
end:T.who(C.bad,M('worried'),[['It’s on a truck','The old',84],['12:00 noon: WIPED','At noon',92,Y,'pop']]),
turn:T.turn(5,'Find the five','What’s <em>on</em> that camera?','And then ask')};
