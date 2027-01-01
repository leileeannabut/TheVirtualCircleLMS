const {T,C,N,Y,P,G,R}=require('./kit.js');const K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,K('cordelia','calm'),[['Cordelia writes cards','Cordelia',84],['Not the birthdays',"She doesn't",78],['The SAD ones','She does the sad',96,Y]]),
h2:T.cards(C.deep,'One Friday',[['clock','9:00 AM','She misses a deadline','at nine'],['no','3:00 PM','They FIRE her',"And at three"],['heart','3:05 PM','They give her a card','And they give']]),
h3:T.cards(C.bad,'“Sorry you’re leaving!”',[['talk','The card','Very cheerful','It says'],['who','31 names','Everybody signed it','And there are thirty'],['pic','Two of them','Are in FLORIDA','And two of']]),
guess:T.guess('How was the card ready?',[['bolt','They’re just quick','Are they just'],['q','It was somebody else’s card','Was it somebody'],['cal','They’d already decided','Or had they']]),
c1:T.talk(C.blue,K('cordelia','worried',{arm:'phone'}),[['Cordelia','They fired me with a CARD.','They fired'],['Cordelia','And the COMMA’S wrong.','And the comma']],{z:84}),
c2:T.talk(C.deep,K('lockhart','calm'),[['Ms. Lockhart','Don’t let her tell you YET.',"Don't let"],['Ms. Lockhart','What’s the boss called?',"What's the boss"],['Ms. Lockhart','SPELL him.','Spell him']],{z:80}),
c3:T.talk(C.blue,K('cordelia','happy',{arm:'phone'}),[['Cordelia','I’ve got a SHOEBOX.',"I've got"],['Cordelia','And I’ve still got my password.',"And I've still"],['Mia','Please don’t use it.','Please']],{z:78}),
c4:T.cards(C.black,'The story',[['talk','“It all happened at once”','That’s how it feels','It all'],['cal','Mia puts in the dates','One line at a time','So Mia'],['lens','It DIDN’T','Happen at once',"And it didn't"]]),
c5:T.talk(C.deep,K('chipperfield','happy'),[['Mr. Chipperfield','Nobody had even THOUGHT of it!','Nobody had'],['','Mia looks at the card.','And Mia looks'],['','She turns it OVER.','And she turns']],{z:78}),
end:T.cards(C.bad,'The card',[['star','The front','A balloon',"There's a balloon"],['who','Inside','31 names','There are thirty'],['q','The back','Nobody’s looked',"And nobody's"]]),
turn:T.turn(5,'Find the five','When did they <em>really</em> decide?','And then ask')};
