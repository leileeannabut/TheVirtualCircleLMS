const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),H=(m,x={})=>({who:'hattie',mood:m,...x}),V=(m,x={})=>({who:'viggo',mood:m,...x}),O=(m,x={})=>({who:'odalys',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'St. Mary’s School',[['house','A little school','The children are 5',"There's a school"],['mail','A letter','From Bramble Event Rentals',"And there's a letter"],['pay','It’s a BILL','$1,140',"It's a bill"]]),
h2:T.steps(C.deep,'Please pay for:',[['1 dance floor','One dance'],['200 glasses','Two hundred'],['1 CHOCOLATE FOUNTAIN','And a chocolate']]),
h3:T.who(C.bad,M('worried'),[['Mia built it','Mia built',80],['Every light’s GREEN','Every light',80],['Not ONE error','There isn',88,Y]]),
guess:T.guess('Why did the school get it?',[['who','Odalys booked it wrong','Did Odalys'],['link','The connection broke','Did the connection'],['form','It did just what it was told','Or did it']]),
c1:T.cards(C.blue,'Two ways in',[['who','A man with code','Six weeks, and a room','A man can'],['link','A button','It’s been there for 3 years',"Or there's"]]),
c2:T.cards(C.deep,'“Amount”',[['cal','In bookings','The whole price: $900','Here, amount'],['pay','In accounts','What you still owe: $600','There, amount'],['q','Same word','Two meanings',"It's the same"]]),
c3:T.talk(C.blue,V('worried',{arm:'phone'}),[['Viggo','How many big TENTS have we got?','How many'],['Mia','Two.','Two.'],['Viggo','I’ve got 214.',"I've got"]],{z:84}),
c4:T.talk(C.deep,H('happy',{arm:'phone'}),[['Hattie','I’ll text you my PASSWORD!',"I'll text"],['Hattie','It’s my DOG’S name.',"It's my dog"],['Mia','Please don’t.','Please don']],{z:78}),
c5:T.search(C.black,'Find the customer',[['St.','It looked'],['Mary’s',.14]],['Found one!','It found']),
end:T.who(C.bad,O('worried',{arm:'phone'}),[['The booking’s right',"The booking's",76],['The price is right','The price',76],['And it’s gone to a SCHOOL','And the bill',72,Y]]),
turn:T.turn(5,'Find the five','What does <em>green</em> really mean?','And then ask')};
