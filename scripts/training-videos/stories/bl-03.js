const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),O=(m,x={})=>({who:'cosmo',mood:m,...x}),L=(m,x={})=>({who:'slade',mood:m,...x});
module.exports={
h1:T.who(C.blue,O('happy'),[['Moon Scoops','Cosmo had',100],['A machine called GLORIA','And it had',80,Y,'pop'],['CLOSED','And in September',110,R]]),
h2:T.big(C.deep,[['$31,500','The company owed',220,Y,'pop'],['Nothing left',"And there's nothing",110],['(some sprinkles)','There are some',70]]),
h3:T.who(C.bad,O('worried'),[['A LETTER',"And then there's",110],['To COSMO. At home.',"It's to Cosmo",76],['They want the PIANO','And they want',82,Y]]),
guess:T.guess('Why the piano?',[['cash','He’s hidden some money','Has he hidden'],['house','It was never a real company','Was the company'],['q','He PROMISED it','Or did he']]),
c1:T.talk(C.blue,O('worried',{arm:'phone'}),[['Mia','WHO’S in the contract?',"Who's in"],['Cosmo','Frostline…','Frostline'],['Cosmo','…and Moon Scoops LLC.','And Moon Scoops']],{z:68}),
c2:T.files(C.deep,'Which one?',[['Lease.docx','There are four'],['Lease_FINAL.docx',"There's one called final."],['Lease_FINAL_final_2.docx',"There's one called final, final"],['photo (thumb).jpg',"And there's a photo",'pic']]),
c3:T.talk(C.blue,L('happy'),[['Mr. Slade','Here, here, and HERE!','Here, here'],['Cosmo','Hang on, I’ve got PISTACHIO.','And Cosmo']],{z:74}),
c4:T.mail(C.deep,'Frostline Equipment','Dear Mr. Ricci,',[['“[YOU] owe us $31,500.”','You owe','You owe'],['It went to his HOME.','And it went']]),
c5:T.who(C.blue,O('calm'),[['A SHOEBOX',"There's a shoebox",104],['Who PAID for Gloria?','Who paid',76],['The SHOP did','The shop did',92,Y]]),
end:T.who(C.bad,O('worried'),[['His GRANDMOTHER’S','It was his',80],['He plays when he’s FRIGHTENED','He plays it',70],['All WEEK',"And he's been",110,Y]]),
turn:T.turn(5,'Find the five','Look at the very <em>last page</em>','And then look')};
