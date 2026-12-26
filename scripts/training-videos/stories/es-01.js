const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('estelle','happy'),[['Estelle, 81','This is',110],['A very good HAT',"She's got a very",92],['…and ROSIE',"And she's got",110,Y]]),
h2:T.steps(C.deep,'A perfect will',[['Soup, every Sunday','Rosie comes'],['A will','So Estelle'],['“EVERYTHING to Rosie.”','Everything to']]),
h3:T.big(C.bad,[['Signed ✓ Witnessed ✓',"It's signed",100],['And Rosie would get…','And if',80],['NOTHING','Rosie would',170,Y,'pop']]),
guess:T.guess('Why nothing?',[['form','The will’s wrong','Is something'],['cash','There’s no money','Is there'],['q','The will isn’t in CHARGE','Or isn']]),
c1:T.talk(C.blue,A('estelle','happy',{arm:'phone'}),[['Estelle','I’m not planning to DIE, dear.',"I'm not"],['Estelle','I’m planning for Rosie not to have to GUESS.',"I'm planning"],['Estelle','(There was a TEAPOT.)','We had']],{z:80}),
c2:T.cards(C.deep,'Who’s holding what?',[['form','Executor','A clipboard',"The executor's"],['cash','Trustee','A piggy bank',"The trustee's"],['key','Agent','A pen… until you die',"The agent's"]]),
c3:T.talk(C.blue,A('joyb','calm',{arm:'phone'}),[['Joy','That’s for RICH people.',"That's for"],['Mia','Who’d get the CAT?',"Who'd"],['Joy','…How do you spell EXECUTOR?','How do']],{z:86}),
c4:T.sheet(C.deep,'Who’s named on it?',['What','Named'],[['Life insurance','“See will”'],['Retirement','“See will”'],['Savings','“See will”']],{marks:[[0,1,"Somebody's",R],[1,1,"Somebody's",R],[2,1,"Somebody's",R]]}),
c5:T.talk(C.blue,A('estelle','happy',{arm:'phone'}),[['Estelle','It’s all DONE now, isn’t it, dear?',"It's all"],['Mia','(Three forms.)',"Mia's got"],['Mia','(It isn’t MINE to tell.)',"It isn't"]],{z:82}),
end:T.who(C.bad,A('estelle','happy'),[['Friday, 10:00',"Estelle's coming",100],['She’s bringing CAKE',"She's bringing",84,Y]]),
turn:T.turn(5,'Find the five','Read the <em>form</em>.','And then,')};
