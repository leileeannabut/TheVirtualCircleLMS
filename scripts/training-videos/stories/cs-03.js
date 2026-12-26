const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),L=(m,x={})=>({who:'leona',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['A perfect week',"It's a perfect",92],['100%',"The score's",170,Y,'pop'],['With a party hat','Mia puts',68]]),
h2:T.who(C.deep,L('calm'),[['Leona reads it','She sends',84],['She doesn’t SMILE','And Leona',84,Y]]),
h3:T.talk(C.bad,L('worried'),[['Leona','Who ISN’T in there?','Who isn'],['Leona','Somebody’s been waiting for 3 days.',"Somebody's"]],{z:82}),
guess:T.guess('Why doesn’t the number know?',[['warn','Somebody took out a score','Did somebody'],['heart','He’s too polite','Is he'],['q','Nobody asked him','Or did']]),
c1:T.talk(C.blue,M('worried'),[['Everybody','What does the red light mean?','What does'],['Mia','That’s NINE times.',"That's nine"],['Mia','I’m helping one person, nine times.',"I'm helping"]],{z:72}),
c2:T.talk(C.deep,M('worried'),[['Her mother','Is it blinking, or isn’t it?','Is it'],['Her mother','And where’s the PLUG?','And where']],{z:88}),
c3:T.talk(C.blue,L('calm'),[['Leona','How many PEOPLE is that?','How many'],['Mia','…Five.','Five'],['Leona','Out of 42.','Out of']],{z:86}),
c4:T.who(C.deep,L('happy'),[['4 pages, 1 pie chart',"It's four",76],['She’s in an elevator',"Leona's in",72],['“I got to line FIVE.”','I got',84,Y]]),
c5:T.talk(C.blue,M('happy'),[['Her cousin','You answer emails, don’t you?','You answer'],['Mia','No.','No'],['Mia','I look after your CUSTOMERS.','I look']],{z:76}),
end:T.who(C.bad,M('worried'),[['37 said nothing','There are',92],['One’s sitting by the phone','One of',68,Y]]),
turn:T.turn(5,'Find the last','When do they send the <em>stars</em>?','And then ask')};
