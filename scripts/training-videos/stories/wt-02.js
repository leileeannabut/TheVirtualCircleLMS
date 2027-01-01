const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x}),U=(m,x={})=>({who:'mrlund',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Order Online!',[['star','A new page','Night Owl Bakery',"There's a new"],['pic','Beautiful photos','Coco took them all','The photos'],['heart','You can smell them','Well, nearly','You can']]),
h2:T.who(C.win,U('happy',{arm:'phone'}),[['Mr. Lund calls','And Mr. Lund',84],['9 years of cinnamon rolls',"He's ordered",72],['All by HIMSELF!',"He's done it",88,Y]]),
h3:T.talk(C.black,U('happy',{arm:'phone'}),[['Mr. Lund','I’d like forty.',"I'd like"],['Mr. Lund','Forty of IMG 4471.','Forty of I'],['Mia','Forty of WHAT?','Forty of what']],{z:80}),
guess:T.guess('Why’s he asking for a number?',[['link','He’s on the wrong website','Is he on'],['talk','It’s a little joke','Is it a'],['pic','His page is different','Or is his']]),
c1:T.talk(C.deep,K('worried',{arm:'phone'}),[['Coco','It was ONE word!','It was one'],['Coco','I made it bold.','I made'],['Mia','Now everything’s bold.','And now']],{z:82}),
c2:T.cards(C.blue,'How many headings?',[['phone','Mr. Lund','Only one',"There's only"],['warn','“May contain NUTS”','That’s it','And it says'],['house','Coco','She can see six','But Coco']]),
c3:T.steps(C.deep,'Twelve links',[['Click here','Click here'],['Click here',.24],['Click here',.46],['And one goes NOWHERE','And one']]),
c4:T.talk(C.black,K('worried'),[['Mia','I’m looking behind it.','Mia looks'],['Mia','“Hello, Coco.”','She changes'],['Coco','Is that LIVE?','Is that live']],{z:86}),
c5:T.talk(C.blue,M('calm',{arm:'phone'}),[['','Could you read me the first bit?','Could you'],['','Just the way that you get it.','Just the way'],['Mr. Lund','Of course…','And so he']],{z:74}),
end:T.cards(C.bad,'The same page',[['file','One page','The same address',"It's the same"],['pic','Coco','A photo of a roll',"She's looking"],['q','Mr. Lund','IMG 4471',"And he's got"]]),
turn:T.turn(5,'Find the five','How does he <em>read</em> it?','And then ask')};
