const {T,C,N,Y,P,G,R}=require('./kit.js');const p=(w)=>(m,x={})=>({who:w,mood:m,...x}),M=p('mia'),F=p('frankie'),O=p('moses'),E=p('edith'),A=p('yara');
module.exports={
h1:T.who(C.blue,E('calm',{arm:'phone'}),[['She wants a price','She asks',84],['It takes NINE DAYS','And it takes',88,Y]]),
h2:T.sheet(C.deep,'How much work is it?',['Step','Who','Minutes'],[['Copy the form','Edith','4'],['Work out the hours','Moses','9'],['Type it','Edith','5'],['Check it, send it','','1']],{marks:[[0,2,'Four minutes',Y],[1,2,'nine minutes',Y],[2,2,'five minutes',Y],[3,2,'and one',Y]]}),
h3:T.who(C.bad,F('worried'),[['Nobody’s lazy',"Nobody's lazy",80],['Everybody’s busy',"Everybody's busy",80],['And she’s GONE',"And she's gone",92,Y]]),
guess:T.guess('Where do the nine days go?',[['who','Somebody’s slow','Is somebody'],['form','Too many quotes','Have they got'],['clock','It’s sitting there, waiting','Or is it']]),
c1:T.talk(C.blue,E('happy'),[['Edith','We type it TWICE.','Every quote'],['Mia','Who asked for that?','Who asked'],['Edith','Nobody. It’s just what we DO.','Nobody']],{z:76}),
c2:T.talk(C.deep,O('happy'),[['Moses','In, I look, out.','It comes in'],['Moses','EASY!','Easy'],['','What PRINTER?','Nobody said']],{z:88}),
c3:T.cards(C.black,'Eight kinds of waste',[['clock','Waiting','For a person, or a yes',"There's waiting"],['type','Extra work','Typed twice',"There's typing"],['file','A pile','Nobody’s opened it',"And there's a pile"]]),
c4:T.cards(C.blue,'Two clocks',[['clock','19 minutes','Somebody’s working on it','One says'],['cal','9 days','She’s waiting','The other one']]),
c5:T.talk(C.deep,F('happy'),[['Frankie','I check EVERY quote.','I check'],['Mia','How often do you change one?','How often'],['Frankie','…','And he opens']],{z:80}),
end:T.who(C.bad,M('worried'),[['Four days. Found them','Four of',76],['Where are the other FIVE?','But where',84,Y]]),
turn:T.turn(5,'Find the five','What’s it <em>waiting</em> for?','And then ask')};
