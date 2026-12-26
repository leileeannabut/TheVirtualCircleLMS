const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Fourteen months',[['heart','Celia','From Cebu','This is'],['heart','Marcus','He cries at adverts',"And that's"]]),
h2:T.who(C.deep,A('celia','happy'),[['Saturday, June 19',"The wedding's",96],['A church',"There's a church",110],['A cake with 4 FLOORS',"There's a cake",88,Y]]),
h3:T.talk(C.bad,A('celia','worried',{arm:'phone'}),[['Monday','(The phone rings.)','And on Monday'],['Ms. Amara','You can’t get married on SATURDAY.',"You can't"]],{z:92}),
guess:T.guess('What’s wrong with Saturday?',[['folder','The papers','Is it the papers'],['heart','Somebody changed their mind','Has somebody'],['clock','It’s too LATE','Or is']]),
c1:T.talk(C.blue,A('marcus','happy',{arm:'phone'}),[['Marcus','She could come as a TOURIST!','She could'],['Ms. Amara','PLEASE don’t do that.','Please'],['Ms. Amara','A visa’s a PROMISE.',"A visa's"]],{z:86}),
c2:T.cards(C.deep,'One arrow',[['who','→ The one who’s ASKING','Holds the door',"One's asking"],['who','The one who’s COMING','Knocks',"One's coming"]]),
c3:T.steps(C.blue,'The packet',[['312 pages',"It's three"],['One’s in Bisaya',"One's in"],['Mia can read it. THEY can’t','Mia can']]),
c4:T.talk(C.deep,A('marcus','worried',{arm:'phone'}),[['Marcus','I’ve got to promise to look after her?',"I've got"],['Marcus','I was going to do that ANYWAY!','I was'],['Mia','This one’s a CONTRACT.',"This one's"]],{z:80}),
c5:T.who(C.blue,M('worried'),[['90 days','Ninety',150],['(With KITTENS)',"It's on",92],['*crash*','And then Mia',120,Y]]),
end:T.who(C.bad,A('marcus','worried'),[['140 people','There are',130],['One’s from NORWAY',"One of them's",92,Y]]),
turn:T.turn(5,'Find the five','When did you <em>really</em> get here?','And then ask')};
