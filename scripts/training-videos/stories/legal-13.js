const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('calm'),[['190 pages','A hundred',100],['1 number','And one',100,Y,'pop']],{tag:'11:50 PM'}),
h2:T.cards(C.deep,'',[['table','$27,500','the computer','The computer'],['type','$28,640','Grace’s pencil',"Grace's pencil"]]),
h3:T.big(C.black,[['12 bills','The same',130],['2 totals','Two diff',170,Y,'pop'],['Tomorrow, noon','And it goes',80]]),
guess:T.guess('Which one’s wrong?',[['type','Grace’s pencil','Grace, and'],['form','A typed number','A number'],['lens','What the total looks at','Or a total']]),
c1:T.mail(P,'Reyes Law','The first line',[['This case is ready for [trail].','This case',1],['Spell check: ✓ perfect','Spell check']]),
c2:T.who(C.deep,M('worried'),[['1 new page','One new',76],['61 wrong numbers','and sixty',100,Y,'pop'],['Let Word count','Let Word',76]]),
c3:e=>{const[bg,h]=T.mail(C.black,'Page 112','Social Security number',[['&nbsp;','Grace clicks']])(e);const t=T.big(C.black,[['','Grace clicks']]);const {at}=require('./kit.js');const s=(at(e,'And she drags')*e.d).toFixed(2);return[C.black,`<h1 style="font-size:84px;margin-bottom:70px">Page 112</h1><div style="position:relative;width:1200px;height:200px;background:#fff;border-radius:30px;color:${N};font:800 110px/200px Gabarito">000-00-0000<style>@keyframes drag{to{transform:translate(-330px,34px)}}</style><i style="position:absolute;left:200px;top:26px;width:800px;height:148px;background:#000;border-radius:10px;animation:drag 1.4s ${s}s ease-in-out both"></i></div>`]},
blanket:T.who(C.bad,{who:'grace',mood:'worried'},[['It isn’t hidden',"It isn't",84],['It’s under a blanket',"It's under",100,Y]]),
c4:T.sheet(C.black,'=SUM(C2:C9)',['Row','Bill','Counted?'],[['8','Therapy, June','Yes'],['9','Radiology','Yes'],['10','Waco, visit 1','No'],['13','Waco, X-ray','No']],{marks:[[1,0,'C two to',G],[2,2,'There are',R],[3,2,'There are',R]]}),
reveal:T.big(C.bad,[['It stopped at row 9','It stopped',130,Y,'pop'],['It never saw the last four','It never',90]]),
c5:T.talk(C.deep,{who:'grace',mood:'happy'},[['Grace','Careful gets tired.','Careful gets'],['Grace','I want a sheet that SHOUTS.','I want a sheet']],{z:68}),
sent:T.who(C.win,{who:'dana',mood:'happy'},[['191 pages','A hundred',84],['1 true number','And one',110,Y,'pop']],{tag:'Friday, noon'}),
turn:T.turn(5,'Find the five','Where will <em>you</em> click?','where will')};
