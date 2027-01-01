const {T,C,N,Y,P,G,R}=require('./kit.js');const p=(w)=>(m,x={})=>({who:w,mood:m,...x}),M=p('mia'),D=p('dana'),O=p('clyde'),B=p('bev');
module.exports={
h1:T.split([C.blue,'Clyde',O('happy'),['He’s a roofer',.12]],[C.deep,'Bev',B('happy'),['Married for 36 YEARS',"They've been"],'And this is']),
h2:T.who(C.blue,O('happy'),[['The check’s here!',"His check's",84],['$60,000',"It's sixty",120,Y,'pop'],['And THREE names',"And it's got",76]]),
h3:T.sheet(C.bad,'Pay to',['Name','Who’s that?'],[['Clyde','Clyde'],['The law firm','Dana'],['DORIS','?']],{marks:[[0,0,'Clyde',G],[1,0,'His attorney',G],[2,0,'And Doris',R],[2,1,"Who's Doris",Y]]}),
guess:T.guess('Who’s Doris?',[['heart','A secret','Is it somebody'],['warn','A mistake','Is it a mistake'],['cash','He owes her money','Or is it']]),
c1:T.who(C.deep,O('calm'),[['“It’s only six pages”',"It's only",76],['Mia marks THREE lines','Mia marks',76,Y],['“It’s NEARLY a good one”',"It's nearly",72]]),
c2:T.talk(C.black,D('calm'),[['Somebody','Couldn’t we just write “Doris”?','Couldn'],['Dana','No.','No, says'],['Dana','That’s a CRIME.',"That's a"]],{z:76}),
c3:T.cards(C.blue,'In the file',[['file','His shoulder','A very good picture',"There's a picture",'Here','','very good'],['cash','The bill','…',"And there isn't",'Missing',R,"isn't a bill"]]),
c4:T.talk(C.deep,D('worried'),[['Somebody','Could we borrow some? Just until Friday?','Could we'],['Dana','That isn’t OUR money.',"That isn't"]],{z:76}),
c5:T.who(C.black,M('happy'),[['A little blue FISH','A letter',80],['Mia reads the name','Mia reads',76],['“Oh. OH!”','Oh. Oh',110,Y,'pop']]),
end:T.talk(C.bad,O('worried'),[['Clyde','I don’t know any Doris!',"I don't"],['Clyde','I know a DENNIS!','I know a']],{z:84}),
turn:T.turn(5,'Find the five','Where’s her <em>name</em> from?','And then ask')};
