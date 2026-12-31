const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),J=(m,x={})=>({who:'joyb',mood:m,...x}),H=(m,x={})=>({who:'hale',mood:m,...x});
module.exports={
h1:T.who(C.blue,J('happy'),[['The interview',"It's the interview",96],['A clean shirt',"Joy's got",92],['And slippers','And slippers',96,Y]]),
h2:T.talk(C.deep,H('calm'),[['Ms. Hale','Tell me about a MISTAKE.','Tell me'],['Joy','(She tells her the TRUTH.)','And Joy']],{z:88}),
h3:T.who(C.bad,H('calm'),[['Nothing','And Miss',120],['No smile',"She doesn't",100],['9 seconds',"It's been",140,Y,'pop']]),
guess:T.guess('What’s she doing?',[['type','The screen’s frozen','Is the screen'],['warn','She didn’t like it',"Didn't she"],['q','Something Joy can’t see','Or is']]),
c1:T.talk(C.black,M('happy'),[['Mia','I can’t SEE you.',"I can't"],['Mia','You’re a shadow.',"You're a shadow"],['Mia','Are you HIDING from somebody?','You look']],{z:88}),
c2:T.talk(C.deep,J('happy'),[['Joy','Well, I was BORN in…','Well, I'],['4 minutes later','…and there was this GOAT…','Four minutes'],['Mia','Stop.','Stop, says']],{z:88}),
c3:T.talk(C.blue,J('calm'),[['Joy','We always gave great service.','We always'],['Joy','It was MIDNIGHT. There were four of them.','There was a family'],['Joy','And ONE bed.','And there was one']],{z:76}),
c4:T.talk(C.deep,H('calm'),[['Ms. Hale','You’ve never worked for a law firm.',"You've never"],['Joy','No.','No, says'],['Joy','Not YET.','Not yet']],{z:86}),
c5:T.talk(C.blue,H('worried'),[['Ms. Hale','Any questions for me?','Have you'],['Joy','What takes up your time, that SHOULDN’T?','What takes'],['Ms. Hale','…Oh.','Oh, says']],{z:78}),
end:T.who(C.bad,J('worried'),[['3 other people','There are',100],['TOMORROW',"They're talking",110,Y]]),
turn:T.turn(5,'Find the five','What’s under the <em>desk</em>?','And then ask')};
