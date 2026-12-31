const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('worried'),[['Logged in: MARIA',"Somebody's",84],['3:00 AM',"It's three",150,Y,'pop'],['EVERY night',"And it's every",100]]),
h2:T.talk(C.deep,A('mchen','worried',{arm:'phone'}),[['Maria','I’m ASLEEP!',"I'm asleep"],['IT','They stay for an hour.','They stay'],['IT','They don’t take a THING.',"They don't"]],{z:100}),
h3:T.big(C.bad,[['They come in.','They come',110],['They wait.','They wait',110],['They go.','And they go',110,Y]]),
guess:T.guess('Who’s logging in?',[['warn','A hacker, looking round','Is it a hacker'],['moon','Maria, in her sleep','Is it Maria'],['clock','Somebody who isn’t in BOSTON','Or is it']]),
c1:T.talk(C.blue,M('worried'),[['Everybody','It’s the Russians! It’s TOM!',"It's the Russians"],['Mia','STOP.','Stop'],['Mia','What do we KNOW? Who’s finding out?','What do we']],{z:92}),
c2:T.who(C.deep,M('calm'),[['Play it again','So she plays',96],['A siren…',"And there's a siren",84],['“…it’s a TABLET.”',"It's a tablet",90,Y,'pop']]),
c3:T.sheet(C.blue,'94 rows',['Day','3:00 AM'],[['Monday','YES'],['Tuesday','YES'],['Saturday','YES'],['SUNDAY','never']],{marks:[[0,1,"It's Monday"],[1,1,"It's Tuesday"],[2,1,'All the way'],[3,1,"It's never",R]]}),
c4:T.talk(C.deep,A('mchen','worried',{arm:'phone'}),[['Mia','Who’s got your password?',"Who's got"],['Maria','NOBODY!','Nobody'],['Maria','Well… Bernard. Tom. You. And the PRINTER man.','Well.']],{z:88}),
c5:T.steps(C.blue,'Every machine',[['Phone',"There's a phone"],['Laptop',"There's a laptop"],['Tablet: MIA. First week',"There's a tablet"]]),
end:T.who(C.bad,M('worried'),[['Shut it ALL down?','I T wants',84],['It’s nearly 4:00, in Manila',"And it's nearly",62,Y]]),
turn:T.turn(5,'Find the five','Look in the <em>kitchen</em>.','And then,')};
