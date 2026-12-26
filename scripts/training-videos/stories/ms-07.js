const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),O=(m,x={})=>({who:'leo',mood:m,...x}),V=(m,x={})=>({who:'okoye',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['The new letter','The new',96],['40 little smells',"It's got forty",84],['and a girl on a box','and a girl',72,Y]]),
h2:T.steps(C.deep,'Certified mail',[['Sent: March 29','It goes'],['Delivered: April 1','And on the first'],['Signed for: yes','Somebody signs']]),
h3:T.talk(C.bad,M('worried',{arm:'phone'}),[['The lady','There’s NOTHING here.',"There's nothing"],['The lady','I’ve looked everywhere.',"I've looked"]],{z:80}),
guess:T.guess('Where is it?',[['house','The wrong building','Did it go'],['talk','They’re pretending','Are they'],['who','Somebody’s got it','Or has']]),
c1:T.talk(C.blue,M('happy'),[['','96 pages → 61 pages','The first one'],['Dana','What did you take out?','What did'],['','Everything that I’d put in to look CLEVER.','Everything']],{z:60}),
c2:T.talk(C.deep,V('calm'),[['','May I write “permanent”?','May I'],['Dr. Okoye','No.','No'],['Dr. Okoye','Some people get it back. Some DON’T.','Some people']],{z:66}),
c3:T.talk(C.blue,A('happy'),[['Grace','It’s a WORM, dear.',"It's a worm"],['Grace','But it’s SOMEBODY’S worm.',"But it's"]],{z:80}),
c4:T.cards(P,'Three answers',[['ok','Yes','','Yes'],['no','No','','No'],['q','How about HALF?','','And, how']]),
c5:T.who(C.bad,O('happy'),[['He’s got the pen',"Leo's got",84],['4 extra words','And Mia sees',100,Y,'pop']]),
end:T.who(C.black,M('worried'),[['April 30',"The deadline's",130],['Tick… tick…',"The clock's",84,Y]]),
turn:T.turn(5,'Find the last','Whose <em>worm</em> is it?','And then ask')};
