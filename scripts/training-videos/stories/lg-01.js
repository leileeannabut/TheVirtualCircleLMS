const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'tomc',mood:m,...x});
module.exports={
h1:T.who(C.blue,A('calm'),[['This is Tom','This is',110],['4 vans',"He's got four",130],['2 don’t go OUT','Two of them',84,Y]]),
h2:T.steps(C.deep,'“Just ONE more good one”',[['40 desks','Forty desks'],['Somebody nice','Somebody nice'],['Close by','Close by']]),
h3:T.who(C.bad,A('worried'),[['2 YEARS of looking',"He's been",80],['Mia: 1 week','And Mia',100,Y]]),
guess:T.guess('Where’s she been?',[['house','She’s just moved here','Has she only'],['lock','She’s been hiding','Has she been hiding'],['q','Right there, all the time','Or has']]),
c1:T.talk(C.blue,A('happy',{arm:'phone'}),[['Tom','Anybody with a FLOOR!','Anybody'],['Mia','Who’s your FAVORITE?',"Who's your"],['Tom','Oh. That’s JEAN.','Oh, says']],{z:90}),
c2:T.who(C.deep,M('happy'),[['“We’ve MOVED!”',"We've moved",92],['A cake. Boxes.',"There's a cake",84],['A FOOTPRINT?',"And there's a foot",92,Y]]),
c3:T.talk(C.blue,A('happy',{arm:'phone'}),[['Tom','500 names, for $40!','Five hundred'],['Mia','The third one’s a CAT.','The third']],{z:100}),
c4:T.steps(C.deep,'Three yeses',[['Does it fit?','Does it fit'],['Does it need him?','Does it need'],['Who’s Jean?',"And who's"]]),
c5:T.mail(C.blue,'Mia','For JEAN, on Elm Street',[['[Would you like a cleaner?]','Would you'],['(She’s his FAVORITE customer!)',"That's his"]]),
end:T.who(C.bad,A('worried'),[['By the end of June','If nothing',80],['2 people lose their jobs',"he's got",60,Y]]),
turn:T.turn(5,'Find the five','Does anybody <em>write</em> to you?','And then ask')};
