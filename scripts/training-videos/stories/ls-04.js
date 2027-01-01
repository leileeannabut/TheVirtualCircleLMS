const {T,C,N,Y,P,G,R}=require('./kit.js');const p=(w)=>(m,x={})=>({who:w,mood:m,...x}),M=p('mia'),F=p('frankie'),O=p('moses'),E=p('edith'),A=p('yara');
module.exports={
h1:T.who(C.blue,O('happy'),[['9 broken things','Nine things',80],['Mia’s checklist','So Mia',80],['Moses tries it','And Moses',80,Y]]),
h2:T.sheet(C.deep,'The test',['Day','Jobs','Broken'],[['Tuesday 1','2','0'],['Tuesday 2','2','0'],['Tuesday 3','2','0'],['Tuesday 4','2','0']],{marks:[[0,2,'nothing breaks',G],[1,2,'The second',G],[2,2,'Four perfect',G],[3,2,'Tuesdays!',G]]}),
h3:T.who(C.bad,M('worried'),[['Everybody uses it','So everybody',76],['11 BROKEN','And in July',124,Y]]),
guess:T.guess('What went wrong?',[['who','The others didn’t use it','Did the other'],['form','It’s a bad checklist','Is it a bad'],['cal','Tuesday isn’t like the other days','Or is Tuesday']]),
c1:T.cards(C.black,'Which idea?',[['bolt','A machine','From Germany','Frankie wants'],['cash','$60,000','A small house',"It's the price"],['form','A pen','“Write it on the door”',"Yara's got"]]),
c2:T.talk(C.blue,E('happy'),[['The sign','BE CAREFUL!',"There's a sign"],['Edith','My microwave doesn’t ASK me.','My microwave'],['Edith','It just won’t START.','It just']],{z:74}),
c3:T.talk(C.deep,O('happy'),[['Moses','On a Tuesday, we stop for lunch.','On a Tuesday'],['Moses','We SING!','We sing'],['Moses','Nobody sings on a SATURDAY.','Nobody sings']],{z:70}),
c4:T.who(C.blue,M('worried'),[['8 jobs. Nothing broke','Eight jobs',72],['It’s perfect!',"It's perfect",80],['Or is it just LUCK?','How often',80,Y]]),
c5:T.talk(C.deep,A('calm'),[['Yara','Who wrote this?','Who wrote'],['Mia','I did.','I did'],['Yara','Have you ever been in a TRUCK?','Have you']],{z:80}),
end:T.who(C.bad,O('worried'),[['It worked on Tuesday','It worked',76],['And on SATURDAY?','And on Saturday',84,Y]]),
turn:T.turn(5,'Find the five','What’s a <em>Saturday</em> like?','And then ask')};
