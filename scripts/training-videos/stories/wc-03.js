const {T,C,N,Y,P,G,R}=require('./kit.js');const K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Two envelopes',[['mail','The small one','$21,895','One says'],['mail','The BIG one','$48,000','And the other']]),
h2:T.talk(C.deep,K('ziggy','happy'),[['Ziggy','Well, that’s EASY!','Well'],['Ziggy','A new roof…',"There's a new"],['Ziggy','And a BOAT. A little one.',"And there's a boat"]],{z:84}),
h3:T.who(C.bad,K('vega','calm'),[['He picks up the pen','And he picks',80],['She takes it away','And his attorney',84,Y],['She doesn’t say why','And she',76]]),
guess:T.guess('What’s not on the front?',[['warn','The big one’s a trick','Is the big'],['cash','Something comes out of it','Does something'],['q','They don’t buy the same thing',"Or don't"]]),
c1:T.talk(C.blue,K('ziggy','happy'),[['Ms. Vega','Who’s read it?',"Who's read"],['Ziggy','I’ve read the LAST page!','I have'],['','It’s got 34.',"It's got"]],{z:84}),
c2:T.talk(C.deep,K('pettibone','happy',{arm:'phone'}),[['Mr. Pettibone','It’s arithmetic.',"It's arithmetic"],['Mia','Could you show me?','Could you'],['Mr. Pettibone','Nobody’s ever ASKED me that.',"Nobody's"]],{z:78}),
c3:T.talk(C.black,K('vega','calm'),[['Ms. Vega','I’ve won cases…',"I've won"],['Ms. Vega','…because of a TABLE OF CONTENTS.','because of']],{z:80}),
c4:T.talk(C.blue,K('mia','calm'),[['Mia','May I borrow the napkin?','May I'],['','She draws a line.','And she draws'],['Mia','Who ELSE gets some of this?','Who else']],{z:78}),
c5:T.cards(C.deep,'Page 32',[['file','One dull paragraph','Everybody skips it',"It's one"],['talk','Mia reads it out','And nobody says anything','And when']]),
end:T.cards(C.bad,'',[['clock','The meeting','At 2',"The meeting's"],['heart','One shoulder','Two numbers',"It's the same"],['form','He can sign','ONCE','And he can']]),
turn:T.turn(5,'Find the five','What does each one <em>buy</em>?','And then ask')};
