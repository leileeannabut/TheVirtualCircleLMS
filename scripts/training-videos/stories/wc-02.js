const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.cards(C.blue,'What Ziggy can lift',[['heart','2 pounds','The doctor says so','His doctor'],['no','A kettle','Too heavy',"That's less"],['who','His socks','His neighbor does them','His neighbor']]),
h2:T.cards(C.deep,'The video',[['mail','An envelope','With a video in it',"And then there's"],['cal','July 24','On the pier',"It's the twenty"],['star','Percy the pelican','Does a CARTWHEEL',"And there's Percy"]]),
h3:T.who(C.bad,K('ziggy','worried'),[['The checks STOP','And the checks',92,Y],['There’s only a letter','That Friday',80],['“Is it an advertisement?”','And Ziggy',76]]),
guess:T.guess('How did he do it?',[['heart','He’s better, and he hasn’t said','Is he better'],['cal','It’s an old video','Is it an old'],['lens','It doesn’t show what they think',"Or doesn't"]]),
c1:T.cards(C.black,'The report',[['file','4 pages','Mostly Latin',"It's four"],['lens','1 line','The one that matters',"And there's one"]]),
c2:T.talk(C.blue,K('ziggy','worried',{arm:'phone'}),[['Ziggy','I looked in it THREE times.','I looked'],['Mia','What WAS in it?','What was'],['Ziggy','Oh, just a letter.','Oh, just']],{z:80}),
c3:T.cards(C.deep,'The pile',[['mail','A second letter','Nobody’s seen it',"There's a second"],['clock','A clock','It’s been running',"And it's got"],['pic','The pizza menu','It was behind THAT','It was behind']]),
c4:T.talk(C.blue,K('pettibone','calm',{arm:'phone'}),[['Mr. Pettibone','I’m not calling him a liar.',"I'm not"],['Mr. Pettibone','I’ve got a CARTWHEEL.',"I'm only"]],{z:84}),
c5:T.who(C.deep,M('calm'),[['10:20, says the clock',"There's a clock",84],['I’ve typed that date',"And Mia's",80],['TWICE','Twice',110,Y]]),
end:T.cards(C.bad,'',[['heart','The doctor','Says one thing','The doctor'],['lens','The video','Says another','The video'],['cash','The rent','Was due on Sunday','And the rent']]),
turn:T.turn(5,'Find the five','WHO’s that in the <em>video</em>?','And then ask')};
