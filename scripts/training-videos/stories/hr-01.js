const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),U=(m,x={})=>({who:'gus',mood:m,...x}),I=(m,x={})=>({who:'ines',mood:m,...x});
module.exports={
h1:T.who(C.blue,U('happy'),[['211 people','Two hundred',150],['One job. DOGS.',"It's looking",88],['One question',"And there's",84,Y]]),
h2:T.cards(C.deep,'One question',[['no','208','said no','Two hundred','In the BIN',R,'They go'],['ok','3','said yes','Three say','“EASY!”',G,'Easy']]),
h3:T.who(C.bad,M('worried'),[['She reads the three','Mia reads',76],['Nobody can say that','Nobody can',76],['NOBODY','Nobody in the',130,Y,'pop']]),
guess:T.guess('What’s wrong with the three?',[['file','They’ve copied each other','Did they'],['heart','They’re friends of Gus','Are they'],['q','Nobody could say yes','Or could']]),
c1:T.talk(C.blue,U('calm'),[['Gus’s list','14 must-haves','There are'],['Number 9','Likes JAZZ','Number nine'],['Odette','If they haven’t got it, can the job be DONE?','If they']],{z:70}),
c2:T.talk(C.deep,U('happy'),[['Gus’s ad','“Young, energetic girl wanted!”','Young'],['Odette','Who’s the best you’ve EVER had?',"Who's"],['Gus','Walter. He was 70.','Walter'],['Gus','…Give me back my ad.','Give me']],{z:56}),
c3:T.talk(C.blue,M('worried'),[['A letter','I’m having a baby in June.',"I'm having"],['Odette','Is it about the job?','Is it'],['Mia','…No.','No.'],['Odette','Then WHO are you writing it for?','Then who']],{z:58}),
c4:T.talk(C.deep,{who:'odette',mood:'calm'},[['Gus','DAVE! I like Dave.','I like'],['Odette','And what did Dave SAY?','And what'],['Odette','The same ruler, for EVERYBODY.',"It's the same"]],{z:72}),
c5:T.who(C.black,M('calm'),[['She opens the BIN','She opens',88],['The first one: Ines','The first',76,Y]]),
end:T.cards(C.bad,'',[['ai','The computer','Did what it was asked','The computer'],['star','The best one','In the BIN','And the best']]),
turn:T.turn(5,'Find the five','What was the <em>question</em>?','And then ask')};
