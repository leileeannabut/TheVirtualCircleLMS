const {T,C,N,Y,P,G,R}=require('./kit.js');const K=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,K('osgood','calm'),[['Osgood','Osgood',100],['22 years of PIANOS','He moved',78,Y],['“It was a B flat.”','He says',76]]),
h2:T.cards(C.deep,'Now',[['no','A kettle','He can’t lift it',"he can't lift"],['who','His own feet','Not since March',"he can't see"],['form','Disability','So he asks','So he asks']]),
h3:T.talk(C.bad,K('osgood','happy'),[['The form','How do you spend your day?','how do you'],['Osgood','NINE PIANOS.','nine pianos'],['Osgood','Up the stairs.','Up the stairs']],{z:84}),
guess:T.guess('Is Osgood lying?',[['cash','He’s working, for cash','Is he working'],['form','He copied an old form','Did he copy'],['q','Right answer. Wrong place','Or is it']]),
c1:T.talk(C.blue,K('osgood','worried',{arm:'phone'}),[['Osgood','I’ve paid in since I was 17.',"I've paid"],['Osgood','Is this CHARITY?','Is this']],{z:86}),
c2:T.talk(C.deep,K('merriweather','calm'),[['Ms. Merriweather','It isn’t what you’ve GOT.',"It isn't"],['Ms. Merriweather','It’s what you can still DO.',"It's what"],['','She’s got it on a mug.',"And she's"]],{z:78}),
c3:T.talk(C.blue,K('clementine','worried',{arm:'phone'}),[['Clementine','Dad says he’s got ONE doctor.','Dad says'],['Clementine','He’s got FIVE.',"He's got five"],['Clementine','He didn’t count the ones he doesn’t like.',"He didn't"]],{z:74}),
c4:T.talk(C.deep,K('osgood','happy',{arm:'phone'}),[['Mia','How are you managing?','How are'],['Osgood','Fine, thank you.','Fine'],['Mia','And who did your SOCKS?','And who']],{z:82}),
c5:T.talk(C.black,{who:'mia',mood:'calm'},[['The form','Do you have any pets?','do you have'],['Osgood','CLEMENTINE.',"he's put"],['','That’s his daughter.',"That's his"]],{z:82}),
end:T.cards(C.bad,'',[['no','One cup of tea','He can’t',"He can't make"],['star','Nine pianos','He has?',"And he's moved"],['form','His own writing','There it is',"And it's in"]]),
turn:T.turn(5,'Find the five','What was the <em>question?</em>','And then ask')};
