const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['Blue.',"It's blue",120],['Green.',"It's green",120],['FULL.',"There isn't",130,Y]]),
h2:T.cards(C.deep,'Thursday, 2:00',[['cash','An investor','Waiting for Maria',"There's an investor"],['who','Sam','Waiting for Maria',"And there's a man"]]),
h3:T.steps(C.bad,'Where’s Maria?',[['Not with the investor',"She isn't with the investor"],['Not with Sam',"She isn't with Sam"],['Not on her phone',"And she isn't"]]),
guess:T.guess('Where’s Maria?',[['clock','She forgot','Did she'],['cal','Stuck in a meeting','Is she stuck'],['q','Somewhere that isn’t on it','Or is']]),
c1:T.talk(C.blue,M('happy'),[['Mia','Look! It’s FULL!','Look!'],['Her mother','So’s my HANDBAG.',"So's my"],['Her mother','I can never find anything in it.','I can never']],{z:88}),
c2:T.who(C.deep,M('worried'),[['“Call J.”','Call J.',130],['WHICH J?','Which J',120,Y],['(One’s a dog)',"One's a",84]]),
c3:T.talk(C.blue,A('grace','calm',{arm:'phone'}),[['Grace','Get a JAR, dear.','Get a jar'],['Mia','There’s RICE everywhere!','The rice'],['Grace','Put the EGGS in first.','Put the']],{z:92}),
c4:T.cards(C.deep,'Two yeses',[['phone','Maria','Yes! (In a lift)','Maria said'],['cal','Mia','Yes! (On Monday)','Mia had']]),
c5:T.who(C.blue,M('worried'),[['Ping. Ping. Ping.','Ping.',92],['Only ever THURSDAYS',"It's only",80,Y]]),
end:T.who(C.bad,M('worried',{arm:'phone'}),[['The 3rd Thursday',"It's the third",92],['He looks at his WATCH',"The investor's",76,Y]]),
turn:T.turn(5,'Find the five','What happens on <em>Thursdays</em>?','And then ask')};
