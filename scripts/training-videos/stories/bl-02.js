const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'hazel',mood:m,...x}),B=(m,x={})=>({who:'grubb',mood:m,...x}),D=(m,x={})=>({who:'duarte',mood:m,...x});
module.exports={
h1:T.who(C.blue,H('happy'),[['She builds TREEHOUSES','Hazel builds',88],['One for Mr. Grubb','And she built',76],['They won’t come DOWN','And his children',88,Y]]),
h2:T.big(C.deep,[['$18,400',"It's eighteen",230,Y,'pop'],['Not paid','And he',120,R]]),
h3:T.talk(C.bad,B('calm'),[['Hazel','I’ll take you to COURT!',"So I'll"],['His lawyer','You can’t.',"You can't"],['His lawyer','You’re FOREIGN.',"You're foreign"]],{z:66}),
guess:T.guess('Foreign from where?',[['who','He’s mixed her up','Has he mixed'],['warn','It’s wobbly','Is the treehouse'],['q','It’s somebody ELSE','Or is it']]),
c1:T.who(C.blue,H('happy',{arm:'phone'}),[['I’ve got the PAPER!',"I've got",92],['A gold SEAL',"It's got a gold",88,Y],['“State of FLORIDA”','It says, State',78]]),
c2:T.mail(C.deep,'Mr. Grubb’s lawyer','A foreign company',[['“[High Hopes Treehouses LLC] can’t bring a case here.”','It says, High',"Treehouses"],['So who’s High Hopes?',"So who's"]]),
c3:T.talk(C.blue,D('calm'),[['Mia','Her number’s FINE.','Her tax'],['Ms. Duarte','That one’s good in all FIFTY.',"That one's"],['Mia','So what ISN’T?','So what']],{z:66}),
c4:T.who(C.night,M('calm'),[['23 treehouses',"She's built",92],['23 PINS','Mia puts',112],['7 are over a LINE','Seven of them',84,Y]]),
c5:T.sheet(C.deep,'The calendar',['Company','Owes'],[['High Hopes Treehouses','1 line'],['The dentist','2 lines']],{marks:[[0,1,"Hazel's got",G],[1,1,"And the dentist's",Y]],end:['Why’s he got TWO?',"Why's he",80,Y]}),
end:T.who(C.bad,H('worried'),[['Born in JACKSONVILLE','She was born',78],['By the river','at the hospital',70],['On FRIDAY, he sells','And on Friday',80,Y]]),
turn:T.turn(5,'Find the five','Who’s the <em>foreigner?</em>','And then ask')};
