const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bram',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x}),V=(m,x={})=>({who:'sveta',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Six cinnamon rolls',[['seed','Flour’s gone up','Again','Flour'],['pay','It was $18','Last week','So six'],['pay','Now it’s $21','From today','And now']]),
h2:T.steps(C.deep,'Tuesday, 9:00 AM',[['She changes the price','Mia changes'],['She saves it','She saves'],['She checks it','She checks'],['It says $21','It says']]),
h3:T.talk(C.bad,B('worried',{arm:'phone'}),[['Bram','It says $18.','It says eighteen'],['Mia','It says $21.','It says twenty-one'],['Bram','I’m LOOKING at it!',"It's the same"]],{z:90}),
guess:T.guess('How can they both be right?',[['link','Bram’s on the wrong page','Is Bram'],['form','It hasn’t saved',"Hasn't it"],['file','There are TWO of them','Or are there']]),
c1:T.talk(C.blue,V('calm',{arm:'phone'}),[['Sveta','Who gives you the page?','Who gives'],['Mia','The website.','The website'],['Sveta','You’ve never MET the website.',"You've never"]],{z:76}),
c2:T.cards(C.deep,'Eleven lines',[['star','Some are orange','Like the website','Some lines'],['mail','Some are gray','Like the mail','And some'],['q','“Shall they MATCH?”','asks Mia','Shall I']]),
c3:T.talk(C.black,K('worried',{arm:'phone'}),[['Coco','It’s going round and round!','The website'],['Sveta','Who changed something?','Who changed'],['Coco','My cousin made it SAFER.','My cousin']],{z:76}),
c4:T.talk(C.blue,B('happy',{arm:'phone'}),[['Bram','I’ll read you the PASSWORD.',"I'll read"],['Mia','No, thank you.','No, thank'],['Mia','Could you invite me?','Could you']],{z:78}),
c5:T.who(C.black,M('worried'),[['A private window','Mia opens',84],['It doesn’t know her',"It doesn't",80],['Now she looks again','And now',80,Y]]),
end:T.cards(C.bad,'Who sees what?',[['who','Coco','$21','Coco says'],['phone','Mr. Lund','$18','Mr. Lund'],['q','Nobody’s WRONG','So how?','And nobody']]),
turn:T.turn(5,'Find the five','Who sees <em>which</em> one?','And then ask')};
