const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.steps(C.blue,'Nora and Russell',[['A divorce',"Nora's getting"],['40 days ago: the papers','Forty days'],['Signed: R. Cole','He signed']]),
h2:T.big(C.deep,[['NOTHING','And since',170],['No letter',"There's no",100],['Not even a TEXT',"There isn't",100,Y]]),
h3:T.talk(C.bad,A('nora','worried',{arm:'phone'}),[['The court','It stops WAITING.','If you'],['Friday','He loses EVERYTHING.','On Friday'],['Nora','He doesn’t CARE.',"He doesn't"]],{z:86}),
guess:T.guess('Why hasn’t he answered?',[['heart','He doesn’t care',"Doesn't he"],['house','He’s hiding','Is he'],['q','He doesn’t KNOW','Or does']]),
c1:T.talk(C.blue,M('calm',{arm:'phone'}),[['The other side','Can’t you just help us BOTH?',"Can't you"],['Mia','You can’t pull on both ends of a ROPE.',"You can't"]],{z:86}),
c2:T.talk(C.deep,A('nora','worried',{arm:'phone'}),[['Mia','When did you last SEE him?','When did'],['Nora','At SWIMMING. He brought a towel.','At swimming'],['Nora','He SMILED at me.','He smiled']],{z:84}),
c3:T.who(C.blue,M('worried'),[['16 years of paper','There are',84],['A birthday card',"And there's",92],['“What’s FUNNY?”',"What's funny",92,Y]]),
c4:T.talk(C.deep,A('ferrer','calm',{arm:'phone'}),[['The complaint','I want THIS.','I want'],['The summons','Did you HEAR me?','Did you'],['Mia','…Did HE hear the question?','Did he']],{z:92}),
c5:T.cards(C.blue,'Two signatures',[['heart','The card','All loops','One signature'],['form','The papers','Like a spider',"One's like"],['warn','Not the same hand','!',"It isn't"]]),
end:T.who(C.bad,M('worried'),[['1:00 AM',"It's one",150],['It’s signed TOMORROW','The judge',76,Y]]),
turn:T.turn(5,'Find the five','Look at the <em>street</em>.','And then,')};
