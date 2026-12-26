const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('dot','calm'),[['This is Dot','This is',104],['And Ray','And there',110],['31 YEARS','They were',150,Y]]),
h2:T.steps(C.deep,'Dot and Ray',[['They never got married','They never'],['(They kept FORGETTING)','They kept'],['Tuesday','And on Tuesday']]),
h3:T.who(C.bad,A('dot','worried'),[['The house: HIS name','The house was',80],['A will? NO','And nobody',110],['Out by the 30th',"Dot's got",96,Y]]),
guess:T.guess('What did Ray leave?',[['q','Nothing','Was it'],['who','His brother’s got it','Has his'],['lens','It’s somewhere nobody’s LOOKED','Or is']]),
c1:T.steps(C.blue,'With no will, who’s first?',[['Husband or wife',"There's a list"],['Children. Parents. Brothers…','Mia reads'],['“31 years”? NO',"There's no line"]]),
c2:T.talk(C.deep,A('dot','calm',{arm:'phone'}),[['The form','Husband or wife?','Husband'],['Dot','We kept FORGETTING.','We kept'],['Mia','Tell me about your FAMILY.','Tell me']],{z:92}),
c3:T.who(C.blue,M('happy'),[['One GOOD thing',"There's one",100],['It’s in DOT’S name',"It's got her",84],['(In the MARGIN)','And he',92,Y]]),
c4:T.talk(C.deep,A('dot','worried',{arm:'phone'}),[['The hospital','Are you FAMILY?','are you'],['Dot','I’m DOT.','And I said']],{z:130}),
c5:T.talk(C.blue,M('worried',{arm:'phone'}),[['Mr. Prior','A trust’s a BOX.',"A trust's"],['Mr. Prior','And this one’s EMPTY.','And this'],['Mia','A box… a BOX…','And Mia']],{z:104}),
end:T.talk(C.bad,A('dot','worried',{arm:'phone'}),[['Dot','He wrote on EVERYTHING.','He wrote'],['Dot','Just not on THAT.','Just not']],{z:104}),
turn:T.turn(5,'Find the five','Where <em>haven’t</em> we looked?','And then ask')};
