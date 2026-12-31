const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),D=(m,x={})=>({who:'dana',mood:m,...x}),A=(m,x={})=>({who:'grace',mood:m,...x}),X=(m,x={})=>({who:'lisa',mood:m,...x});
module.exports={
h1:T.who(C.deep,A('worried'),[['Six boxes','Six boxes',120],['Five names','Five names',80],['One with no name','And one box',90,Y,'pop']],{tag:'Monday, 9:00 AM'}),
h2:T.mail(C.blue,'Abel','Dana,',[['These are good people.','These are'],['[Please call them.]','Please call',1]]),
h3:T.who(C.black,X('worried'),[['Lisa Grant','Lisa Grant',100],['“Mesh placed.”','Mesh placed',120,Y,'pop']]),
h4:T.talk(C.bad,M('worried',{arm:'phone'}),[['','Which mesh?','Which mesh'],['Hospital','Sorry…','sorry'],['Hospital','We have no implant log.','We have no']]),
guess:T.guess('Where’s the proof?',[['no','Thrown away','Was it'],['house','At Lisa’s house','Is it at'],['folder','The hospital has it','Or does']]),
c1:T.cards(P,'A mass tort',[['seed','One product','','One product'],['who','Thousands of people','','Thousands'],['folder','A case for each','','And each']]),
c2:T.cards(C.deep,'“It was probably a Bard”',[['talk','Her words','“per client”','Write it'],['q','Not confirmed','','Not conf'],['lens','Find the record','','Then find']]),
c3:T.cards(P,'One little sticker',[['house','The maker','','The maker'],['file','The product','','The product'],['key','The lot number','','The lot']]),
ask:T.chat(C.blue,'Ask again',[['','Implant record?','Implant record'],['','Device record?','Device record'],['','Prosthesis log?','Prosthesis log']],{z:68}),
reveal:T.talk(C.win,M('happy',{arm:'phone'}),[['Hospital','Oh, the PROSTHESIS log!','Oh, the'],['Hospital','Yes, we’ve got that!','Yes, we']],{z:64}),
sticker:T.big(C.win,[['Page 1','Page one',90],['March 21, 2019','March the',110],['One sticker','One sticker',170,Y,'pop']]),
c4:T.steps(C.bad,'A letter, with a deadline',[['Calendar first','Calendar first'],['Fix it second','Fix it']]),
c5:T.talk(C.deep,X('calm',{arm:'phone'}),[['Lisa','Is it soon?','Is it soon'],['','I don’t know, and I won’t guess.',"I don't"],['','But I’ll call you on the 30th.',"But I'll"]]),
turn:T.turn(5,'Find the five','What <em>else</em> could it be called?','And next')};
