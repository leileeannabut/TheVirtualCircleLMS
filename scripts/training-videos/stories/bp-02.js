const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),I=W('winnie'),K=W('cyrus'),L=W('larkin');
module.exports={
h1:T.who(C.blue,I('calm'),[['A school nurse',"Winnie's",84],['She owes too much','She owes',80],['TOAST for dinner','And last night',92,Y]]),
h2:T.who(C.night,I('worried'),[['June: one form','In June',80],['“NO.”','And it says no',130,R],['“You earn too MUCH”','It says that',76,Y]]),
h3:T.cards(C.bad,'July',[['house','The same job','',"It's the same job"],['cash','The same pay','',"It's the same pay"],['form','“YES.”','','And this time']]),
guess:T.guess('What changed?',[['warn','There was a mistake in June','Was there a mistake'],['law','The rules changed','Did the rules'],['lens','The form was looking at something else','Or was the form']]),
c1:T.who(C.deep,L('calm'),[['She points at a box','Ms. Larkin puts',76],['“Says WHO?”','Says who',120,Y],['Every number needs a paper','And every number',66]]),
c2:T.sheet(C.blue,'Cyrus’s month',['What','How much'],[['Gas, light','$390'],['House','$1,480'],['Food','$0']],{marks:[[2,1,"there's no food",R]],end:['He hasn’t eaten since MARCH','Not since',62]}),
c3:T.who(C.black,K('worried',{arm:'phone'}),[['Filed: 4:12 PM','They file at',84],['Gone: 6:00 AM','And at six',84,R],['“I’ve got a STEINWAY at nine”',"And he's got",68,Y]]),
c4:T.who(C.night,L('calm',{day:0}),[['Just before MIDNIGHT','I once filed',76],['In my SOCKS','In my socks',84],['So now we file at FOUR','So now we',76,Y]]),
c5:T.talk(C.deep,I('calm'),[['Ms. Larkin','What happened in December?','What happened'],['Winnie','Nothing. We had a tree.','nothing'],['Winnie','…Oh.','oh.']]),
end:T.who(C.bad,M('calm'),[['Her pay didn’t change','Her pay',76],['So look at the FORM','So look at',84,Y]]),
turn:T.turn(5,'Find the five','What can <em>it see?</em>','And then ask')};
