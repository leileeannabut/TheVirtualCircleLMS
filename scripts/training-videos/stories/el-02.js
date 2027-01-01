const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Warmly Cards',[['who','32 people','They write cards','Thirty-two'],['form','Time records','3 years of them','And these are'],['star','Beautiful','Not one mistake',"And they're"]]),
h2:T.inbox(C.deep,'Going home',[['Cordelia','Out: 5:00:00 PM','every one'],['Jasper','Out: 5:00:00 PM','every one'],['Bree','Out: 5:00:00 PM','every one'],['Everybody','Out: 5:00:00 PM','every one']],{stamp:{0:['5:00:00',R,"It isn't"],1:['5:00:00',R,"It's five"],2:['5:00:00',R,'no minutes'],3:['5:00:00',R,'no seconds']}}),
h3:T.who(C.bad,K('cordelia','worried'),[['“We all stayed LATE.”','But Cordelia',84,Y],['“Nobody paid us.”','And nobody',80],['The clock says: not there','And the clock',74]]),
guess:T.guess('How did they all leave at once?',[['clock','There’s a bell','Is there a bell'],['form','Somebody typed it in','Did somebody'],['moon','Only the CLOCK went home','Or did only']]),
c1:T.talk(C.blue,K('cordelia','calm',{arm:'phone'}),[['Cordelia','I told them that I’m OLD.','I told'],['Cordelia','They gave me a leaflet about LADDERS.','They gave']],{z:80}),
c2:T.talk(C.deep,K('lockhart','calm'),[['Ms. Lockhart','How many days is it?','How many'],['Mia','179.','A hundred and seventy'],['Ms. Lockhart','And what happens at 180?','And what']],{z:82}),
c3:T.talk(C.blue,K('cordelia','happy',{arm:'phone'}),[['Cordelia','It’s ELEVEN pages.',"It's eleven"],['Cordelia','There’s a POEM.',"There's a poem"]],{z:92}),
c4:T.talk(C.deep,K('tamsin','worried',{arm:'phone'}),[['Tamsin','It’s only an hour or so.',"It's only"],['Tamsin','It’s such a SMALL thing.',"It's such"],['','Mia opens the calculator.','And Mia']],{z:80}),
c5:T.who(C.black,M('calm'),[['An old sample card','Mia opens',80],['It plays a TUNE','And it plays',92,Y],['“Somebody had to TEST that.”','And she thinks',72]]),
end:T.cards(C.bad,'',[['clock','The time clock','Sure',"The time clock's"],['heart','Cordelia','Also sure',"Cordelia's"],['q','Both right?','They can’t be',"And they can't"]]),
turn:T.turn(5,'Find the five','How <em>wide</em> is that door?','And then ask')};
