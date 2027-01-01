const {T,C,N,Y,P,G,R}=require('./kit.js');const p=(w)=>(m,x={})=>({who:w,mood:m,...x}),M=p('mia'),F=p('frankie'),O=p('moses'),E=p('edith'),A=p('yara');
module.exports={
h1:T.who(C.blue,F('happy'),[['The new poster',"There's a poster",72],['96% RIGHT!','Ninety-six percent',120,Y],['And it’s true',"And it's true",72]]),
h2:T.sheet(C.deep,'Five steps in every move',['Step','Right'],[['The price','96%'],['The details','96%'],['The truck’s on time','96%'],['Nothing’s broken','96%'],['The bill','96%']],{marks:[[0,1,'Every one',Y],[1,1,'of them',Y],[2,1,'goes right',Y],[3,1,'times in',Y],[4,1,'a hundred',Y]]}),
h3:T.who(C.bad,F('worried'),[['A pile of letters',"And there's a pile",80],['1 in 5 is FURIOUS','Nearly one',88,Y]]),
guess:T.guess('How can both be true?',[['table','Mia counted it wrong','Did Mia'],['talk','People always complain','Do some'],['link','Right at every step, wrong by the end','Or is it']]),
c1:T.talk(C.blue,F('worried'),[['Frankie','It’s the NEW GUYS.',"It's the new"],['Frankie','They don’t care.','They don'],['Mia','They started on THURSDAY.','But the new']],{z:76}),
c2:T.mail(C.deep,'Mr. Bloom','My mother’s lamp',[['You paid for it in two days. Thank you.','They paid'],['I’m not angry about the lamp.','He isn'],['[Nobody TOLD me.]','Nobody told','Nobody told']]),
c3:T.cards(C.black,'How many got broken?',[['who','Moses: 3','“A scratch isn’t broken”','Three, says'],['who','Edith: 14','“It is if it’s my table”','Fourteen, says'],['q','Same month?','Same sheets',"It's the same"]]),
c4:T.talk(C.blue,F('happy'),[['Frankie','I’ve ordered 400 new BOXES!',"I've ordered"],['Mia','Can it wait a day?','Can it'],['Mia','First the scale. Then the diet.','You stand']],{z:72}),
c5:T.sheet(C.deep,'Look along, not down',['Family','Price','Details','Truck','Boxes','Bill'],[['Row 14','✓','✓','late','✓','✓'],['Row 19','✓','✓','✓','broken','✓'],['Row 23','✓','✓','✓','✓','wrong']],{marks:[[0,3,'And then she',R],[1,4,'along a',R],[2,5,"And a row's",R]]}),
end:T.who(C.bad,F('worried'),[['Every step’s right',"Every step's",84],['So who are all these PEOPLE?','So who',80,Y]]),
turn:T.turn(5,'Find the five','How did the <em>customer</em> do?','And then ask')};
