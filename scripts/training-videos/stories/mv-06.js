const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'pam',mood:m,...x}),S=(m,x={})=>({who:'drsosa',mood:m,...x});
module.exports={
h1:T.who(C.blue,S('worried'),[['Tuesday, 2:00',"It's Tuesday",92],['The chair’s empty',"The chair's",78],['AGAIN','Again',110,Y]]),
h2:T.sheet(C.deep,'Every Tuesday at two',['Week','Who','Said','Came'],[['Before that','Greg','Yes','No'],['Last week','Ines','Yes','No'],['Today','Dev','Yes','No']],{marks:[[1,1,'it was Ines',Y],[0,1,'it was Greg',Y],[2,1,"it's Dev",Y]]}),
h3:T.who(C.bad,M('worried'),[['They all got a reminder','They all got',74],['They all said YES','They all said',84],['So where ARE they?','So where',84,Y]]),
guess:T.guess('What’s wrong with Tuesdays?',[['q','They all forgot','Did they all'],['who','They came','Did they come'],['heart','They got nervous','Or did they']]),
c1:T.phone(C.blue,'Cedar Street',[['We can’t wait to see you! ☀️ Tuesday, 2:00 PM. 12 Cedar Street. Reply 1 for yes.',.03]],[['The day, the time, the place',"It's got the day"],['A little sun',"It's got a little"],['Read it AGAIN','Mia should']]),
c2:T.talk(C.deep,M('calm',{arm:'phone'}),[['Mia','Is everything OK?','Is everything'],['Dev','I don’t think you’re OPEN.','I don'],['Mia','But we ARE open!','But we']],{z:84}),
c3:T.cards(C.black,'A 45-minute slot, in 50 minutes',[['phone','Mrs. Bell','Calls every day. Needs 15','Mrs. Bell'],['clock','Mr. Ito','Never called. Needs 45','Mr. Ito'],['star','It fits him','And he’s ten minutes away','But it fits']]),
c4:T.who(C.blue,S('worried',{arm:'phone'}),[['She’s got the FLU',"The doctor's got",80],['14 people have to move','Fourteen',70],['The NURSE says who can’t wait','The nurse',66,Y]]),
c5:T.talk(C.deep,M('worried',{arm:'phone'}),[['The office','See you in six months!','See you'],['','That was TWO YEARS ago.','That was'],['A patient','Nobody CALLED me.','Nobody called']],{z:76}),
end:T.who(C.bad,S('worried'),[['Four people','Four people',92],['Four yeses','Four yeses',92],['Nobody in the chair','And there',76,Y]]),
turn:T.turn(5,'Find the five','What have they all got <em>in common?</em>','And then ask')};
