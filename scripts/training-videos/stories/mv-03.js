const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'marta',mood:m,...x}),D=(m,x={})=>({who:'drlin',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('calm'),[['One visit',"It's one visit",110],['One bill',"It's one bill",110],['Sent','Mia sends',92,Y]]),
h2:T.who(C.deep,M('worried'),[['REJECTED','Rejected.',120],['She checks. She sends.','She checks',68],['REJECTED','Rejected, again',120,Y,'pop']]),
h3:T.who(C.bad,M('worried'),[['Every number matches','It matches',72],['It’s PERFECT',"It's perfect",110],['Three times',"And it's come",92,Y]]),
guess:T.guess('What’s wrong with it?',[['warn','The plan’s difficult','Is the plan'],['form','It’s the wrong code','Is it the wrong'],['folder','The RECORD’S wrong','Or is']]),
c1:T.steps(C.blue,'The road',[['The visit','The visit'],['The claim','The claim'],['The plan','The plan'],['The bank','The bank']]),
c2:T.talk(C.deep,{who:'grace',mood:'happy',arm:'phone'},[['Grace','If you forget the STAMP, the letter comes home.','If you'],['Grace','It doesn’t mean that they HATED it.',"It doesn't"]],{z:80}),
c3:T.talk(C.blue,M('worried'),[['Grace','What are you checking it AGAINST?','What are'],['Mia','The record.','The record.'],['Grace','And who typed THAT?','And who']],{z:84}),
c4:T.who(C.deep,A('calm'),[['“My son opens the mail”','My son',68],['He’s TWELVE',"He's twelve",110,Y],['Copay: $30','So it',100]]),
c5:T.talk(C.blue,D('happy'),[['Mia’s note','4 visits. One’s new.','Four visits'],['Mia’s note','Blue form: not signed.',"She hasn't"],['Dr. Lin','How did I DO this before?','How did']],{z:80}),
end:T.who(C.bad,M('worried'),[['By AUGUST','If it',120],['Or Marta pays','Marta will',88,Y]]),
turn:T.turn(5,'Find the last','Where was that number <em>born</em>?','And then ask')};
