const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x});
module.exports={
h1:T.who(C.blue,{who:'grace'},[['Maria’s treatment','Grace puts',84],['One page for each visit','One page',66],['In order','In order',66,Y]]),
h2:T.sheet(C.black,'On the wall',['Date','What happened'],[['March 21','Therapy'],['&nbsp;','&nbsp;'],['April 8','Therapy']],{marks:[[0,0,'March the',G],[2,0,'And then',G],[1,0,'Between',R],[1,1,'Between',R]]}),
h3:T.big(C.bad,[['17 days','Seventeen',230,Y,'pop'],['“She was fine.”',"They'll say",90]]),
guess:T.guess('Where was Maria?',[['heart','She felt better','Did she feel'],['folder','The records got lost','Did somebody'],['q','She saw somebody else','Or did']]),
c1:T.talk(C.deep,M('calm',{arm:'phone'}),[['','Can you send me her file?','Can you'],['Clinic','Of course. May I see the signature?','Of course']],{z:62}),
c2:T.cards(P,'A piece of her story',[['bolt','Ambulance','','The amb'],['house','Hospital','','The hosp'],['heart','Therapist','','The ther'],['who','Family doctor','','The family']]),
c3:T.cards(C.deep,'The drawer',[['no','No signature','','No sig'],['no','Wrong dates','','Wrong d'],['no','Ohio','','And one']]),
c4:T.split([C.night,'By doctor',{who:'mia',mood:'worried'},['It’s a pile',"it's a pile"]],[C.win,'By date',{who:'grace',mood:'happy'},['It’s a story',"it's a story"],'When you sort by date']),
c5:T.who(C.black,M('worried'),[['Only the names','Mia reads',76],['Page 88','Page eighty',120,Y,'pop'],['Line 4','Line four',90]],{tag:'1:20 AM'}),
note:T.mail(C.deep,'Therapy notes · April 8','Page 88, line 4',[['Patient still wearing [wrist brace]','Patient still',1],['[from walk-in clinic, Waco]','from walk',1]]),
waco:T.talk(C.blue,{who:'maria',arm:'phone',mood:'happy'},[['','WACO?','Waco?'],['Maria','Oh, that little place?','Oh, that'],['Maria','My daughter had her baby. I went to help.','My daughter']],{z:60}),
reveal:T.who(C.black,{who:'maria',mood:'worried',arm:'phone'},[['“My wrist got so bad…','My wrist',80],['I couldn’t hold him.”','that I',100,Y]]),
turn:T.turn(5,'Find the five','Whose name is hiding?','And whose')};
