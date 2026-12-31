const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'dina',mood:m,...x}),W=(m,x={})=>({who:'whitlock',mood:m,...x});
module.exports={
h1:T.who(C.blue,W('happy'),[['This is Mrs. Whitlock','This is',76],['She’s 78',"She's seventy",100],['11 years a customer',"She's been",72,Y]]),
h2:T.who(C.deep,W('happy'),[['0 complaints',"She's never",110],['Not ONE','Not once',84],['The nicest emails','She writes',76,Y]]),
h3:T.who(C.bad,W('worried'),[['A letter','And today',100],['With a stamp',"It's got",72],['She’s LEAVING',"She's leaving",110,Y,'pop']]),
guess:T.guess('Why’s she leaving?',[['cash','It’s too expensive','Did it get'],['house','She doesn’t need them',"Doesn't she"],['talk','She DID complain','Or did']]),
c1:T.talk(C.blue,V('calm'),[['Mia','How do you know it’s urgent?','How do you'],['Dana','I just KNOW.','I just'],['Dana','“No problem at all” is a PROBLEM.','If they write']],{z:72}),
c2:T.talk(C.deep,M('happy'),[['The note','He’ll say that bedtime’s nine.',"He'll say"],['The note','It ISN’T.',"It isn't"]],{z:92}),
c3:T.talk(C.blue,M('calm'),[['Dana','Don’t you TRUST it?',"Don't you"],['Mia','If it hasn’t got a key, I don’t have to.','If it hasn']],{z:82}),
c4:T.who(C.deep,V('happy'),[['17 out of 20','Seventeen',110],['“That’s an A!”',"That's an",84],['Who’s in the other 3?',"Who's in",76,Y,'pop']]),
c5:T.talk(C.blue,V('happy'),[['Dana','THREE hours a day!','Three hours'],['Mia','An hour and three quarters.','An hour'],['Mia','You’ve got to count ME.',"You've got"]],{z:78}),
end:T.mail(C.bad,'Mrs. Whitlock','Thank you',[['[Lovely job, as always!]','Lovely job'],['…','And everybody']]),
turn:T.turn(5,'Find the five','What does the <em>second</em> line say?','And then ask')};
