const {T,C,N,Y,P,G,R}=require('./kit.js');const K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.cards(C.blue,'In nine days',[['law','A judge','A real one',"Osgood's going"],['star','A tie','He’s bought one',"And he's bought"],['who','An expert','Knows about jobs',"And there's going"]]),
h2:T.cards(C.deep,'The list',[['talk','The expert','Reads it out','The expert tells'],['form','His old job','It’s on the list',"And there's a list"],['q','PIANIST','Sits all day','And it says']]),
h3:T.talk(C.bad,K('osgood','worried'),[['The list','He can go BACK to it.','So he can'],['Osgood','I can’t play a NOTE.','But Osgood'],['Osgood','I’ve dropped some.',"He's dropped"]],{z:82}),
guess:T.guess('How did he get the job?',[['who','It’s another Osgood','Is it another'],['moon','He’s forgotten that he played','Did he play'],['form','Somebody filled in the rest','Or did']]),
c1:T.talk(C.blue,K('merriweather','calm'),[['Ms. Merriweather','When’s our last day for papers?',"When's our"],['Mia','The 16th?','The sixteenth'],['Ms. Merriweather','It’s the TENTH. Coffee?',"It's the tenth"]],{z:76}),
c2:T.talk(C.deep,K('osgood','worried',{arm:'phone'}),[['Osgood','Your Honor, I am in considerable discomfort.','Your Honor'],['Mia','Who SAYS that?','Who says'],['Osgood','Nobody.','Nobody']],{z:74}),
c3:T.talk(C.blue,K('merriweather','calm'),[['Ms. Merriweather','The expert’s never met him.',"The expert's"],['Ms. Merriweather','So the expert believes the LIST.','So the expert'],['Ms. Merriweather','And we’re home by eleven.',"And we're"]],{z:76}),
c4:T.talk(C.deep,K('clementine','worried',{arm:'phone'}),[['Clementine','If he wins, how MUCH is it?','If he wins'],['Clementine','He won’t ask.',"He won't"],['Mia','Have you got a pencil?','Have you']],{z:80}),
c5:T.who(C.black,{who:'mia',mood:'calm'},[['The very first form','And Mia opens',80],['He did it himself','He did it',76],['ONE WORD in a box',"And there's one",88,Y]]),
end:T.cards(C.bad,'',[['warn','He CARRIED them','For 22 years','He carried'],['form','The paper','“He sat, and he played”','And the paper'],['law','The judge','Has got the paper','And the judge']]),
turn:T.turn(5,'Find the five','What was the <em>word?</em>','And then ask')};
