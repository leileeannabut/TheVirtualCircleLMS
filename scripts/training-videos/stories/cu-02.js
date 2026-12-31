const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.steps(C.blue,'3 weeks',[['Never late',"Mia's never late"],['Never wrong',"She's never wrong"],['Smiles, ALL the time','She smiles']]),
h2:T.talk(C.deep,A('barlow','calm',{arm:'phone'}),[['Friday','(He forgets to hang UP.)','On Friday'],['Mr. Barlow','She’s very GOOD.',"She's very good"]],{z:92}),
h3:T.talk(C.bad,A('barlow','worried',{arm:'phone'}),[['Mr. Barlow','But I think she HATES it here.','But I think'],['Mr. Barlow','I think she’s going to LEAVE.',"I think she's"],['Mia','(She LOVES it!)',"Mia's got"]],{z:80}),
guess:T.guess('Why does he think that?',[['warn','Her work','Is something'],['who','He wants somebody else','Does he'],['q','He’s never SEEN her smile','Or has']]),
c1:T.who(C.blue,A('joyb','calm'),[['No door. No kettle',"He doesn't",80],['A little square','He gets',92],['“What’s IN it?”','So what',92,Y]]),
c2:T.talk(C.deep,A('joyb','happy',{arm:'phone'}),[['Joy','I can see up your NOSE.','I can see'],['Joy','There’s WASHING on the door.',"And there's washing"],['Mia','…4 cookbooks.',"So it's four"]],{z:88}),
c3:T.talk(C.blue,M('worried'),[['Mia','Sorry to bother you! Sorry!!','Sorry to bother'],['Joy','What did you DO?','What did'],['Mia','…I finished it EARLY.','I finished']],{z:86}),
c4:T.talk(C.deep,A('barlow','happy',{arm:'phone'}),[['Mr. Barlow','Let’s meet the Hendersons at 4!',"Let's meet"],['Mia','(They’re in SPAIN.)','Mia knows'],['Mia','(…)',"She doesn't"]],{z:84}),
c5:T.talk(C.blue,A('barlow','worried',{arm:'phone'}),[['Mr. Barlow','Did you book the ROOM?','Did you'],['Mia','Yes! On MONDAY.','She did'],['Mr. Barlow','(In the SHOWER.)',"He'd been"]],{z:88}),
end:T.who(C.bad,M('worried'),[['The BIG client',"There's a big",96],['Monday: somebody else','On Monday, he',76,Y]]),
turn:T.turn(5,'Find the five','“What do you <em>see</em>?”','And then ask')};
