const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),B=W('bram'),S=W('sveta'),K=W('coco'),L=W('mrlund');
module.exports={
h1:T.talk(C.blue,K('worried',{arm:'phone'}),[['Coco','It’s broken.',"It's broken"],['Sveta','It works for me!','Sveta tries']],{z:76}),
h2:T.cards(C.deep,'Who’s tried it?',[['phone','Bram','','Bram tries','It works',G,'It works'],['house','Mr. Lund','','Mister Lund','It works',G,'with a coffee']]),
h3:T.talk(C.bad,K('worried',{arm:'phone'}),[['Coco','It’s BROKEN.',"It's broken"]],{z:96,head:['The next night','And the next night',80,Y]}),
guess:T.guess('Who’s right?',[['no','She’s pressing the wrong thing','Is Coco'],['phone','It’s her phone','Is it her phone'],['q','Something’s different','Or is something']]),
c1:T.talk(C.blue,K('worried'),[['Coco','I told her THREE times!','I told her'],['Mia','What did you press?','What did you'],['Coco','Nobody’s asked me that.',"Nobody's"]],{z:72}),
c2:T.sheet(C.deep,'Who’s tried it?',['Who','What','When','Works?'],[['Sveta','Laptop','?','Yes'],['Bram','Old phone','?','Yes'],['Mr. Lund','Tablet','?','Yes'],['Coco','iPhone','?','NO']],{marks:[[0,2,"And there's a gap",Y],[1,2,"And there's a gap",Y],[2,2,"And there's a gap",Y],[3,2,"And there's a gap",Y]]}),
c3:T.who(C.blue,S('happy'),[['The page TALKS to you','The page talks',88,Y],['You’ve just never heard it',"You've just",70],['One line. It looks FINE',"And there's one",70]]),
c4:T.talk(C.deep,B('worried'),[['Bram','It’s only the calendar.',"It's only"],['Mia','Nine orders a NIGHT.','Nine orders'],['Mia','They went to the supermarket.','They went']],{z:70}),
c5:T.talk(C.black,S('happy'),[['Sveta','It’s fixed! Can we close it?',"It's fixed"],['Mia','But it ALWAYS works at ten past four.','But it always']],{z:72}),
end:T.who(C.bad,K('worried',{arm:'phone'}),[['4 say it works','Four people',88],['1 says it doesn’t','One says',88],['All telling the TRUTH',"And they're all",84,Y]]),
turn:T.turn(5,'Find the five','What’s <em>different</em> about Coco?','And then ask')};
