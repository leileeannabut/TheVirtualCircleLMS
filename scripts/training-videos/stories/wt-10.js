const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Night Owl Bakery',[['clock','Friday','4:45 PM',"It's Friday"],['house','The window','5 cakes','There are five'],['heart','One cake','“Happy birthday, Nana”','And one of them']]),
h2:T.inbox(C.deep,'Drivers',[['Cake 1','A driver, please','So Mia'],['Cake 2','A driver, please','So Mia'],['Cake 3','A driver, please','So Mia'],['Cake 4','A driver, please','So Mia'],['Nana','A driver, please','So Mia']],{stamp:{0:['200 OK',G,'And it says OK'],1:['200 OK',G,'says OK'],2:['200 OK',G,'It says it'],3:['200 OK',G,'says it'],4:['200 OK',G,'five times']}}),
h3:T.who(C.bad,K('worried'),[['The website asked','The website',84],['Somebody answered','Somebody',84],['And NOBODY’S come',"And nobody's",90,Y]]),
guess:T.guess('Where’s the driver?',[['clock','They’re all late','Are they all'],['form','The website never asked','Did the website'],['mail','Nobody read the answer','Or did they']]),
c1:T.talk(C.blue,K('worried',{arm:'phone'}),[['Coco','It’s all BRACKETS.',"It's all"],['Coco','Somebody SAT on the keyboard.','It looks'],['Mia','It’s only a form.',"It's only"]],{z:74}),
c2:T.talk(C.deep,M('calm'),[['Coco','Shall I call them, and SHOUT?','Shall I'],['','Not yet.','Not yet'],['','Let’s see what WE said.',"Let's see"]],{z:74}),
c3:T.talk(C.blue,K('worried',{arm:'phone'}),[['Coco','It says 200.','It says'],['Coco','200 WHAT?','Two hundred what'],['Coco','Dollars?','Dollars']],{z:90}),
c4:T.cards(C.black,'',[['ok','A green light','200 OK',"There's a green"],['who','Everybody','Looked at that',"Everybody's"],['q','Underneath','Nobody’s scrolled down',"And nobody's"]]),
c5:T.cards(C.deep,'What changed?',[['cal','Two weeks','It worked',"It's worked"],['form','Yesterday','A friendlier form','And then']]),
end:T.cards(C.bad,'',[['clock','The party','At 6',"The party's"],['heart','The cakes','Ready','The cakes'],['ok','The computer','“OK!”','And the computer']]),
turn:T.turn(5,'Find the five','What did it say <em>OK</em> to?','And then ask')};
