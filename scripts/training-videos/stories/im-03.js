const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('karim','happy'),[['Karim’s at GATE 14','This is',92],['A box of dates',"He's got a box",96],['His mother isn’t well',"She isn't",80,Y]]),
h2:T.talk(C.deep,A('karim','happy',{arm:'phone'}),[['Karim','Thank you for telling me I could GO!','Thank you'],['Mia','…Go WHERE?','Go where']],{z:92}),
h3:T.steps(C.bad,'Karim’s case',[['It’s still OPEN','His case'],['If he flies, he could lose it','If he gets'],['90 minutes','And it leaves']]),
guess:T.guess('Who told him he could go?',[['who','His cousin','Was it his'],['law','A pretend lawyer','Was it a'],['q','Somebody in the OFFICE','Or was']]),
c1:T.talk(C.blue,A('amara','calm',{arm:'phone'}),[['Mia','40 cases! 4 minutes!','Mia answers'],['Ms. Amara','You’re very QUICK, Mia.',"You're very"],['','(It isn’t a prize.)',"It isn't"]],{z:92}),
c2:T.sheet(C.deep,'Karim’s file',['What','There?'],[['The form','YES'],['A decision','Not yet'],['The travel paper','NO']],{marks:[[0,1,"The form's",G],[2,1,'The travel paper',R]]}),
c3:T.talk(C.blue,M('worried',{arm:'phone'}),[['A caller','I’m his BROTHER!',"I'm his"],['Mia','I can’t tell you ANYTHING.',"I can't"],['Mia','Please ask him to CALL us.','But please']],{z:90}),
c4:T.who(C.deep,M('worried'),[['Who TOLD him?','Who told',104],['She scrolls up…','Mia scrolls',90],['…and stops.','And then she',104,Y]]),
c5:T.talk(C.blue,A('karim','worried',{arm:'phone'}),[['','(A man in SLIPPERS.)',"A man's"],['Karim','Can I go, or NOT?','Can I'],['Mia','Ms. Amara’s here. SHE’LL tell you.','Miss Amara']],{z:86}),
end:T.who(C.bad,A('karim','calm'),[['Now BOARDING',"They've started",110],['(Phone: OFF)','And his',110,Y]]),
turn:T.turn(5,'Find the five','Scroll <em>up</em>.','And then,')};
