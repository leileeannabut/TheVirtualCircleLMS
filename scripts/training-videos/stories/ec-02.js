const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),O=(m,x={})=>({who:'milo',mood:m,...x});
module.exports={
h1:T.big(C.blue,[['The computer says','And the computer',84],['4','four candles',300,Y,'pop'],['candles','candles left',84]]),
h2:T.who(C.deep,O('worried'),[['Milo’s at the shelf',"Milo's in",76],['He’s counted 3 times',"He's counted",76,Y]]),
h3:T.who(C.bad,O('worried'),[['24','There are',190,Y,'pop'],['Nobody delivered any',"Nobody's delivered",68],['Nobody made any',"Nobody's made",68]]),
guess:T.guess('Where did they come from?',[['who','Milo’s counted wrong','Has Milo'],['table','It sold some twice','Did the computer'],['house','They came BACK','Or did']]),
c1:T.mail(C.blue,'Aiko','Sending them back',[['They’re lovely.',"They're lovely"],['But they smell [exactly like my aunt.]','But they'],['Is that a reason?','Is that']]),
c2:T.talk(C.deep,M('worried'),[['Mia','Unfortunately, per our policy…','Unfortunately'],['Mia','I sound like a PARKING TICKET.','I sound']],{z:84}),
c3:T.sheet(C.blue,'One pretend basket',['Candle','Code','You pay'],[['$25','20 off','$5']],{marks:[[0,0,"It's twenty-five",G],[0,2,'It says',R]]}),
c4:T.who(C.deep,M('calm'),[['20 on the shelf',"You don't",76],['− 4. So, 16.','So Mia',100],['Her finger’s on the button',"Her finger's",64,Y]]),
c5:T.talk(C.blue,O('happy'),[['Mia','What’s in “LATER”?',"What's in later"],['Milo','Things that aren’t on FIRE.','Things that']],{z:88}),
end:T.who(C.bad,M('worried'),[['+16?',"Somebody's",170],['The shelf’s FULL','And the shelf',92,Y,'pop']]),
turn:T.turn(5,'Find the five','What’s in Milo’s <em>box</em>?','And then ask')};
