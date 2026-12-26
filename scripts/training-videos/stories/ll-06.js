const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),O=(m,x={})=>({who:'arturo',mood:m,...x});
module.exports={
h1:T.who(C.blue,O('happy'),[['This is Mr. Reyes','This is',92],['31 years on a school bus','He drove',68],['He never SHOUTED','He never',84,Y]]),
h2:T.who(C.deep,O('happy'),[['It’s over!','His case',100],['They said: $15,940','They told',76],['Today: $18,640','And today',92,Y,'pop']]),
h3:T.who(C.bad,O('worried'),[['He looks','He looks',84],['He puts down the pen','He puts',72],['“No, thank you.”','No, thank',96,Y,'pop']]),
guess:T.guess('Why won’t he sign?',[['cash','He wants even more','Does he want'],['warn','He thinks it’s a trick','Does he think'],['q','He’s found a mistake','Or has']]),
c1:T.talk(C.blue,D('calm'),[['Mr. Reyes','What would YOU do?','What would'],['Dana','I’ll tell you what I think.',"I'll tell"],['Dana','And YOU’LL tell me what we’re doing.',"And you'll"]],{z:68}),
c2:T.talk(C.deep,M('worried'),[['Mia','It’s like a birthday cake.',"It's like"],['Mia','And the whole STREET’S come.','And the whole'],['Grace','Ask each of them how they got here.','Ask each']],{z:68}),
c3:T.who(C.blue,M('happy'),[['It was $10,000','It was',84],['Now it’s $7,300!',"Now it's",100,Y,'pop'],['She forgets one thing','And Mia',68]]),
c4:T.talk(C.black,O('worried'),[['Mr. Reyes','What if my back gets WORSE?','What if'],['Dana','Then it’s still finished.',"Then it's"],['Dana','That’s why we’re reading it slowly.',"That's why"]],{z:68}),
c5:T.sheet(C.deep,'Two pages',['Page','He takes home'],[['The old one','$15,940'],['The new one','$18,640']],{marks:[[0,1,'He takes',G],[1,1,'And they',R]]}),
end:T.talk(C.bad,D('worried'),[['Somebody','He wants more money.','He wants'],['','Nobody’s ASKED him.',"But nobody's"]],{z:88}),
turn:T.turn(5,'Find the five','What did <em>Mia</em> forget?','And then ask')};
