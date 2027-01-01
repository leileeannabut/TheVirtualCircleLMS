const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'augusta',mood:m,...x}),K=(m,x={})=>({who:'clive',mood:m,...x}),L=(m,x={})=>({who:'lorna',mood:m,...x});
module.exports={
h1:T.who(C.win,A('happy'),[['She’s got a PODCAST',"Augusta's got",80],['Her first guest: Lorna',"Her first guest's",76],['That’s TWO people',"So that's two",88,Y]]),
h2:T.sheet(C.deep,'Who was there?',['Where','Who'],[['Vermont, door locked','Augusta'],['Ohio, lives alone','Lorna'],['On the tape','3 VOICES']],{marks:[[0,1,"Augusta's in Vermont",Y],[1,1,"Lorna's in Ohio",Y],[2,1,'And there are three',Y]]}),
h3:T.who(C.bad,M('worried'),[['It WHISPERS','It whispers',100],['What Augusta’s just said','It only says',72],['“So, Lorna. Tell me…”','So, Lorna',82,Y]]),
guess:T.guess('Who’s the third voice?',[['who','Somebody in the shop','Is there somebody'],['bolt','The program’s broken','Is the program'],['talk','It’s Augusta','Or is it Augusta']]),
c1:T.talk(C.blue,A('happy'),[['Mia','So who’s it FOR?',"So who's it for"],['Augusta','Everybody.','Everybody'],['Augusta','With EARS.','With ears']],{z:84}),
c2:T.who(C.deep,L('calm',{arm:'phone'}),[['Mom sent a message','Mom sent me',80],['“Call at 7. Love, Mom”','Call at seven',80],['“I thought it was a PHONE CALL”','I thought that',70,Y]]),
c3:T.who(C.win,K('worried'),[['40 clocks. She stopped them','There are forty',72],['ALL of them?','All of them?',90],['CUCKOO','Cuckoo.',120,Y]]),
c4:T.steps(C.night,'One track at a time',[['Augusta off: it’s still there','Mia turns'],['Lorna off: it STOPS','She turns Lorna'],['It’s in Lorna’s KITCHEN',"It's in Lorna's"]]),
c5:T.talk(C.blue,L('calm',{arm:'phone'}),[['Mia','What were you WEARING?','What were you'],['Lorna','A blue sweater?','A blue sweater'],['Mia','No. On your EARS.','No. On your']],{z:80}),
end:T.who(C.bad,L('worried'),[['Lorna lives alone','Lorna lives',84],['She hasn’t even got a FISH',"She hasn't",70],['So who’s in her KITCHEN?',"So who's in",76,Y]]),
turn:T.turn(5,'Find the five','Where did her mother’s voice <em>come out?</em>','And then ask')};
