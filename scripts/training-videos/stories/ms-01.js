const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),O=(m,x={})=>({who:'leo',mood:m,...x});
module.exports={
h1:T.who(C.blue,O('happy'),[['This is Leo','This is Leo',110],['The best baker in town',"He's the best",72],['They stand in the RAIN','People stand',66,Y]]),
h2:T.who(C.bad,O('worried'),[['Since the crash…','And since',84],['he BURNS it','he burns',120,Y,'pop'],['nearly every day','Nearly every',76]]),
h3:T.talk(C.deep,O('worried'),[['Leo','It’s the OVEN.',"It's the oven"],['','(He’s looking at his shoes.)',"But he's"]],{z:78}),
h4:T.who(C.black,M('worried'),[['412 pages','There are four',120],['1 sentence',"It's one sentence",100,Y,'pop']]),
guess:T.guess('Why does he burn the bread?',[['moon','He’s tired','Is he tired'],['heart','It’s his neck','Is it his'],['q','He doesn’t know','Or doesn']]),
c1:T.talk(C.blue,D('worried'),[['Dana','I can’t read 400 pages.',"I can't"],['Dana','Can you make it into FIVE?','Can you']],{z:74}),
c2:T.mail(C.deep,'Police report','4:20 AM',[['Driver of van seemed confused.','He seemed'],['[Asked THREE TIMES about his bread.]','He asked']]),
c3:T.talk(C.blue,A('happy'),[['The summary','PT, 24 visits.','Physical therapy'],['','It’s so NEAT.',"It's so"],['Grace','So is an empty room.','So is']],{z:70}),
c4:T.steps(C.black,'10:50 PM',[['Visit 5: neck','Visit five'],['Visit 6: neck','Visit six'],['Visit 7: neck','Visit seven']]),
c5:T.who(C.blue,O('happy'),[['His bills',"He's brought",96],['in a FLOUR bag',"They're in",84,Y,'pop'],['A-choo!','When he opens',80]]),
end:T.talk(C.black,M('worried'),[['','Fine.','Fine'],['','Visit EIGHT.','Visit eight']],{z:92}),
turn:T.turn(5,'Find the five','What did he say on <em>visit 9</em>?','And then ask')};
