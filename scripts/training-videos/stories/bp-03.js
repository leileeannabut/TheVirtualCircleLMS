const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),J=W('josephine'),I=W('winnie'),K=W('cyrus');
module.exports={
h1:T.cards(C.win,'Josephine did everything',[['form','Every paper','','She sent every'],['who','The meeting','','She went to'],['ok','Nobody objected','','And nobody']]),
h2:T.who(C.blue,J('calm'),[['She waited for the GOOD letter','And then she waited',70],['This one came','And this one',84],['ONE page',"It's one page",110,Y]]),
h3:T.who(C.bad,J('worried'),[['Case CLOSED','It says that her',100],['She still owes it','And it says',84],['EVERY CENT','Every cent',112,R]]),
guess:T.guess('What did she forget?',[['who','She left somebody off the list','Did she leave'],['talk','Somebody objected','Did somebody'],['mail','Something never reached the court','Or did something']]),
c1:T.talk(C.blue,K('worried',{arm:'phone'}),[['Cyrus','Do I need a SUIT?','Do I need'],['Mia','A clean shirt.','a clean shirt']]),
c2:T.who(C.deep,K('calm'),[['$620 a month',"It's six hundred",92],['For FIVE years','For five',88],['“I can do AUGUST.”','And Cyrus says',84,Y]]),
c3:T.who(C.blue,I('calm'),[['“REAFFIRM”','It says',108],['It sounds like a hug','It sounds',80],['It isn’t one',"And it isn't",92,Y]]),
c4:T.cards(C.deep,'The court’s list',[['form','Papers filed','','line by line'],['who','Meeting held','','line by line'],['lens','What ISN’T there?','','So she looks']]),
c5:T.cards(C.black,'The other phone',[['phone','“I’m from the court”','',"There's a man"],['lock','Her case number','',"He's got her"],['warn','GIFT CARDS','','And he wants']]),
end:T.who(C.bad,M('calm'),[['“Did you DO it?”','Somebody asked',84],['“Yes.”','And she said',116],['And it was TRUE','And it was true',88,Y]]),
turn:T.turn(5,'Find the five','What did nobody <em>check?</em>','And then ask')};
