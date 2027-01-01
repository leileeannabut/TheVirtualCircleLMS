const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'pettigrew',mood:m,...x}),A=(m,x={})=>({who:'augie',mood:m,...x}),F=(m,x={})=>({who:'ferris',mood:m,...x}),D=(m,x={})=>({who:'delphine',mood:m,...x});
module.exports={
h1:T.who(C.win,K('happy'),[['She’s 81','eighty-one',100],['4 foot 10',"She's four",92],['She drives like a QUEEN','And she drives',76,Y]]),
h2:T.cards(C.blue,'Every Sunday',[['house','Church','That’s all','She only'],['phone','Two miles','There',"It's two miles"],['heart','Two miles','And home again','And two miles']]),
h3:T.cards(C.bad,'From the garage',[['form','The bill','She sent it to help','And then'],['warn','19,000 MILES','It’s no mistake','Nineteen'],['clock','In ONE year','January to January','In one year']]),
guess:T.guess('Who’s driving it?',[['form','The garage wrote it wrong','Did the garage'],['star','She goes a lot further','Does she go'],['who','Somebody BORROWS it','Or does']]),
c1:T.talk(C.deep,D('happy',{arm:'phone'}),[['Delphine','We don’t sell paper.',"We don't"],['Delphine','We sell a PROMISE.','We sell a promise'],['Delphine','So where does it STOP?','So you have']],{z:80}),
c2:T.talk(C.blue,F('happy',{arm:'phone'}),[['A man','Am I covered for goats?','am I'],['Ferris','PROBABLY!','Probably'],['Delphine','…','And Delphine']],{z:84}),
c3:T.talk(C.deep,K('happy',{arm:'phone'}),[['Mia','Are you the only driver?','Are you'],['Mrs. Pettigrew','Oh yes, dear.','Oh yes'],['Mrs. Pettigrew','I only go to CHURCH.','I only']],{z:78}),
c4:T.talk(C.black,F('happy'),[['Ferris','It’s $480 cheaper!',"This one's"],['Delphine','Read me the third line.','Read me'],['Ferris','5 percent of WHAT?','Five percent']],{z:80}),
c5:T.cards(C.night,'A photo of the car',[['pic','She’s washed it','She’s very proud','She sends'],['warn','The seat’s right BACK','And she’s 4 foot 10',"The seat's"],['q','It smells of CHEESE','Always, dear','And it always']]),
end:T.cards(C.bad,'So who was it?',[['form','The garage is right','19,000 miles','The garage'],['heart','She isn’t lying','Two miles, dear',"And she isn't"],['who','Somebody’s TALL','Very tall','But somebody']]),
turn:T.turn(5,'Find the five','Who else has <em>a key?</em>','And then ask')};
