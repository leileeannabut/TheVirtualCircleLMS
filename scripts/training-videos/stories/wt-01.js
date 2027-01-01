const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bram',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x}),V=(m,x={})=>({who:'sveta',mood:m,...x});
module.exports={
h1:T.cards(C.night,'Monday, 6:05 AM',[['clock','A quiet morning','Night Owl Bakery',"It's five"],['house','The website’s GONE','Just like that','And the website'],['mail','So’s the EMAIL','The same minute','And so does']]),
h2:T.steps(C.deep,'Here’s what we know',[['Nobody’s touched anything','Nobody'],['The hosting’s paid','The hosting'],['It’s the SAME minute',"And it's the same"]]),
h3:T.who(C.bad,B('worried',{arm:'phone'}),[['30 people have ordered','Thirty people',80],['The orders come by EMAIL','And the orders',76],['So what do they bake?','So what do they',84,Y]]),
guess:T.guess('What happened at 6:05?',[['who','Somebody hacked them','Did somebody'],['bolt','The computer broke','Did the computer'],['clock','Something ran out','Or did something']]),
c1:T.talk(C.blue,B('worried',{arm:'phone'}),[['Bram','It’s MY name! I bought it.',"It's my name"],['Mia','Who from?','Who from'],['Bram','The internet?','The internet']],{z:80}),
c2:T.cards(C.deep,'Two places',[['house','The website','It lives here','The website lives'],['mail','The mail','It lives over there','The mail lives'],['q','They’ve never MET','So how did both stop?',"They've never"]]),
c3:T.talk(C.blue,K('worried',{arm:'phone'}),[['Coco','My cousin says, DELETE it.','My cousin'],['Mia','Not yet.','Not yet'],['Mia','Let’s look first.',"Let's look"]],{z:80}),
c4:T.talk(C.deep,V('calm',{arm:'phone'}),[['Sveta','I once moved a law firm’s mail.','I once'],['Sveta','To a FISH MARKET.','It went'],['Sveta','For four days.','For four']],{z:80}),
c5:T.who(C.black,B('worried',{arm:'phone'}),[['“What’s the email?”',"What's the email",80],['He tries four','He tries',80],['“Try PETE’S.”','Try Pete',100,Y]]),
end:T.who(C.bad,M('worried'),[['Two things stopped','Two things',80],['They’ve never met',"And they've",80],['What do they BOTH need?','So what do they both',80,Y]]),
turn:T.turn(5,'Find the five','Who was <em>Pete?</em>','And then ask')};
