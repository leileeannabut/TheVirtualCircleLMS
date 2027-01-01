const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bram',mood:m,...x}),V=(m,x={})=>({who:'sveta',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x}),L=(m,x={})=>({who:'mrlund',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('happy'),[['Tuesday',"It's Tuesday",96],['Wednesday: CLOSED','Closed on',84,Y,'pop'],['Everybody’s seen it',"Everybody's seen",66]]),
h2:T.who(C.deep,L('worried'),[['Wednesday. Rain.',"It's Wednesday",84],['“Open, 7 to 3”','And the page',84,Y,'pop'],['Somebody’s at the door',"And there's somebody",64]]),
h3:T.who(C.bad,B('worried',{arm:'phone'}),[['Nobody UNDID it','Nobody undid',82],['Nobody TOUCHED it','Nobody touched',82],['So WHO changed it?','So who',82,Y]]),
guess:T.guess('Who changed them back?',[['file','Sveta forgot to save it','Did Sveta'],['lock','Somebody broke in','Did somebody'],['who','Somebody was fixing something else','Or was']]),
c1:T.files(C.blue,'The website folder',[['home-final',"There's a home final."],['home-final2',"There's a home final two"],['home-final-REALLY',"And there's a home"],['home-USE-THIS','The last one']]),
c2:T.sheet(C.deep,'The history',['When','What it says'],[['Tue, 9:52 PM','Add files via upload'],['Tue, 4:00 PM','Close on Wednesdays']],{marks:[[1,1,'Close on',G],[0,1,'Add files',Y]]}),
c3:T.talk(C.blue,K('happy'),[['Mia','Has anybody got their own COPY?','Has anybody'],['Coco','I have!','I have'],['Coco','Just in CASE.',"It's just"]],{z:72}),
c4:T.talk(C.deep,V('worried',{arm:'phone'}),[['Mia','Who CHECKED it?','Who checked'],['Sveta','It was ten at NIGHT.','It was ten'],['Sveta','Nobody asked anybody.','Nobody asked']],{z:74}),
c5:T.who(C.blue,B('worried',{arm:'phone'}),[['Bram: 8 to 2','Bram says',88],['Coco: 9 to 2','and Coco',88],['“Is it ANGRY?”','Is it angry',88,Y,'pop']]),
end:T.who(C.bad,M('worried'),[['Sveta fixed it','Sveta fixed',84],['It WORKED','It worked',84],['And it’s wrong again','And on Wednesday',80,Y]]),
turn:T.turn(5,'Find the five','What else was in that <em>file?</em>','And then ask')};
