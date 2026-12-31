const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['Mia’s first week',"It's Mia's",84],['She books the dentist','So she books',74],['“She’s ALREADY booked”',"She's already",74,Y]]),
h2:T.steps(C.deep,'Already done',[['The flowers? They went this morning','They went'],['The coat? It’s GONE',"It's gone"]]),
h3:T.who(C.bad,A('mchen','happy',{arm:'phone'}),[['“You’re WONDERFUL!”',"You're wonderful",84],['She hasn’t done a THING','And Mia',72,Y]]),
guess:T.guess('Who’s doing Mia’s job?',[['moon','Maria, at night','Does Maria'],['warn','A thief','Is it a thief'],['who','Somebody who’s ALWAYS done it','Or is it']]),
c1:T.talk(C.blue,A('mchen','happy',{arm:'phone'}),[['Maria','A board report. And a CAKE.',"There's a cake"],['Mia','That’s TWO jobs.',"That's two"],['Maria','It all just gets DONE.','It all']],{z:92}),
c2:T.talk(C.deep,M('worried'),[['The dentist','The gentleman called on Friday.','The gentleman'],['Mia','WHICH gentleman?','Which'],['The dentist','Well… the NICE one.','Well, the']],{z:92}),
c3:T.who(C.blue,M('worried'),[['2 dinosaur cakes','There are two',90],['Both PAID for',"They're both",90],['One’s on the COMPANY card',"And one's",64,Y]]),
c4:T.steps(C.deep,'All at once',[['STOP','So she stops'],['What’s URGENT?',"What's urgent"],['What MATTERS?','What matters'],['The man in the lobby? “Bernard did it”','And the man']]),
c5:T.who(C.blue,M('worried'),[['200 boxes','There are two hundred',120],['No BERNARD',"There isn't",110],['Only a GAP',"There's only",100,Y]]),
end:T.who(C.bad,A('bernard','worried'),[['Earlier, and EARLIER',"He's getting",84],['Why?','Somebody should',130,Y]]),
turn:T.turn(5,'Find the five','Find <em>Bernard</em>.','And then,')};
