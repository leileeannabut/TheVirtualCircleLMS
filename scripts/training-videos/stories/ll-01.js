const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'calloway',mood:m,...x}),D=(m,x={})=>({who:'nadia',mood:m,...x});
module.exports={
h1:T.mail(C.bad,'Mr. Dunn','My new truck',[['It caught [FIRE.]',"Mister Dunn's"],['Photo attached. (There’s a fireman in it.)',"There's a photo"]]),
h2:T.who(C.deep,D('worried'),[['This is Nadia','And this is',96],['A lovely SUV','Her SUV',84],['It goes to SLEEP','It goes',96,Y,'pop'],['on the freeway','on the freeway',68]]),
h3:T.who(C.black,D('worried',{arm:'phone'}),[['4 visits',"She's taken",120],['“It’s perfect.”','And four times',92,Y,'pop']]),
guess:T.guess('Which one’s the lemon?',[['warn','The truck','Is it the truck'],['heart','The “perfect” SUV','Is it the SUV'],['q','Neither','Or is it']]),
c1:T.talk(C.blue,V('calm'),[['Mia','One of them’s on FIRE!','One of them'],['Ms. Calloway','Yes.','Yes'],['Ms. Calloway','And THEN what happened?','And then']],{z:72}),
c2:T.who(C.deep,V('calm'),[['Where did he buy it?','Where did',76],['Mia hasn’t asked','Mia hasn',68],['Every state’s DIFFERENT','Every state',76,Y,'pop']]),
c3:T.steps(C.blue,'Back to the dealer',[['June','June'],['July','July'],['September','September'],['November','November']]),
c4:T.who(C.bad,V('worried'),[['A patient man','He was a',88],['11 DAYS late','He was eleven',116,Y,'pop']]),
c5:T.talk(C.black,D('worried',{arm:'phone'}),[['Nadia','Just TELL me.','Just tell'],['Nadia','Will I WIN?','Will I'],['Mia','…','And Mia']],{z:84}),
end:T.who(C.bad,V('calm'),[['She’s taking ONE','Ms Calloway',92],['Not the one with the smoke',"And it isn't",72,Y]]),
turn:T.turn(5,'Find the five','Which <em>car</em> is it?','And then tell')};
