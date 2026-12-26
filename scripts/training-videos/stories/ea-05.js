const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('calm'),[['A house by a lake',"There's a house",84],['EMPTY, in winter','Nobody goes',84],['The water bill: ×3','And the water',90,Y,'pop']]),
h2:T.talk(C.deep,M('worried',{arm:'phone'}),[['The plumber','(whispering)',"And he's"],['The plumber','There ISN’T a leak.',"There isn't"],['The plumber','There’s a BOWL in the sink.',"There's a bowl"]],{z:92}),
h3:T.who(C.bad,M('worried'),[['It’s still WARM',"And it's still",110],['The bed’s been made','And upstairs',76],['With CORNERS','With corners',110,Y]]),
guess:T.guess('Who’s in the lake house?',[['warn','A burglar','Is it a burglar'],['house','Somebody in the family','Is it somebody from'],['key','Somebody with a KEY','Or is it']]),
c1:T.sheet(C.blue,'The keys',['Key','Who’s got it'],[['1','Maria'],['2','The neighbor'],['3','“B.”']],{marks:[[0,1,'One. Maria'],[1,1,'Two. The'],[2,1,'Three. It',R]]}),
c2:T.cards(C.deep,'One order a week',[['heart','Oatmeal','every week',"There's oatmeal"],['house','Tea. And soup','for ONE',"There's tea"],['cash','An envelope','He’s PAYING for it','And he leaves']]),
c3:T.who(C.blue,M('worried'),[['The wrong folder',"There's a letter",84],['“LAPSED”','Your policy',130],['Burst pipe. Ceiling DOWN','Burst pipe',64,Y]]),
c4:T.sheet(C.deep,'Reminders',['What','How many'],[['The car','3'],['A painting','3'],['The man who keeps the list','0']],{marks:[[0,1,'There are three reminders'],[1,1,'There are three for a'],[2,1,"And there's none",R]]}),
c5:T.talk(C.blue,A('bernard','calm',{arm:'phone'}),[['Mia','How are you, Bernard?','How are'],['Bernard','I’m FINE.',"I'm fine"],['A loon','Ooo-OOOO-ooo.',"And there's a bird"]],{z:104}),
end:T.who(C.bad,A('bernard','worried'),[['SNOW tonight',"It's going",110],['He’s 71',"And he's",130,Y]]),
turn:T.turn(5,'Find the five','Write to <em>him</em> first.','And then,')};
