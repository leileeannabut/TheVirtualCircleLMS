const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'greta',mood:m,...x}),U=(m,x={})=>({who:'curtis',mood:m,...x}),L=(m,x={})=>({who:'pilarg',mood:m,...x});
module.exports={
h1:T.who(C.blue,L('happy'),[['OTTO’S mini golf','Otto had',100],['One WINDMILL','And it had',88,Y,'pop'],['In December, he died','And in December',76,R]]),
h2:T.who(C.blue,U('calm'),[['He left a WILL','He left',104],['5 pages',"It's five",96,Y],['His NEPHEW went to look','And his nephew',74]]),
h3:T.big(C.bad,[['1 staple',"There's one",150],['makes 2 holes','A staple makes',110],['There are 4','And there are four',210,Y,'pop']]),
guess:T.guess('Why four holes?',[['file','Pilar swapped page three','Did Pilar'],['q','Otto changed his mind','Did Otto'],['law','The court did it','Or did the court']]),
c1:T.files(C.deep,'October 3, 2019',[['Signed at 10:15',"There's a note"],['5 pages','It says, five pages'],['1 staple','And it says, one staple']]),
c2:T.who(C.blue,A('happy'),[['GRETA, his sister',"It's his sister",84],['She’s got a FOLDER',"She's got",84],['The tabs have got TABS','And the tabs',76,Y]]),
c3:T.who(C.blue,L('calm'),[['412 golf balls','Four hundred',100],['1 windmill. Squeaks.','One windmill',82],['NO stapler','And there isn',104,Y]]),
c4:T.files(C.deep,'Greta’s receipts',[['Funeral home','The funeral'],['Stamps, with birds','The stamps'],['$3.00',"And there's one for"]]),
c5:T.talk(C.blue,U('worried',{arm:'phone'}),[['Curtis','I’m not after the MONEY.',"I'm not after"],['Curtis','I just want it to be what he WANTED.','I just want']],{z:70}),
end:T.who(C.bad,M('worried'),[['Page 3: the WINDMILL','Page three gives',80],['Was it ALWAYS there?','And nobody',80],['Nobody knows. YET.','Not yet',84,Y]]),
turn:T.turn(5,'Find the five','Count the <em>holes</em> again','And then count')};
