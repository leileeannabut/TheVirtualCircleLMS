const {T,C,N,Y,P,G,R}=require('./kit.js');
module.exports={
h1:T.who(C.blue,{who:'mia',mood:'happy'},[['20 seconds','twenty',130,Y,'pop'],['The best letter she ever sent','It was the best',64]],{tag:'Manila · 11:30 PM'}),
h2:T.cards(C.bad,'The letter',[['ok','Clear','','Clear'],['ok','Polite','','Polite'],['ok','Strong','','Strong'],['q','One sentence…','never happened','And one']]),
h3:T.big(N,[['Nobody lied.','Nobody lied',100],['Nobody made a typing mistake.','Nobody made',90],['So where did it come from?','So where',120,Y,'pop']]),
ask:T.search(C.deep,'What Mia typed',[['Write a strong letter','Write a strong'],['to an insurance company.','strong letter.']],['One line','types one line']),
wow:T.talk(C.deep,{who:'dana',mood:'worried'},[['Dana','Wow. This is beautifully written.','Wow'],['Dana','Where did you find this court case?','Where did']],{tag:'Texas · 9:50 AM',z:58}),
guess:T.guess('What’s wrong with the letter?',[['star','It’s too good','Is it too good'],['warn','Something isn’t true','Is something'],['ai','Dana doesn’t like AI','Or does']]),
c1:T.big(C.deep,[['The office opens at…','When you ask',80],['eight','One word',120,Y,'pop'],['in the morning','Then another. Then',120,Y,'pop'],['It sounds right. It isn’t looking it up.',"But it isn't",70]]),
c2:T.cards(C.bad,'All of these can be made up',[['cal','A date','','A date'],['law','A rule','','A rule'],['phone','A phone number','','A phone'],['q','Perfect, and nobody’s','','They can']]),
c3:T.chat(C.deep,'',[['Dana','Did you use my client’s name?','Did you use'],['','No. I left it out.','No, says']],{z:62,end:['Names · Health · Money · Passwords: never','Names,',62,Y]}),
c4:T.steps(P,'Don’t leave gaps',[['Who it should be','So say who'],['What to write','What to write'],['The facts it needs','The facts'],['What to leave out','And what to']]),
c5:T.cards(P,'You check. At the source.',[['who','Every name','','You check'],['form','Every number','','Every number'],['link','Every link','','Every link'],['no','“Are you sure?”','isn’t checking','Not by']]),
reveal:T.big(C.black,[['A name. A year. A number.','It had a name',96],['It never happened.','And it had never',180,Y,'pop']]),
why:T.cards(C.deep,'Where it came from',[['ai','“Write a strong letter”','','Mia asked'],['law','Strong letters often mention a case','','Strong letters'],['q','So it wrote one that looked right','','So it wrote']]),
calm:T.talk(C.win,{who:'dana',mood:'happy'},[['','The case is out. I’ve checked every line.','Mia takes'],['Dana','Fast, and careful. That’s rare.','Fast,']],{z:60,tag:'Texas · 9:15 AM'}),
turn:T.turn(5,'Now it','What will <em>you</em> ask for?','What will')};
