const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('juniper','happy'),[['Fox Can’t Sleep',"It's about",84,Y,'pop'],['He’s got ONE sock',"He's got",84]]),
h2:T.who(C.deep,A('juniper','worried',{arm:'phone'}),[['Fox mugs',"there's a man",96],['There’s a FOX on it',"on the mug",76],['With ONE SOCK','With one',96,Y,'pop']]),
h3:T.who(C.bad,A('abara','worried'),[['“STOP!”','It says',130],['We can’t send this','And the lawyer',80,Y]]),
guess:T.guess('Why can’t she stop them?',[['form','She never registered it','Did she'],['seed','A fox is only an idea','Is a fox'],['q','The fox isn’t HERS','Or isn']]),
c1:T.talk(C.blue,A('abara','calm',{arm:'phone'}),[['Mia','Can you own a FOX?','Can you own a'],['Mr. Abara','No.','No.'],['Mr. Abara','Can you own THIS one? Somebody can.','Can you own this']],{z:92}),
c2:T.cards(C.deep,'Who’s got the keys?',[['key','Copy it','one key',"One's to copy"],['key','Change it','another key',"One's to change"],['key','Sell it','and another',"One's to sell"]]),
c3:T.who(C.blue,A('abara','calm',{arm:'phone'}),[['PICTURE first','Picture',104,Y,'pop'],['Then the letter','When he',84],['Gone by LUNCH',"it'll all",96]]),
c4:T.talk(C.deep,A('grace','happy',{arm:'phone'}),[['Mia','Her whole life, and then 70 years.',"It's her"],['Grace','WHOSE life, dear?','Whose life'],['Grace','Can Juniper DRAW?','Can Juniper']],{z:76}),
c5:T.sheet(C.blue,'The form',['The box','Who?'],[['Author of the TEXT','Juniper'],['Author of the ARTWORK','…?']],{marks:[[0,1,"That's Juniper"],[1,1,'Author of the artwork',R]]}),
end:T.who(C.bad,A('abara','worried'),[['It’s got a STAMP on it',"The stamp's",76],['He isn’t letting go','And he',84,Y]]),
turn:T.turn(5,'Find the five','Who’s got the <em>keys</em>?','And then,')};
