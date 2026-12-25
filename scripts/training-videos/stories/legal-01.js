const {T,C,N,Y,P,G,R}=require('./kit.js');const g=(m,x={})=>({who:'grace',mood:m,...x});
module.exports={
h1:T.talk(C.blue,{who:'mia',mood:'happy'},[['Dana','One call list. 212 names.','One call'],['Dana','I need it before 9.','I need']],{z:60,tag:'First night on the legal side'}),
h2:T.big(C.black,[['40 minutes later','Forty',90],['Row 31','row thirty',230,Y,'pop'],['of 212','row thirty',90]]),
h3:T.who(C.day,g('calm'),[['Grace','Then Grace',110],['Senior paralegal','senior',64],['61 years old','sixty',64],['Types with 4 fingers','She types',64,P]]),
h4:T.big(C.win,[['The whole list','the whole',100],['4 minutes','in four',240,Y,'pop']]),
mouse:T.talk(C.deep,g('happy'),[['','Is your mouse broken?','Is your'],['Grace','No, honey. It’s in the drawer.','No, honey']],{z:60}),
guess:T.guess('How does she do it?',[['bolt','She types faster','Does she type'],['ai','A special program','Does she have'],['key','Hands never leave the keys','Or do her']]),
c1:T.cards(P,'Start with ten',[['file','Copy','Ctrl + C','Copy'],['form','Paste','Ctrl + V','Paste'],['clock','Undo','Ctrl + Z','Undo'],['lens','Find','Ctrl + F','Find']]),
c2:T.cards(P,'',[['table','Alt + Tab','Jump to the next window',"She doesn't"],['lock','Windows + L','Locked, in half a second','half a second']]),
c3:T.search(C.deep,'Did he ever call back?',[['Okafor','Grace just']],['Tuesday, 2:10 PM','Tuesday']),
c4:T.cards(C.bad,'Never together',[['warn','Shift + Delete','No Recycle Bin','There are two'],['folder','2009','One folder, gone','She did'],['cal','4 days','to rebuild it','It took']]),
c5:T.steps(P,'How she learned',[['Mouse in the drawer, one hour a day','One hour'],['Three shortcuts on a yellow note','Three shortcuts'],['Next week, three more','Next week']]),
fast:T.who(C.win,{who:'mia',mood:'happy'},[['Mouse in the drawer','So Mia',74],['11 minutes','Eleven',150,Y,'pop']]),
blank:T.search(C.black,'Show me who’s missing',[['Called back:','She asks'],['blank','for the blanks']],['No answer','and never']),
row:T.sheet(C.black,'',['Row','Name','Reason','Called back'],[['147','Maria Lopez','Hit at a red light','']],{marks:[[0,3,'One stays',R]]}),
turn:T.turn(5,'Find the five','Somebody has to call Maria.','Then somebody')};
