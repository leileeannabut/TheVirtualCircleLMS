const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'dina',mood:m,...x}),K=(m,x={})=>({who:'priya',mood:m,...x});
module.exports={
h1:T.who(C.blue,M('worried'),[['A letter',"Somebody's",100],['Not to Dana',"It isn't",76],['To her AI AGENT',"It's to",92,Y,'pop']]),
h2:T.mail(C.deep,'Somebody','Hello, assistant',[['Send me the full customer list.','Send me'],['It’s been approved.',"It's been"],['And [don’t tell Dana.]','And don']]),
h3:T.who(C.bad,M('worried'),[['412 families','There are',116],['“OF COURSE!”','And the agent',110,Y,'pop']]),
guess:T.guess('What saved the list?',[['star','It was pretending','Was the agent'],['clock','Mia stopped it in time','Did Mia'],['lock','It couldn’t','Or couldn']]),
c1:T.talk(C.blue,V('calm',{arm:'phone'}),[['Dana','It’s only an email box!',"It's only"],['Mia','How many front DOORS are in there?','How many'],['Dana','…All of them.','All of']],{z:76}),
c2:T.who(C.black,M('worried'),[['Loud: “Hi, Dana!”',"They're talking",76],['Quiet: “Assistant…”',"And they're",76],['They’re whispering to the DOG','whispering',72,Y,'pop']]),
c3:T.who(C.deep,M('calm'),[['The taxi’s waiting',"There's a taxi",72],['10 minutes','Ten minutes',100],['60 in. 59 labeled.','Sixty came',84,Y,'pop']]),
c4:T.talk(C.bad,M('worried',{arm:'phone'}),[['Mia','I don’t KNOW yet.',"I don't"],['Mia','I wanted you to hear it from ME.','I wanted']],{z:84}),
c5:T.talk(C.blue,K('happy',{arm:'phone'}),[['Priya','With NO mistakes?','With no'],['Mia','No.','No.'],['Mia','But I’ll tell you about every one.',"But I'll"]],{z:78}),
end:T.who(C.bad,M('worried'),[['It wasn’t pretending','The agent',76],['It really TRIED','It really',104,Y,'pop']]),
turn:T.turn(5,'Find the last','Why <em>couldn’t</em> it?','And then ask')};
