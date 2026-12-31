const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('jane','calm'),[['Jane hurt her back','Jane hurt',84],['She did her exercises','She did',76],['24 times','She went',140,Y]]),
h2:T.who(C.deep,M('happy'),[['Friday…','And on Friday',100],['COMPLETE ✓','Complete',110,G,'pop'],['(A little chair dance)','She does',72]]),
h3:T.who(C.bad,M('worried'),[['19','There are nineteen',260,Y,'pop'],['October 13–27: nothing','In October',64]]),
guess:T.guess('Where are the five days?',[['who','She didn’t go','Did Jane'],['cal','The wrong dates','Did Mia'],['folder','Somewhere else','Or are']]),
c1:T.talk(C.blue,M('worried'),[['The website','You’ve been logged out.','It logs her out.'],['The website','You’ve been logged out.','It logs her out again'],['Her mother','EGGS first. THEN the oven.',"You don't"]],{z:84}),
c2:T.cards(C.deep,'One night. Four bills.',[['bolt','Ambulance','The ride',"There's an ambulance"],['heart','Doctor','Her own bill',"There's a doctor"],['q','A man','with a sandwich',"And there's a man"]]),
c3:T.talk(C.blue,A('harper','calm',{arm:'phone'}),[['Mia','Why don’t I ask for EVERYTHING?',"Why don't"],['Ms. Harper','Would you like them to read about YOU?','Would you']],{z:84}),
c4:T.who(C.deep,M('worried'),[['A little box',"There's a little",96],['☑ already ticked',"It's already",92],['WHO ticked that?','Who ticked',88,Y]]),
c5:T.sheet(C.blue,'Jane, September to November',['Count','How many'],[['The notes','19'],['The bill','24']],{marks:[[0,1,'There are nineteen',R],[1,1,'The bill says',G]]}),
end:T.who(C.bad,A('jane','worried'),[['“She stopped going.”',"They'll say that she",72],['“It can’t have HURT.”',"They'll say that it",72,Y]]),
turn:T.turn(5,'Find the five','Who got <em>married</em>?','And then ask')};
