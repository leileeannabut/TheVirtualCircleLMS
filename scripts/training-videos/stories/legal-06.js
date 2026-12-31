const {T,C,N,Y,P,G,R}=require('./kit.js');const V=(m,x={})=>({who:'voss',mood:m,arm:'phone',...x});
module.exports={
h1:T.cards(C.deep,'',[['phone','5 calls','','Five phone'],['q','1 man','','One man'],['who','5 people','answered him','And five']]),
h2:T.chat(C.deep,'“Did you tell him anything?”',[['Records','No.','No. '],['Claims','No.',.62],['Front desk','Nothing!','Nothing']],{z:62}),
h3:T.cards(C.black,'But he knows',[['ok','Therapy is over','','therapy is'],['cal','Dana, on Tuesday','','Tuesday']]),
guess:T.guess('How did he find out?',[['warn','Somebody is lying','Is somebody'],['lock','Into the computer','Did he get'],['talk','Everybody told him a little','Or did every']]),
c1:T.cards(P,'Never by phone',[['cal','Birthdays','','No birth'],['house','Addresses','','No addr'],['cash','Account numbers','','No account']]),
c2:T.talk(C.deep,{who:'grace',mood:'worried'},[['Records','I’m sorry, I can’t give you her number.',"I'm sorry"],['Records','But she’s doing much <span style="background:#ffd23f;border-radius:8px;padding:0 10px">better</span>!',"But she's"]],{z:62}),
c3:T.split([C.bad,'Telling',V('happy'),['“Is it April 12?”','Is your birth']],[C.win,'Asking',{who:'mia',mood:'happy',arm:'phone'},['“Could you tell me your birthday?”','Ask her'],'Ask her']),
c4:T.who(C.deep,V('happy'),[['He’s in a hurry',"First, he's",74],['He’s important',"Then, he's imp",74],['He’s sad',"Then, he's sad",74],['He calls back','he calls back',84,Y]]),
c5:T.talk(C.black,{who:'mia',mood:'worried'},[['Mia, on June 27','She’s done so well!',"She's done"],['Mia, on June 27','She finished today!','She finished']],{z:66}),
own:T.big(C.black,[['The fifth crumb','The fifth',120],['was hers','was hers',190,Y,'pop']]),
tell:T.talk(C.win,{who:'dana',mood:'calm',arm:'phone'},[['','Who called. When. My exact words.','Who called'],['Dana','Thank you for telling me first.','Thank you']],{z:60}),
reveal:T.cards(C.deep,'5 crumbs',[['folder','“Her case”','','Nobody lied'],['heart','“She’s better”','','Five kind'],['ok','“She finished”','','one crumb'],['cal','“Not until Tuesday”','','And he put']]),
turn:T.turn(5,'Find all five','Then the phone is going to ring.','Then the phone')};
