const {T,C,N,Y,P,G,R}=require('./kit.js');const K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.cards(C.blue,'A year later',[['no','“No”','And then “no” again',"And they've said"],['mail','A letter','From the agency',"And there's a letter"],['heart','Very polite','They always are',"And it's very"]]),
h2:T.cards(C.deep,'“Your doctor’s notes show…”',[['star','TENNIS','He plays it','you play tennis'],['cal','Twice a week','Every week','Twice'],['who','A red cap','Apparently','In a red']]),
h3:T.who(C.bad,K('osgood','worried'),[['He can’t pick up a SOCK',"And Osgood can't",80,Y],['He’s never held a racket',"He's never",76],['“Is it heavy?”',"He'd like",84]]),
guess:T.guess('Who’s playing tennis?',[['talk','Osgood. He’s not telling us','Is it Osgood'],['file','Another patient’s page','Is it another'],['q','Nobody at all','Or is it nobody']]),
c1:T.talk(C.blue,K('merriweather','calm'),[['Osgood','They’ve said no.',"They've said"],['Osgood','I don’t want to be a nuisance.',"I don't"],['Ms. Merriweather','Please BE a nuisance.','Please be']],{z:78}),
c2:T.talk(C.deep,K('clementine','worried',{arm:'phone'}),[['Osgood','Nothing’s new.',"Nothing's"],['Clementine','He’s had an OPERATION.',"He's had"],['Clementine','He didn’t think you’d be interested.',"He didn't"]],{z:78}),
c3:T.talk(C.blue,K('merriweather','happy'),[['Mia','They’ve lost our letter. AGAIN.',"The clinic's"],['Mia','They’d like a FAX.',"They'd like"],['Ms. Merriweather','I once sent a MUFFIN.','I once']],{z:78}),
c4:T.talk(C.deep,K('galloway','happy'),[['Dr. Galloway','He’s totally disabled.',"He's totally"],['Dr. Galloway','I’ve written you a LETTER.',"I've written"],['Mia','Could we have it in MINUTES?','Could we']],{z:78}),
c5:T.who(C.black,{who:'mia',mood:'calm'},[['11 notes, side by side',"And Mia's",78],['The same MISTAKE',"And they've all",90,Y],['In the same word','In the same word',78]]),
end:T.cards(C.bad,'',[['heart','The doctor','Likes him','The doctor'],['form','The notes','Say TENNIS','And the notes'],['warn','2 weeks after','His back operation','Two weeks']]),
turn:T.turn(5,'Find the five','Who’s in the <em>red cap?</em>','And then ask')};
