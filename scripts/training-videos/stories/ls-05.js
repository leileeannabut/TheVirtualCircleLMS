const {T,C,N,Y,P,G,R}=require('./kit.js');const p=(w)=>(m,x={})=>({who:w,mood:m,...x}),M=p('mia'),F=p('frankie'),O=p('moses'),E=p('edith'),A=p('yara');
module.exports={
h1:T.who(C.blue,F('worried'),[['A bad week?',"It's a bad",72],['He SHOUTS','so Frankie',96],['And it gets better!','And the next',76,Y]]),
h2:T.who(C.deep,F('happy'),[['A good week?',"It's a good",72],['He buys PIZZA','so he buys',96],['And it gets worse','And the next',76,Y]]),
h3:T.sheet(C.bad,'Frankie’s chart',['This week','Frankie','Next week'],[['7','Shouts','3'],['2','Pizza','6'],['6','Shouts','3'],['5','Shouts','1']],{marks:[[0,2,"He's got it on",G],[1,2,'chart',R],[2,2,'in writing',G],[3,2,'And everybody',G]]}),
guess:T.guess('Does shouting work?',[['talk','People work harder','Do people'],['clock','It’d get better anyway','Would it have'],['heart','It’s the pizza','Or is there']]),
c1:T.talk(C.blue,O('calm'),[['Mia','What did you do differently?','What did'],['Moses','Nothing.','Nothing'],['Moses','I went for a WALK.','I went']],{z:84}),
c2:T.talk(C.deep,E('happy'),[['Edith','Twenty minutes.','My drive'],['Edith','24, if there’s a school bus.','Or twenty'],['Mia','Do you call the POLICE?','You don']],{z:76}),
c3:T.sheet(C.black,'Things that went wrong',['Week','How many','The top line'],[['Two weeks ago','4','10'],['Last week','11','10']],{marks:[[1,1,"it's eleven",R],[1,2,"It's over",Y]]}),
c4:T.who(C.blue,M('happy'),[['Home for Christmas',"Mia's going",76],['Who’ll look at it?',"So who'll",76],['“Everybody” isn’t a NAME','Everybody isn',72,Y]]),
c5:T.talk(C.deep,F('happy'),[['Frankie','How much have we SAVED?','How much'],['Mia','The big number?','Do you want'],['Mia','Or the TRUE one?','or the true']],{z:80}),
end:T.who(C.bad,F('worried'),[['He shouts. It gets better','He shouts',72],['What if he’d just DANCED?','But what if',84,Y]]),
turn:T.turn(5,'Find the five','Would it have happened <em>anyway</em>?','And then ask')};
