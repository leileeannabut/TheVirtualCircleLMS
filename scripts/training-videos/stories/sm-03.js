const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'marco',mood:m,...x});
module.exports={
h1:T.big(C.blue,[['A dog. In a hat.',"It's a dog",110],['9,000 people','Nine thousand',140,Y,'pop'],['700 hearts','There are seven',100]]),
h2:T.who(C.deep,A('happy'),[['6 new dogs','And on Tuesday',110],['“It’s the HAT!”',"It's the hat",92,Y],['“Get MORE hats!”','Get more',84]]),
h3:T.who(C.bad,M('worried'),[['Bookings from the hat','Mia counts',68],['0','There are none',260,Y,'pop']]),
guess:T.guess('Who sent them?',[['star','Dr. Finch','Was it Doctor'],['pic','An old post','Was it an old'],['warn','Somebody ANGRY','Or was']]),
c1:T.talk(C.blue,M('calm'),[['Comment 1','So cute!','So cute!'],['Comment 2','So cute!','So cute!'],['Comment 38','My dog’s foot is BLEEDING.','My dog']],{z:88}),
c2:T.talk(C.bad,{who:'dee',mood:'worried',arm:'phone'},[['Dee','50 minutes, with a scared dog. NEVER again.','I waited'],['Marco','She was LATE!','She was'],['Mia','Who’s going to READ this?',"Who's going"]],{z:76}),
c3:T.talk(C.deep,A('worried',{arm:'phone'}),[['Marco','Just DELETE it. My mother reads these.','Just delete'],['Mia','What if somebody rubbed out YOURS?','What would'],['Marco','I’d write it again. In CAPITALS.',"I'd write"]],{z:72}),
c4:T.who(C.black,M('worried'),[['2:00 AM',"It's two",130],['The WRONG Marco',"It's another",80],['A puppy goes out at 6:00',"And there's a puppy",60,Y]]),
c5:T.talk(C.blue,A('happy',{arm:'phone'}),[['Marco','9,000 PEOPLE!','Nine thousand'],['Mia','How many of them called?','How many of'],['Marco','700 HEARTS!','Seven hundred'],['Mia','Marco.','Marco.']],{z:78}),
end:T.who(C.bad,A('happy'),[['30 hats',"He's about",130],['His card’s OUT',"He's got his",88,Y]]),
turn:T.turn(5,'Find the last','Read what’s <em>underneath</em>.','And then read')};
