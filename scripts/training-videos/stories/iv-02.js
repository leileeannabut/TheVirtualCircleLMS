const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),K=(m,x={})=>({who:'pettigrew',mood:m,...x}),A=(m,x={})=>({who:'augie',mood:m,...x}),F=(m,x={})=>({who:'ferris',mood:m,...x}),D=(m,x={})=>({who:'delphine',mood:m,...x});
module.exports={
h1:T.who(C.win,A('happy'),[['Augie trims trees','Augie trims',84],['Two trucks',"He's got two",92],['And he’s very CAREFUL',"And he's",80,Y]]),
h2:T.cards(C.blue,'The first of the month',[['clock','He pays','Every month','He pays'],['star','Three years','By bank','For three'],['heart','Never missed ONE','Not one',"He's never"]]),
h3:T.cards(C.bad,'And then a letter',[['form','It’s got a red line','On the kitchen table','And then'],['warn','NOBODY’S PAID','Since January',"Nobody's"],['clock','It ends','In ten days','And it all']]),
guess:T.guess('Where’s the money?',[['house','The bank’s lost it','Has the bank'],['form','The company’s made a mistake','Has the company'],['q','It’s arriving SOMEWHERE ELSE','Or is it']]),
c1:T.talk(C.deep,A('worried',{arm:'phone'}),[['Augie','It says that I’m FINISHED!','It says'],['Mia','Could you read me the date?','Could you'],['Mia','And the number at the top?','And the number']],{z:74}),
c2:T.talk(C.blue,F('happy',{arm:'phone'}),[['Ferris','I added his second truck!','I added'],['Ferris','I SENT the email.','I sent'],['Mia','And what did they say?','And what']],{z:78}),
c3:T.talk(C.deep,A('worried',{arm:'phone'}),[['Augie','The town wants a paper.','The town'],['Augie','Could you just TYPE it in?','Could you'],['Mia','I can’t just type it.',"I can't"]],{z:78}),
c4:T.cards(C.black,'Two numbers',[['house','His bank sends','$412','His bank'],['form','The letter says','$438','The letter'],['q','That’s FUNNY','Isn’t it?',"That's"]]),
c5:T.talk(C.night,F('happy',{arm:'phone'}),[['Ferris','We sent a LOVELY email.','We sent'],['Ferris','It had BALLOONS on it.','It had'],['','(and one small gray line)','And one']],{z:78}),
end:T.cards(C.bad,'So where is it?',[['clock','It leaves','Every month','The money'],['warn','It doesn’t come back','Not a cent',"It doesn't"],['who','SOMEBODY’S got it','And they haven’t called','So somebody']]),
turn:T.turn(5,'Find the five','Who didn’t we <em>tell?</em>','And then ask')};
