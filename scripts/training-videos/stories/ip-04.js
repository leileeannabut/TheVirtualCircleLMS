const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.who(C.blue,A('dumont','happy'),[['A red sauce',"There's a red",96],['A secret for 90 YEARS',"It's been",74],['3 people know it','Three people',84,Y,'pop']]),
h2:T.cards(C.deep,'Three people know',[['who','Mrs. Dumont','It’s her sauce',"There's Missus"],['who','Remy','Her brother',"There's her"],['who','A priest','It’s a long story',"And there's a priest"]]),
h3:T.who(C.bad,A('dumont','worried'),[['A NEW sauce','And on Monday',90],['She tastes it','She tastes',90],['It’s HERS',"It's hers",130,Y]]),
guess:T.guess('Who told?',[['who','Remy','Was it Remy'],['key','The cook who left','Was it the cook'],['heart','Nobody. They GAVE it away','Or did']]),
c1:T.big(C.blue,[['A patent: 20 years',"A patent's",90],['A secret: for EVER','A secret can',110,Y,'pop'],['…or until TUESDAY','Or it can',90]]),
c2:T.steps(C.deep,'How do they keep it?',[['A safe',"There's a safe"],['A paper. They all sign','They all'],['Nobody in the back on a THURSDAY','And nobody'],['“Did you get the towel, honey?”','Did you get']]),
c3:T.talk(C.blue,A('dumont','worried',{arm:'phone'}),[['Mrs. Dumont','Where did Remy get the money for a BOAT?','Where did'],['Mia','What did you really SEE?','So what'],['Mia','A boat. And a door.','A boat.']],{z:72}),
c4:T.steps(C.deep,'Don’t throw anything away',[['Not an email','Not an'],['Not a bottle','Not a bottle'],['Make a list of EVERYTHING','So Mia']]),
c5:T.who(C.blue,M('worried'),[['Every form there is',"Mia's got",80],['The tea!','And she knocks',100],['The towel…','So she grabs',100],['And she STOPS','And she stops',84,Y]]),
end:T.who(C.bad,A('dumont','worried'),[['Since MONDAY',"Missus Dumont hasn't",100],['60 years of lunch',"It's been sixty",84,Y]]),
turn:T.turn(5,'Find the five','Read the <em>towel</em>.','And then,')};
