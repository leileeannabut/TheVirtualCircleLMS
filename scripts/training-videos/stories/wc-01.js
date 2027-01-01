const {T,C,N,Y,P,G,R}=require('./kit.js');const K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.cards(C.blue,'Pelican Pier',[['cal','Saturday','In the afternoon',"It's a Saturday"],['who','A crowd','200 people','There are two'],['house','The bandstand','11 steps','And there are eleven']]),
h2:T.cards(C.deep,'Down they go',[['warn','Somebody falls','All eleven','And somebody'],['pic','There’s a video','Everybody saw it',"There's a video"],['heart','They CLAP','“Part of the show!”','And everybody']]),
h3:T.who(C.bad,K('pettibone','calm'),[['I’ve checked the payroll. TWICE.','The insurance',74,Y],['41 people on it','There are forty',80],['“Never worked here.”','And it says',84,Y]]),
guess:T.guess('Who fell?',[['who','Somebody who doesn’t work there','Was it somebody'],['pic','They’ve got the wrong pier','Have they looked'],['file','The paper says something odd','Or does the']]),
c1:T.talk(C.blue,K('ziggy','worried',{arm:'phone'}),[['Ziggy','I COUNTED them, on the way down.','I counted'],['Mia','What were you doing?','And what were'],['Ziggy','The MACARENA.','The macarena']],{z:80}),
c2:T.talk(C.deep,K('gwenda','worried',{arm:'phone'}),[['Mia','Did you give him a claim form?','Did you'],['','…',"There's a pause"],['Gwenda','I gave him a HOT DOG.','I gave him']],{z:80}),
c3:T.talk(C.black,K('vega','calm'),[['Ms. Vega','When did he fall? When will he sign?','When did'],['Ms. Vega','Put the dates in NOW.','Then put'],['Ms. Vega','Dates first. Then COFFEE.','Dates first']],{z:76}),
c4:T.talk(C.blue,K('ziggy','happy',{arm:'phone'}),[['Ziggy','$780 a week, from the pier.','Seven hundred'],['Mia','Anywhere else?','Is there anywhere'],['Ziggy','On Tuesdays, I play the PIANO.','On Tuesdays']],{z:78}),
c5:T.talk(C.deep,K('pettibone','worried',{arm:'phone'}),[['Mr. Pettibone','I’ve got the page.',"I've got the page"],['Mr. Pettibone','There’s a NAME on it.',"And it's got"],['Mr. Pettibone','I can’t find him ANYWHERE.',"And I can't"]],{z:76}),
end:T.cards(C.bad,'',[['heart','His arm','In a sling',"His arm's"],['cash','His rent','Due',"His rent's"],['file','On paper','Not there','And on paper']]),
turn:T.turn(5,'Find the five','What <em>name</em> did they write down?','And then ask')};
