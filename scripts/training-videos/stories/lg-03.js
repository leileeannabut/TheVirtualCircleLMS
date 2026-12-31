const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'mchen',mood:m,...x}),O=(m,x={})=>({who:'tomc',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Everybody says yes',[['heart','Maria','She wants Tom','Maria wants'],['heart','Tom','He wants Maria','Tom wants']]),
h2:T.steps(C.deep,'And then it stops',[['3 days','Three days'],['6 days','Six days'],['9 DAYS','Nine days']]),
h3:T.talk(C.bad,A('calm',{arm:'phone'}),[['Maria','I’m READY.',"I'm ready"],['Maria','Since TUESDAY.',"I've been"],['Maria','I’m just waiting.',"I'm just"]],{z:100}),
guess:T.guess('Who’s holding it up?',[['law','Maria’s director',"Is it Maria's"],['who','Mia','Is it Mia?'],['house','Tom','Or is it']]),
c1:T.talk(C.blue,O('happy',{arm:'phone'}),[['Tom','He said, “Sure, SOMETIME!”','He said'],['Tom','Put him under BOOKED!','Put him'],['Mia','WHEN’S sometime?',"When's"]],{z:84}),
c2:T.talk(C.deep,A('worried',{arm:'phone'}),[['The note','Nice call. Interested.','Nice call'],['Mia','What did she really SAY?','What did'],['Maria','They broke it. And they HID it.','They broke']],{z:82}),
c3:T.cards(C.blue,'Which one works?',[['cal','“Whenever suits you!”','10 days: nothing','Whenever'],['clock','“Tuesday at 10, or Wednesday at 2?”','40 seconds','Tuesday at']]),
c4:T.talk(C.deep,O('calm'),[['Last year','So! Tell me about your office!','So! Tell'],['This year','If we BREAK something, I’LL tell you.','If we break']],{z:86}),
c5:T.who(C.blue,O('worried'),[['“We need more NAMES!”','We need',72],['A bottle, upside down','Mia draws',68],['Look at the NECK','Look at',80,Y]]),
end:T.who(C.bad,A('worried'),[['Friday: they finish',"Maria's old",80],['Monday: who?',"She's got to",96,Y]]),
turn:T.turn(5,'Find the last','What’s on the <em>parking ticket</em>?','And then ask')};
