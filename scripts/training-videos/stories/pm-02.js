const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),F=(m,x={})=>({who:'mrfitch',mood:m,...x}),K=(m,x={})=>({who:'mack',mood:m,...x}),O=(m,x={})=>({who:'opal',mood:m,...x}),V=(m,x={})=>({who:'vonda',mood:m,...x});
module.exports={
h1:T.who(C.blue,F('happy'),[['The Fourth of JULY',"It's nearly",80],['Owl Cottage: FULL','And Owl Cottage',80,Y,'pop'],['A new grill','Mr. Fitch has',84]]),
h2:T.sheet(C.deep,'July 2 to 5',['Status','Name','Phone'],[['FULL','(nobody)','(nothing)']],{marks:[[0,1,"And there isn't a name",Y],[0,2,"And there isn't a phone",Y]]}),
h3:T.big(C.bad,[['OPEN','So they open',170,G],['10 minutes…','And ten minutes',100],['FULL',"it's full",190,R,'pop']]),
guess:T.guess('Who’s in Owl Cottage?',[['cash','Someone who forgot to pay','Is it someone who forgot'],['who','Someone who’s hiding',"Is it someone who's"],['cal','Nobody booked it','Or is it']]),
c1:T.talk(C.blue,O('happy'),[['Opal','If there’s a guest, there’s a LINE.',"If there's a guest"],['Mia','11 cabins…','There are eleven'],['Mia','…and 10 lines.','And there are ten']],{z:72}),
c2:T.talk(C.deep,K('happy',{arm:'phone'}),[['Mack','That deck’s all DONE!',"That deck's"],['Vonda','Did you open the DATES?','Did you open'],['Mack','I’m not DAFT.','Course I did']],{z:74}),
c3:T.who(C.night,M('worried'),[['She opens the dates','Mia opens',76],['She WATCHES',"She doesn't",92],['And it goes RED','And it goes red',84,Y]]),
c4:T.talk(C.blue,F('happy'),[['Mr. Fitch','Make it $500!','Make it five'],['Vonda','Done.','So Vonda'],['(nothing)','…','And nothing']],{z:80}),
c5:T.sheet(C.deep,'Site 2',['Dates','Status','Note'],[['July 2 to 5','Closed','Imported']],{marks:[[0,2,'It says, imported',Y]]}),
end:T.who(C.bad,V('worried'),[['The best weekend of the YEAR',"It's the best",56],['A grill. An OWL.',"There's a grill",84],['And NOBODY there',"And there's nobody",80,Y]]),
turn:T.turn(5,'Find the five','Who’s still saying <em>no?</em>','And then ask')};
