const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('calm'),[['Monday, 9:00 PM',"It's Monday",90],['“Hello. It’s Stan Kowalski.”','Hello, says',66,Y,'pop']]),
h2:T.sheet(C.deep,'Who are you?',['The question','His answer'],[['His birthday','RIGHT'],['The day of the crash','RIGHT'],['His address','RIGHT']],{marks:[[0,1,"It's right"],[1,1,'The day of'],[2,1,'His address']]}),
h3:T.who(C.bad,M('worried'),[['“How MUCH is it going to be?”','how much',66],['The file’s OPEN',"And the file's",96,Y]]),
guess:T.guess('Who’s calling?',[['phone','It IS him','Is it really'],['folder','The insurance company','Is it somebody from'],['star','Somebody from his birthday PARTY','Or is it']]),
c1:T.talk(C.blue,M('worried'),[['Mia','Could you speak up?','Could you'],['The voice','Of course. Is that better?','Of course'],['Mia','(He can’t usually hear a KETTLE.)','Mister Kowalski can']],{z:90}),
c2:T.who(C.deep,M('worried'),[['“Roughly, how MUCH?”','Roughly',76],['11 calls',"He's called",110],['He’s never asked that. Not ONCE',"He's never",62,Y]]),
c3:T.talk(C.blue,M('calm'),[['The voice','I’ve ANSWERED your questions!',"I've answered"],['Mia','You have. It’s how I keep your file safe.','You have'],['The voice','Well, my UNCLE would—','Well, my']],{z:84}),
c4:T.talk(C.deep,A('halloran','calm',{arm:'phone'}),[['Mia','I’m not sure that it ISN’T him…',"I'm not"],['Ms. Halloran','You don’t have to be sure.',"You don't"],['Ms. Halloran','You only have to NOT be sure.','You only']],{z:86}),
c5:T.talk(C.blue,M('calm'),[['Mia','I’ll call you back. On the number WE’VE got.',"I'll call"],['The voice','Oh. Don’t bother.','Oh, he'],['The voice','*click*','Click']],{z:90}),
end:T.who(C.bad,M('worried'),[['The number on FILE','So she calls',84],['It rings…','It rings',96],['4 times','It rings four',110,Y]]),
turn:T.turn(5,'Find the five','See who <em>picks up</em>.','And then,')};
