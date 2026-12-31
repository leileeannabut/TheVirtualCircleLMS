const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('mchen','happy'),[['120 seats','There are a hundred',120],['SOLD OUT',"And they've",120,Y,'pop']]),
h2:T.who(C.deep,A('mchen','happy'),[['2:00 PM',"It's two",120],['“Welcome, everybody!”','Welcome',74],['…Nobody',"And there's nobody",120,Y]]),
h3:T.big(C.bad,[['Watching: 0','It says',150,Y],['Complaints: 0',"And nobody's",110]]),
guess:T.guess('Where is everybody?',[['cal','They’ve got the wrong day','Have they'],['lock','They can’t get in',"Can't they"],['q','They ARE in','Or are']]),
c1:T.steps(C.blue,'It’s all ticked',[['Booked',"It's booked"],['Paid',"It's paid"],['Practiced',"They've practiced"],['One last email. A big blue BUTTON',"And then there's"]]),
c2:T.who(C.deep,M('worried'),[['117 clicked it','A hundred and seventeen',96],['In the last 10 minutes','It was in',70],['Into WHAT?','So what',110,Y]]),
c3:T.talk(C.blue,A('hale','worried',{arm:'phone'}),[['Ms. Hale','Will this still count for my HOURS?','Will this'],['Mia','Will WHAT count?','Will what'],['Ms. Hale','Well… the SINGING.','Well. The']],{z:78}),
c4:T.talk(C.deep,A('tomc','worried',{arm:'phone'}),[['Ohio','I’m at Maria Chen’s talk…',"I'm at"],['Ohio','…and I can’t BELIEVE this.',"and I can't"],['Tom','Is it bad? Is it BAD?','Is it bad']],{z:92}),
c5:T.who(C.blue,M('worried'),[['A big blue button','So Mia looks',80],['It’s a NICE button',"It's a nice",80],['She’s never CLICKED it',"And she's",72,Y]]),
end:T.who(C.bad,A('mchen','worried'),[['2:06 PM',"It's six",130],['“So, on SATURDAY…”',"And Maria's",74,Y]]),
turn:T.turn(5,'Find the five','<em>Click</em> the button.','And then,')};
