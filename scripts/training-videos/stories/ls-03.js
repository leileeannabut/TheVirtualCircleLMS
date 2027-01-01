const {T,C,N,Y,P,G,R}=require('./kit.js');const p=(w)=>(m,x={})=>({who:w,mood:m,...x}),M=p('mia'),F=p('frankie'),O=p('moses'),E=p('edith'),A=p('yara');
module.exports={
h1:T.who(C.blue,A('worried'),[['18 late trucks','Eighteen trucks',88],['ONE name',"There's a name",88],['Yara',"It's Yara",110,Y]]),
h2:T.steps(C.deep,'But Yara…',[['Is never late',"But Yara's"],['Is at the yard at six',"She's at"],['Brings her own coffee','She brings']]),
h3:T.talk(C.bad,A('worried'),[['Yara','So it’s ME.',"So it's me"],['Everybody','…','And nobody']],{z:104}),
guess:T.guess('How can it be her?',[['lock','She’s covering something up','Is she'],['house','It’s the rain','Is it the rain'],['cal','She’s got more than her share','Or has she']]),
c1:T.sheet(C.black,'40 things went wrong in May',['What','How many'],[['Late trucks','18'],['Broken things','9'],['Wrong bills','7'],['Wrong prices','4'],['Wrong details','2']],{marks:[[0,1,'Eighteen of',Y],[0,0,"So that's",Y]]}),
c2:T.talk(C.blue,E('calm'),[['Mia','Six bones on a fish.','Mia draws'],['Mia','People are only ONE of them.','People are'],['Edith','The form’s funny.',"The form's"]],{z:76}),
c3:T.talk(C.deep,E('happy'),[['Mia','WHY was it late?','Why was'],['Edith','It was her 4th job.','It was her'],['Mia','WHY did she have four?','Why did']],{z:80}),
c4:T.who(C.blue,M('happy'),[['12 of 18 on wet days!','Twelve of',72],['It’s the RAIN!',"It's the rain",92],['No. It’s just OREGON','No. It',72,Y]]),
c5:T.talk(C.deep,F('happy'),[['Frankie','Let’s buy a new SYSTEM!',"Let's buy"],['Mia','Can we turn it off for two weeks first?','Can we']],{z:80}),
end:T.who(C.bad,A('calm'),[['She’s never late',"Yara's never",84],['So who’s writing her NAME?','And somebody',80,Y]]),
turn:T.turn(5,'Find the five','Who’s filling in the <em>box</em>?','And then ask')};
