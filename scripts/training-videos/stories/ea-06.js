const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,M('happy'),[['Done = GREEN',"If it's done",110],['This morning: 100%','And this morning',84,Y,'pop']]),
h2:T.mail(C.deep,'The State','Brightside LLC',[['You never sent in your [annual report].','You never'],['So the company’s been [CLOSED].',"So Maria's"]]),
h3:T.sheet(C.bad,'The board',['Job','When','Done?'],[['Annual report','Nov 3','GREEN']],{marks:[[0,1,'The third'],[0,2,"And it's green",R]]}),
guess:T.guess('Why was it green?',[['warn','Somebody lied','Did somebody lie'],['mail','It got lost','Did it get'],['q','Somebody DID do it. But…','Or did']]),
c1:T.talk(C.blue,A('mchen','worried',{arm:'phone'}),[['Maria','I made it on a TUESDAY.','I made'],['Maria','It took an hour.','It took'],['Maria','I thought that it’d just… STAY.','And I thought']],{z:96}),
c2:T.steps(C.deep,'Once a year',[['2 pages',"It's two"],['$50',"It's fifty"],['The reminders went off','The reminders'],['So nobody FORGOT','So nobody']]),
c3:T.who(C.blue,M('worried'),[['Owner: “Operations”','Owner',74],['11 people. And a PLANT',"That's eleven",68],['“I thought that YOU did it”','And they all',60,Y]]),
c4:T.talk(C.deep,A('tomc','calm',{arm:'phone'}),[['Tom','You email it to BOB. He’s a machine!','You email'],['Mia','Can I talk to him?','Can I'],['Tom','Sure! He’s right over th… Oh.','Sure']],{z:92}),
c5:T.steps(C.blue,'What does GREEN mean?',[['“I’ve finished it”',"It's when I've finished"],['“I’ve SENT it”',"It's when I've sent"],['“I’ve STARTED it”',"It's when I've started"]]),
end:T.who(C.bad,A('mchen','worried'),[['A customer. A bank account',"There's a customer",60],['No COMPANY','And as of',110,Y]]),
turn:T.turn(5,'Find the five','Find <em>Bob</em>.','And then,')};
