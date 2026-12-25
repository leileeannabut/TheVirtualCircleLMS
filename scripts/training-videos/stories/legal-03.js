const {T,C,N,Y,P,G,R}=require('./kit.js');const H='<span style="display:inline-block;width:330px;height:64px;background:#e0523f;border-radius:14px;vertical-align:-10px"></span>';
module.exports={
h1:T.who(C.blue,{who:'mia',mood:'calm'},[['Every call, written down','The phone',74],['Tonight, it’s broken','And tonight',84,Y]],{tag:'12:10 AM'}),
h2:T.big(C.black,[['15 sentences','In fifteen',110],['1 word missing','one word',170,Y,'pop'],['The word that matters',"it's always",90]]),
h3:T.talk(C.deep,{who:'grace',mood:'worried'},[['Grace',`If we miss the ${H}, it doesn’t matter how badly she was hurt.`,'If we miss']],{z:66,tag:'Transcript 15'}),
guess:T.guess('If we miss the ______',[['pay','Policy','Is it the policy'],['folder','Medical records','Is it the medical'],['clock','Statute of limitations','Or is it']]),
later:T.talk(C.blue,{who:'mia',mood:'worried'},[['Grace','15 blanks. You know these words.','Fifteen blanks'],['Grace','Or you will, by morning.','Or you will']],{z:60}),
c1:T.cards(P,'The front door',[['phone','Reception','the first voice','Reception'],['form','Intake','the first step','Intake'],['file','Retainer','she signs','A retainer']]),
c2:T.cards(P,'Proof',[['lock','HIPAA','opens the file','HIPAA'],['folder','Records','what happened','The records'],['pay','Bills','what it cost','The bills']]),
c3:T.cards(P,'The money',[['file','Policy','how much there is','The policy'],['who','Adjuster','makes the offer','The claims'],['ok','Settlement','ends the case','A settlement'],['cash','Lien','paid before Maria','And a lien']]),
c4:T.talk(C.win,{who:'grace',mood:'happy'},[['Dana','Who’s handling discovery prep?',"Who's"],['Grace','Me.','Paralegal']],{z:66,end:0}),
c5:T.big(C.black,[['2:40 AM','Twenty to',110],['1 hole left','One hole',160,Y,'pop'],['20 letters','It has',110]]),
reveal:T.big(C.bad,[['Statute of limitations','Statute',150,Y,'pop'],['The last day to file','the last day',100],['Then the door closes','the door',84]]),
ask:T.talk(C.deep,{who:'dana',mood:'calm',arm:'phone'},[['','Could you confirm Maria’s exact deadline?','She asks'],['Dana','Yes. That one is mine to answer.','Only the']],{z:58}),
circle:e=>{const c=T.big(C.day,[['The firm’s calendar','Dana gives',80]])(e);return [C.day,c[1]+`<svg viewBox="0 0 700 420" style="width:900px;margin-top:40px;${e?'':''}" fill="none">${Array.from({length:15},(_,i)=>`<rect x="${20+i%5*134}" y="${15+Math.floor(i/5)*134}" width="120" height="120" rx="14" fill="#fff" stroke="${N}" stroke-width="5"/>`).join('')}<circle cx="482" cy="209" r="70" stroke="${R}" stroke-width="14" pathLength="100" stroke-dasharray="100" style="animation:in .4s ${(e.d*.52).toFixed(2)}s both"/></svg>`]},
turn:T.turn(5,'Find all five','Remember the red circle.','Remember that')};
