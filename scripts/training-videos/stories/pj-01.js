const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'mungo',mood:m,...x}),S=(m,x={})=>({who:'saskia',mood:m,...x}),Z=(m,x={})=>({who:'zora',mood:m,...x}),V=(m,x={})=>({who:'tolliver',mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Tiny Windmill',[['star','Mini golf','They build it','Tiny Windmill'],['house','A campground','By the sea',"This one's"],['form','18 holes','It’s in the contract','And the contract']]),
h2:T.who(C.win,B('happy'),[['Mungo digs','Mungo does',96],['And he sings','He sings',90],['Hole NINETEEN',"And he's just",92,Y]]),
h3:T.cards(C.bad,'Hole 19',[['warn','It’s got a VOLCANO','A big one',"It's got a volcano"],['star','A little flag','He painted it',"It's got its own"],['q','Nobody’s asked why','Not one person','And nobody']]),
guess:T.guess('Why’s he digging it?',[['q','He’s lost count','Has he'],['form','The client asked for it','Did the client'],['lens','Somebody wants to charge MORE','Or does']]),
c1:T.talk(C.deep,S('happy',{arm:'phone'}),[['Mia','Why are they building it?','Why are'],['Saskia','Do you know…','Do you know'],['Saskia','I NEVER wrote that down.','I never']],{z:78}),
c2:T.talk(C.blue,B('happy',{arm:'phone'}),[['Mungo','It’s in the EMAIL!',"It's in"],['Mia','Did you ask him about it?','Did you'],['Mungo','Why would I ask? It’s a HOLE.','Why would']],{z:76}),
c3:T.talk(C.deep,Z('happy',{arm:'phone'}),[['Zora','Hole 19 needs a fridge.','And hole'],['Mia','A FRIDGE?','A fridge'],['Zora','I suppose it’s for the LAVA.','I suppose']],{z:78}),
c4:T.talk(C.black,B('happy',{arm:'phone'}),[['Mungo','Mr. Tolliver’s called.',"Mr. Tolliver's"],['Mungo','About the SEATS.',"He'd like"],['Mungo','On a HOLE?','Seats? On']],{z:84}),
c5:T.talk(C.deep,V('happy',{arm:'phone'}),[['Mr. Tolliver','I’ve told my WIFE!',"I've told"],['','(everybody nods)','Everybody'],['Mia','May I ask something?','And Mia']],{z:80}),
end:T.cards(C.bad,'So what is it?',[['heart','It’s COZY','He said so',"It's cozy"],['lens','Near a plug','Very near',"It's near"],['q','A fridge and SEATS','And a shelf for cups',"And it's got"]]),
turn:T.turn(5,'Find the five','What will people <em>do</em> there?','And then ask')};
