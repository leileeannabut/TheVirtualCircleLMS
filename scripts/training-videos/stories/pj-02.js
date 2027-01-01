const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'mungo',mood:m,...x}),S=(m,x={})=>({who:'saskia',mood:m,...x}),Z=(m,x={})=>({who:'zora',mood:m,...x}),V=(m,x={})=>({who:'tolliver',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Hole 7',[['star','A lobster','On a golf course','This is hole'],['lens','6 feet long','It’s the star',"It's a lobster"],['heart','Its claws MOVE','Hello!','And its claws']]),
h2:T.who(C.win,B('happy'),[['It’s for the poster',"It's going",84],['Every Monday','And every',92],['90 percent!','Ninety',120,Y]]),
h3:T.steps(C.bad,'Hole 7',[['Last week: 90%','It was ninety'],['The week before: 90%','And the week',.24],['And it’s still GRAY',"And it's still"]]),
guess:T.guess('What’s it waiting for?',[['form','A part that hasn’t come','Is it a part'],['clock','Mungo’s too busy','Is Mungo'],['talk','An ANSWER','Or is it']]),
c1:T.talk(C.deep,B('happy',{arm:'phone'}),[['Mia','How’s the lobster?',"How's"],['Mungo','Nearly THERE!','Nearly'],['Mia','What would you need, to start?','And what']],{z:78}),
c2:T.cards(C.blue,'Doing',[['form','23 things','All started','There are twenty'],['who','3 people','All busy','And there are three'],['clock','One’s from MARCH','It hasn’t moved','And one']]),
c3:T.talk(C.deep,Z('happy',{arm:'phone'}),[['Zora','We had a whole MEETING!','We had'],['Mia','And what did you decide?','And what'],['Zora','There were biscuits.','There were']],{z:78}),
c4:T.cards(C.black,'The report',[['heart','All GREEN','Every week','The report'],['pic','A sunset','A lovely one',"There's a photo"],['talk','“I didn’t want to worry him”','Saskia',"I didn't"]]),
c5:T.talk(C.blue,Z('calm',{arm:'phone'}),[['Zora','Red, or brown?','Would you'],['','(the same day)','And he wrote'],['Mr. Tolliver','Yes, LOVELY!','Yes, lovely']],{z:88}),
end:T.cards(C.bad,'So what’s wrong?',[['who','Nobody’s lazy','Not one','Nobody'],['star','Nothing’s broken','Not a claw','Nothing'],['clock','EVERYBODY’S waiting','Very politely','And everybody']]),
turn:T.turn(5,'Find the five','What are you <em>waiting</em> for?','And then ask')};
