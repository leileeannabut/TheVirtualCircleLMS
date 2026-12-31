const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'rosa',mood:m,...x}),O=(m,x={})=>({who:'sol',mood:m,...x});
module.exports={
h1:T.who(C.blue,O('calm'),[['This is Sol','This is',110],['He’s fixing Rosa’s car',"He's fixing",72],['He WOULD be','Well, he',92,Y]]),
h2:T.talk(C.deep,O('worried'),[['Sol','I SENT it!','I sent'],['The insurance','We never GOT it.','We never']],{z:108}),
h3:T.who(C.bad,O('worried'),[['11 days',"It's been",170],['Both telling the TRUTH',"And they're",68,Y]]),
guess:T.guess('Where is it?',[['mail','In the junk mail','Is it in the junk'],['form','The address was wrong','Did Sol'],['table','On another desk','Or is it']]),
c1:T.talk(C.blue,O('happy',{arm:'phone'}),[['Mia','I don’t know anything about cars.',"I don't"],['Mia','Why are you fixing the RIGHT side?','But why'],['Sol','…It’s the left side.',"It's the left"]],{z:76}),
c2:T.talk(C.deep,V('worried',{arm:'phone'}),[['Rosa','Tell them it’s TOO LOW!','Tell them'],['Mia','They’ll say, “No, it isn’t.”',"They'll say"],['Mia','Let’s ask them which LINE.',"Let's ask"]],{z:82}),
c3:T.who(C.blue,O('worried'),[['Off comes the bumper','Sol takes',72],['“Oh dear.”','Oh dear',120],['Bent like a SPOON',"It's bent",84,Y]]),
c4:T.who(C.deep,V('calm'),[['Tiny. Yellow.',"It's tiny",100],['“I look like a LEMON.”','I look',72,Y],['Until Friday','It goes',88]]),
c5:T.talk(C.black,M('worried'),[['Sol','We’re waiting.',"We're waiting"],['The insurance','Still waiting.','Still waiting'],['Mia','I’m just a POSTMAN.',"I'm just"]],{z:96}),
end:T.who(C.bad,V('worried'),[['Friday: no lemon','On Friday',84],['40 miles. NO bus.',"It's forty",88,Y]]),
turn:T.turn(5,'Find the five','Which <em>Paul</em>?','And then ask')};
