const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),I=(m,x={})=>({who:'ines',mood:m,...x}),A=(m,x={})=>({who:'tansy',mood:m,...x});
module.exports={
h1:T.mail(C.blue,'ines@buttonandbank.example.com','I’ve changed my bank',[['Please send my pay to the new account, from today.','Please send'],['And please [don’t call].','And please','And please'],['Thanks! Ines',.93]],{at:"There's an"}),
h2:T.cards(C.deep,'Friday, 2:15',[['dog','A St. Bernard','Very wet',"She's washing"],['who','Ines','BOTH arms round him',"She's got"]]),
h3:T.who(C.bad,M('worried'),[['Payday: 5:00','Everybody',100],['10 seconds','And Mia',120,Y,'pop']]),
guess:T.guess('Who’s writing?',[['clock','Ines. It was sent later','Was it'],['heart','A friend typed it','Did a'],['q','Somebody who isn’t Ines','Or is it']]),
c1:T.talk(C.blue,I('calm'),[['Ines','I sat in my car for 40 MINUTES.','At my'],['Ines','Nobody knew that I was coming.','Nobody'],['Mia','(Write down: a CHAIR.)','So Mia']],{z:72}),
c2:T.talk(C.deep,{who:'odette',mood:'worried'},[['Mia','Please bring your passport.','Please'],['Odette','Take that OUT.','Take'],['Odette','There’s a list. And SHE chooses.',"There's"]],{z:74}),
c3:T.talk(C.blue,M('worried'),[['The shop','Where was Arlo? Is it his back?','Where'],['Mia','(She KNOWS.)','Mia knows'],['Mia','He’s back tomorrow. That’s all that I can say.',"He's back"]],{z:68}),
c4:T.who(C.deep,A('happy'),[['4 days off, please!','Tansy',80],['Earned 9. Used 6.',"She's earned",80],['9 − 6 = …?','Mia does',110,Y,'pop']]),
c5:T.talk(C.blue,M('worried',{arm:'phone'}),[['The email','…so please don’t call.','Please'],['Mia','Why WOULDN’T you want me to call?','Why'],['Mia','(Calling…)','So Mia']],{z:74}),
end:T.who(C.bad,M('worried'),[['Out at 5:00','The money',100],['It’s 2:20',"And it's",130,Y]]),
turn:T.turn(5,'Find the five','Did you read the <em>address</em>?','And then ask')};
