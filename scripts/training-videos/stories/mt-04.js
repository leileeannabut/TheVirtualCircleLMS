const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'tom',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x});
module.exports={
h1:T.who(C.blue,A('worried'),[['Box four','Box four',80],['Something heavy…','Something',90],['A machine, in a beach towel',"It's a machine",84,Y,'pop']]),
h2:T.cards(C.deep,'Tom Baker',[['moon','Every night','','Every night'],['heart','It helped him breathe','','it helped'],['warn','Recalled','','recalled']]),
h3:T.split([C.night,'His reports',M('calm'),['SN …774','the number on his']],[C.bad,'The machine',A('worried'),['SN …209',"They aren't"],'Grace reads']),
guess:T.guess('Where’s the recalled machine?',[['type','Somebody copied it wrong','Did somebody'],['no','He threw it away','Did he'],['who','Somebody else has it','Or has']]),
c1:T.cards(P,'The recall',[['house','Foam inside','to make it quiet','There was foam'],['warn','It could break down','','And the foam'],['no','Into the air','','Into the']]),
c2:T.talk(C.bad,B('worried',{arm:'phone'}),[['Tom','Should he use it tonight?','Should he'],['','I can’t say yes, and I can’t say no.',"Don't say yes"],['','Please call the doctor TODAY.','Call the doctor']]),
c3:T.cards(P,'Turn it over',[['file','The model','thousands of machines','The model'],['key','The serial number','one machine','The serial']]),
two:T.big(C.black,[['2 numbers','Two numbers',130],['2 machines?','two machines',170,Y,'pop']]),
c4:T.cards(C.deep,'Two piles',[['cash','What he paid','','What he paid'],['heart','What hurt him','','And what'],['no','Don’t sign yet','the attorney reads it first','Sign nothing']]),
c5:T.steps(P,'Where’s Tom’s claim?',[['Sent','Sent'],['Received','Received'],['Missing a page','Missing'],['Fixed','Fixed'],['Paid','And at last']]),
reveal:T.talk(C.black,B('worried',{arm:'phone'}),[['Tom','Oh, THAT one.','Oh, that'],['Tom','I gave it to my brother.','I gave it'],['Tom','He’s used it every night since 2021.',"He's used"]]),
safe:T.big(C.win,[['Ray called his doctor','Ray called',100],['the same evening','that same',80],['He has a new machine','he had a',120,Y,'pop']]),
turn:T.turn(5,'Find the five','Do the numbers <em>match</em>?','And in your')};
