const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.steps(C.blue,'A bench',[['Opposite a school',"There's a bench"],['Every TUESDAY','Every Tuesday'],['A blue bag',"He's got"]]),
h2:T.big(C.deep,[['2:45','The bell',120],['200 children','Two hundred',110],['He looks at ONE','He only',130,Y,'pop']]),
h3:T.who(C.bad,A('neil','worried',{arm:'phone'}),[['Not a WORD','He never',110],['Until he’s on the bus','He watches',72],['And then he goes','And then he',84,Y]]),
guess:T.guess('Who’s on the bench?',[['warn','Somebody dangerous','Is he dangerous'],['clock','He’s waiting for a bus','Is he waiting'],['q','He was told to STAY AWAY','Or has']]),
c1:T.talk(C.blue,A('neil','worried',{arm:'phone'}),[['Mia','What did he DO?','What did'],['Neil','He LOOKS at him.','He looks'],['Neil','And he waves at the BUS.','And then']],{z:86}),
c2:T.talk(C.deep,A('grace','calm',{arm:'phone'}),[['A caller','I’ve got RIGHTS!',"I've got"],['Grace','It’s a funny thing…',"It's a funny"],['Grace','…to love somebody, and need PERMISSION.','To love']],{z:86}),
c3:T.cards(C.blue,'One baby',[['heart','A mother','9 years of waiting',"There's a mother"],['heart','A father','9 years of waiting','and a father'],['seed','Pam','She’s having their baby','Pam.']]),
c4:T.talk(C.deep,A('neil','calm',{arm:'phone'}),[['Neil','She DIED.','She died'],['Neil','There was her DAD.','There was'],['Neil','I asked him to stop COMING.','I asked']],{z:104}),
c5:T.who(C.blue,M('worried'),[['It’s RED',"It's red",120],['It’s got a WHEEL',"It's got",96],['Has anybody asked ELI?','Has anybody',72,Y]]),
end:T.who(C.bad,A('neil','worried'),[['Today: Thursday',"It's Thursday",84],['TUESDAY…','On Tuesday',120,Y]]),
turn:T.turn(5,'Find the five','Sit down <em>next</em> to him.','And then,')};
