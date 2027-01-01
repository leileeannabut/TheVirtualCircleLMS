const {T,C,N,Y,P,G,R}=require('./kit.js');const p=(w)=>(m,x={})=>({who:w,mood:m,...x}),M=p('mia'),O=p('penny'),F=p('fayeh'),J=p('judgemoon'),E=p('grace');
module.exports={
h1:T.who(C.blue,O('happy'),[['This is Penny','This is',92],['She’s 11',"She's eleven",92,Y],['Her bus was hit','Her school',72]]),
h2:T.cards(C.deep,'$60,000 for Penny',[['who','Her mother','','Her mother','Yes','','Her mother says'],['form','The insurer','','The insurance','Yes','','The insurance says'],['law','Everybody else','','Everybody','Yes','','Everybody says']]),
h3:T.talk(C.bad,J('calm'),[['Judge Moon','What would you buy?','What would'],['Penny','A HORSE.','A horse'],['Judge Moon','No. Not like this.','And he says']],{z:76}),
guess:T.guess('What’s wrong?',[['cash','It isn’t enough',"Isn't it"],['star','It’s the horse','Is it the'],['form','It’s in the 40 pages','Or is there']]),
c1:T.talk(C.blue,F('worried'),[['Faye','I’m her MOTHER.',"I'm her"],['Dana','But you can’t say yes for her.','But you'],['Dana','Not by yourself.','Not by']],{z:72}),
c2:T.talk(C.deep,J('calm'),[['Judge Moon','And you, Kevin?','And you'],['Kevin, 18','A BOAT.','A boat'],['Judge Moon','Hmm.','Hmm']],{z:84}),
c3:T.talk(C.black,E('calm'),[['Mia','What’s wrong with a horse?',"What's wrong"],['Grace','Nothing.','Nothing'],['Grace','How old’s Penny in SEVEN years?','How old']],{z:70}),
c4:T.talk(C.blue,M('calm'),[['A father','What’s Penny getting?',"What's Penny"],['','I can’t talk about that.',"I can't"],['','But we can go through YOURS.','But we can']],{z:72}),
c5:T.talk(C.deep,F('worried'),[['Faye','He said NO. And nobody called me!','He said'],['Faye','That was two DAYS ago.','That was'],['Faye','Did we LOSE?','Did we']],{z:72}),
end:T.who(C.bad,M('worried'),[['Everybody read the NUMBER','Everybody',76],['What ELSE was on page 31?','But what else',80,Y]]),
turn:T.turn(5,'Find the five','What about the <em>horse</em>?','And then ask')};
