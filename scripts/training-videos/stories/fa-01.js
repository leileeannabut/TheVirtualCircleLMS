const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.talk(C.blue,A('claire','calm',{arm:'phone'}),[['A woman','Hello! It’s about my DENTIST appointment.','Hello!'],['Mia','I think you’ve got the wrong NUMBER.','I think']],{z:86}),
h2:T.steps(C.deep,'She keeps calling',[['Tuesday: the dentist',"It's about the dentist."],['Wednesday: the dentist',"On Wednesday"]]),
h3:T.who(C.bad,M('worried',{arm:'phone'}),[['Every time…','And every',100],['“Ferrer Family Law.”','she says the name',72],['She KNOWS','So she',120,Y]]),
guess:T.guess('Why does she keep calling?',[['phone','A wrong number','Is it a wrong'],['talk','A joke','Is it a joke'],['q','She can’t SAY it','Or is']]),
c1:T.talk(C.blue,A('ferrer','calm',{arm:'phone'}),[['Ms. Ferrer','Other lawyers get the worst day at WORK.','Other'],['Ms. Ferrer','We get the worst day at the KITCHEN TABLE.','We get']],{z:80}),
c2:T.talk(C.deep,A('claire','calm',{arm:'phone'}),[['Mia','I’m so sorry, it’s still a LAW FIRM!',"I'm so"],['A woman','Yes.','Yes, she'],['A woman','…I KNOW.','I know']],{z:86}),
c3:T.who(C.blue,M('worried'),[['A letter',"Mia's mailing",110],['A stamp',"She's got",110],['Who OPENS the mail?','Who opens',76,Y]]),
c4:T.talk(C.deep,A('claire','worried',{arm:'phone'}),[['A man','Who’s THAT?',"Who's that"],['A woman','It’s only the DENTIST.',"It's only"],['Mia','You can just say YES or NO.','You can']],{z:90}),
c5:T.cards(C.blue,'In the mail',[['cash','$200',"In tens and fives","There's two"],['heart','From her sister','A money order',"It's all"],['form','“Dentist”','In the corner','In the corner']]),
end:T.who(C.bad,A('claire','worried',{arm:'phone'}),[['Always 6:10','She always',110],['Always a TV',"There's always",110,Y]]),
turn:T.turn(5,'Find the five','Ask her <em>one</em> question.','And then ask')};
