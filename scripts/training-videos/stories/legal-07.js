const {T,C,N,Y,P,G,R}=require('./kit.js');const m=(mo,x={})=>({who:'mia',mood:mo,arm:'phone',...x});const no='I’m not able to share that.';
module.exports={
h1:T.who(C.blue,m('happy'),[['9 calls before noon','The phone rings',84,Y,'pop'],['1 favorite sentence','And Mia',68]],{tag:'Monday'}),
h2:T.chat(C.deep,'“How is your client doing?”',[['Adjuster','Is he being treated?',.12],['',no,'The insurance adj'],['Reporter','Can I have a name?',.52],['',no,'The reporter'],['',no,'The neighbor']],{z:48}),
h3:T.big(C.win,[['9 calls','Nine calls',110],['0 secrets','she told',210,Y,'pop'],['Perfect.','Perfect',100]]),
h4:T.who(C.black,{who:'grace',mood:'worried'},[['Grace listens again…','Then Grace',74],['“Oh, honey.”','And she puts',110,Y]]),
guess:T.guess('Which call went wrong?',[['pic','The reporter','Was it the rep'],['house','The neighbor','Was it the nei'],['phone','9 seconds, and gone','Or was it']]),
c1:T.talk(C.bad,m('worried'),[['?','I just got hit by a truck. Do I have a case?','I just'],['','Are you safe right now?','Are you safe']],{z:66}),
c2:T.split([C.night,'Mia says',m('calm'),['“I think he’s feeling better.”','I think']],[C.bad,'He writes',{who:'voss',mood:'happy'},['BETTER.','Better. '],'And the adj']),
c3:T.cards(C.deep,'What does she know?',[['heart','A dog bite case?','she seems to',"How's her"],['house','Or just a dog?','she lives next door','Or does she']]),
c4:T.talk(C.deep,{who:'voss',mood:'happy',arm:'phone'},[['Adjuster','Come on, it’s only a yes or a no!','Come on'],['','I understand. I’m still not able to discuss that.','I understand']],{z:60}),
c5:T.chat(C.black,'',[['?','Hello? It’s about the accident on Fifth. I was…','Hello?'],['','I’m not able to discuss any client matters.',"I'm not able"],['?','Oh. Okay. Sorry.','Oh. Okay']],{z:64,tag:'Call 9 · 10:40 AM'}),
ask:T.talk(C.black,{who:'grace',mood:'worried'},[['Grace','What did she ask you for?','What did'],['','…Nothing.','Nothing. ']],{z:70}),
reveal:T.big(C.bad,[['The bus stop, March 3','She was',90],['She saw it all',"She'd seen",170,Y,'pop']]),
rule:T.cards(C.win,'The rule',[['lock','What goes OUT','Say nothing','The rule'],['talk','What comes IN','Listen. Write it down.','It was never']]),
turn:T.turn(5,'Find the five','Will <em>you</em> hear it?','And when')};
