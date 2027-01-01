const {T,C,N,Y,P,G,R}=require('./kit.js');const K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.cards(C.blue,'A year later',[['law','A case','In a real court',"there's a case"],['folder','The papers','From the company',"And the company's"],['file','4,112 pages','In one file','Four thousand']]),
h2:T.cards(C.deep,'“That’s everything”',[['heart','A picnic','318 pages',"There's a picnic"],['file','Soup','A recipe',"There's a recipe"],['mail','Page 2,208','One little email','And on page']]),
h3:T.talk(C.bad,K('chipperfield','happy'),[['Mr. Chipperfield','Ha! YES.','Ha'],['Mr. Chipperfield','And get a CARD.','And get'],['','That’s all.',"And that's all"]],{z:92}),
guess:T.guess('Where’s the question?',[['no','It was deleted','Was it deleted'],['folder','It’s in the box. We missed it','Is it in'],['lock','Somebody’s keeping it back','Or is somebody']]),
c1:T.talk(C.blue,K('lockhart','calm'),[['Ms. Lockhart','It’s all in ONE file.',"They've sent"],['Ms. Lockhart','Some of it’s upside down.','And some'],['Ms. Lockhart','The soup’s quite GOOD.',"The soup's"]],{z:80}),
c2:T.talk(C.deep,K('cordelia','worried',{arm:'phone'}),[['Cordelia','I was a MERMAID.','I was a'],['Cordelia','Do I put that?','Do I'],['Mia','When did these COME?','And when']],{z:84}),
c3:T.talk(C.black,K('chipperfield','worried'),[['Mr. Chipperfield','I don’t recall the question.',"I don't"],['Mr. Chipperfield','I recall the CARD.','I recall']],{z:82}),
c4:T.talk(C.blue,K('cordelia','worried',{arm:'phone'}),[['Cordelia','They’ve said $25,000.',"They've said"],['Cordelia','Should I be GRATEFUL?','Should I'],['Mia','Have you got a pencil?','Have you']],{z:80}),
c5:T.cards(C.deep,'The other file',[['form','A list','It came with the box',"There's a list"],['moon','Very dull','Nobody’s read it',"It's very"],['q','Number 14','A bit ODD','And number']]),
end:T.cards(C.bad,'',[['cal','Friday','They sit down','They sit'],['talk','An answer','“Ha! Yes.”',"And there's an answer"],['q','A question','Nobody knows','And nobody']]),
turn:T.turn(5,'Find the five','Yes to <em>WHAT?</em>','And then ask')};
