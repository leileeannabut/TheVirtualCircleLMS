const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Two people saw it',[['who','Maria','','Maria saw'],['who','The witness','','The woman'],['q','The company?','','So Mia']]),
h2:T.big(C.black,[['“We have looked…”','And the',70],['No trip found.','No trip',190,Y,'pop']]),
h3:T.cards(C.bad,'',[['no','No trip','','No trip'],['no','No passenger','','No pass'],['no','No policy','','No sec']]),
guess:T.guess('Who’s wrong?',[['who','The two witnesses','The two women'],['lock','The company','The company'],['q','Nobody','Or nobody']]),
c1:T.cards(P,'Three cards, two words',[['pic','A map','','A map'],['link','A moving dot','','A moving'],['star','A glowing sign','','A small','Rideshare!',G,'Ridesharing']]),
c2:T.cards(C.deep,'Two piles',[['heart','Hurt','Maria’s neck',"Maria's neck"],['house','Broken','the car, and the watch','Her car'],['clock','5:52','it stopped','It stopped']]),
c3:T.cards(P,'Page one',[['who','Who?','','who,'],['key','Which car?','','which car'],['cash','How much?','','and how'],['cal','Dates FIRST','','Dana always']]),
c4:T.who(C.black,{who:'grace'},[['It doesn’t forget','A computer',74],['It doesn’t lie','And it',74],['It answers what you ASK','It only',88,Y]]),
c5:T.talk(C.deep,M('worried'),[['Grace','Three words.','Three words'],['','Date of loss.','Date of'],['','…Oh no.','Oh no']],{z:70}),
sheet:T.sheet(C.black,'Which day?',['What','Date'],[['The accident','Monday, 03/03'],['Maria’s voicemail','Tuesday, 03/04'],['Our request','03/04']],{marks:[[0,1,'The accident',G],[1,1,'The voicemail',Y],[2,1,'Look at',R]]}),
reveal:T.big(C.bad,[['One day','One day',200,Y,'pop'],['We asked about the wrong day','We asked',90]]),
found:T.talk(C.win,M('happy'),[['Rideshare','March 3. One passenger. To the airport.','March the'],['Rideshare','Trip ended: 5:52 PM','Trip ended'],['','It’s the same as the WATCH!',.95]],{z:56}),
turn:T.turn(5,'Find the five','Which day will <em>you</em> write?','And which')};
