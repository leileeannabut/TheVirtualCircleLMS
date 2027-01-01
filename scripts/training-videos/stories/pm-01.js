const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),V=(m,x={})=>({who:'vonda',mood:m,...x}),K=(m,x={})=>({who:'mack',mood:m,...x});
module.exports={
h1:T.who(C.blue,V('happy'),[['Heron Cabin','This is Heron',96],['SPOTLESS',"It's spotless",104,Y,'pop'],['And there are cookies','And there are',70]]),
h2:T.sheet(C.deep,'Heron Cabin',['When','Stars'],[['November to April','★★★★★'],['May to October','★★★']],{marks:[[0,1,'five stars',G],[1,1,'And it gets three',Y]]}),
h3:T.who(C.bad,V('worried',{arm:'phone'}),[['The SAME cabin',"It's the same cabin",84],['The SAME pillows',"It's the same pillows",80],['So what CHANGES?','So what',84,Y]]),
guess:T.guess('What changes in May?',[['warn','It gets too hot','Does it get'],['house','It isn’t as clean',"Isn't it"],['q','Something isn’t there','Or is there']]),
c1:T.talk(C.blue,V('happy'),[['Vonda','That’s my BEST photo!',"That's my best"],['Mia','When did you TAKE it?','When did'],['Vonda','JANUARY. I nearly lost a boot.','January']],{z:70}),
c2:T.inbox(C.deep,'Three requests',[['Priti','My guide dog’s called Biscuit',"There's a guide"],['Gareth','A QUIET group of eleven',"There's a quiet"],['M.','hi',"there's a man"]]),
c3:T.who(C.blue,K('worried',{arm:'phone'}),[['The WRONG cabin',"There's a family",84],['The code… on a SHED',"They've been trying",72],['The message: 900 words','The message was',64,Y]]),
c4:T.chat(C.night,'11:45 PM',[['Guest','There’s no hot water.',"There's no hot"],['Guest','My wife has shampoo in her hair.','And my wife'],['Guest','It’s just a shame about the lake.',"It's just a shame"]]),
c5:T.who(C.deep,M('calm'),[['TWO piles','Mia makes',104],['Winter. Summer.',"There's winter",80],['One word’s MISSING',"And there's one word",76,Y]]),
end:T.who(C.bad,V('worried'),[['Nobody’s CROSS',"Nobody's cross",84],['Nobody COMPLAINS','Nobody complains',78],['And two stars FALL OFF','And every summer',68,Y]]),
turn:T.turn(5,'Find the five','What was the first <em>photo?</em>','And then ask')};
