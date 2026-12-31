const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'marco',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['Her BEST post',"It's the best",96,Y],['For nervous dogs',"It's about",84]]),
h2:T.big(C.deep,[['6:00 PM','It goes',84],['412 comments','There are',180,Y,'pop'],['They’re crying with laughter?','People',68]]),
h3:T.talk(C.bad,A('worried',{arm:'phone'}),[['Mia','Have you SEEN it?','Have you'],['Marco','Seen WHAT?','Seen what'],['Marco','(There’s nothing on his page.)',"There's nothing"]],{z:88}),
guess:T.guess('Where did it go?',[['phone','He hasn’t refreshed',"Hasn't Marco"],['warn','It’s been taken down','Has it been'],['who','It’s on somebody else’s page','Or is it']]),
c1:T.talk(C.blue,M('worried'),[['Post 1','We’re excited to announce…',"We're excited"],['Her mother’s thumb','(Straight over it.)','The thumb'],['Post 2','Does your dog SHAKE at the clippers?','Does your']],{z:74}),
c2:T.talk(C.deep,M('worried'),[['The post','Like! Share! Follow! Comment! Book!','Like, share'],['Her mother','Which ONE do I do?','Which one'],['Her mother','I’ll do NONE, then.',"I'll do"]],{z:78}),
c3:T.talk(C.blue,{who:'dee',mood:'calm',arm:'phone'},[['Mia','Can we use it?','She tagged'],['Dee','I’d love that!',"I'd love"],['Dee','Could you cut off my FRONT DOOR?','Could you']],{z:86}),
c4:T.talk(C.deep,A('happy',{arm:'phone'}),[['Marco','Hello, I’m Marco.','Hello'],['Marco','Is it ON?','Is it on'],['Mia','Start with the HAIRIEST dog.','Start with']],{z:88}),
c5:T.talk(C.black,A('worried',{arm:'phone'}),[['The AI tool','CURES anxiety! Best in Texas!','It cures'],['The AI tool','⭐⭐⭐⭐⭐ — Sarah P.','Five stars'],['Marco','Who’s SARAH?',"Who's Sarah"]],{z:84}),
end:T.who(C.bad,M('worried'),[['Up for 40 minutes',"It's been",84],['A phone’s about to RING','And a phone',64,Y]]),
turn:T.turn(5,'Find the five','Look at the <em>top</em>.','And then,')};
