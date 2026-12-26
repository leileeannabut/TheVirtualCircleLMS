const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'selma',mood:m,...x}),O=(m,x={})=>({who:'milo',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('happy'),[['This is Selma','This is',100],['She’s moved house',"She's moved",80],['She’s TOLD them',"And she's",84,Y]]),
h2:T.who(C.deep,M('happy'),[['The new address','Mia changes',84],['Changed the same day','the same day',72],['With a picture',"She's got",84,Y]]),
h3:T.who(C.bad,V('worried'),[['One red apron','And Selma',88],['To the OLD house','It goes',88,Y,'pop'],['Where her ex lives','Her husband',72]]),
guess:T.guess('Why the old house?',[['form','An old label','Did the warehouse'],['who','Selma’s habit','Did Selma'],['q','Only changed in one place','Or did']]),
c1:T.steps(C.blue,'Four rooms',[['The things','The things'],['The people','The people'],['What they bought','What they'],['The discounts','And the discounts']]),
c2:T.who(C.deep,M('worried'),[['PUBLISH',"There's a big",110,G],['$6.80','Six dollars',110],['It’s $68!',"It's sixty",110,Y,'pop']]),
c3:T.talk(C.blue,O('calm'),[['Mia','Organic! Handmade! For ever!','Organic'],['Milo','Is it?','Is it'],['Milo','ANY of that?','Any of']],{z:82}),
c4:T.talk(C.deep,O('happy'),[['The computer','It’s on its way!',"It's on"],['Milo','That’s my TABLE.',"That's my"]],{z:96}),
c5:T.talk(C.black,V('worried',{arm:'phone'}),[['Selma','He’s opened it. He’s WEARING it.',"He's opened"],['Selma','And he looks GOOD in it.','And the worst']],{z:84}),
end:T.who(C.bad,O('calm'),[['Parcel number 3',"There's a third",88],['Being packed NOW',"Milo's packing",84,Y,'pop']]),
turn:T.turn(5,'Find the five','Which <em>room</em> did she forget?','And then ask')};
