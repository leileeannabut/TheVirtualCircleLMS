const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('lenao','happy'),[['The BIG day',"It's the big",110],['19 pens','There are nineteen',110],['Her good shoes',"Lena's got",88,Y]]),
h2:T.big(C.deep,[['Everybody’s signed',"Everybody's",84],['$70,000',"It's seventy",220,Y,'pop'],['“I sent it YESTERDAY.”','I sent it',84]]),
h3:T.who(C.bad,A('hankt','worried'),[['He looks AGAIN','He looks again',88],['He puts down his sandwich','He puts',64],['“It isn’t HERE.”',"It isn't",92,Y]]),
guess:T.guess('Where’s the $70,000?',[['warn','It’s been stolen','Has it been'],['cash','The wrong amount','Did she'],['clock','It’s waiting','Or is it']]),
c1:T.steps(C.blue,'On the back of her hand',[['7 days','Seven'],['3 days','Three'],['1 day','One.']]),
c2:T.talk(C.deep,A('samk','happy',{arm:'phone'}),[['Sam','Of COURSE!','Of course'],['Sam','…Well. Not PEG.','Well, not'],['Sam','Peg’s on a BOAT.',"Peg's on"]],{z:104}),
c3:T.who(C.blue,M('worried'),[['Hank: $75,000','It says',96],['Mia: $70,000','Mia gets',96],['What was FIVE?','What was',96,Y]]),
c4:T.mail(C.deep,'“Hank”','Good morning, Lena!',[["There’s just [one small change].","There's just"],['We’ve got a new bank account.','She goes to']]),
c5:T.talk(C.black,A('lenao','worried'),[['Mia','DON’T write. CALL!',"Don't"],['Mia','Where’s your PHONE?',"Lena, where"],['Lena','It’s off. There was a SIGN.',"It's off"]],{z:90}),
end:T.who(C.bad,A('lenao','worried'),[['By 5 o’clock',"If it isn't",110],['Or there’s no HOUSE',"there's no house",80,Y]]),
turn:T.turn(5,'Find the last','Turn on your <em>phone</em>.','And then,')};
