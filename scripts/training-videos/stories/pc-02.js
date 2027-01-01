const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'augusta',mood:m,...x}),K=(m,x={})=>({who:'clive',mood:m,...x}),L=(m,x={})=>({who:'lorna',mood:m,...x});
module.exports={
h1:T.who(C.win,M('happy'),[['A new episode',"It's Tuesday",90],['Out at 6, like always','Mia put it',80],['ONE','One.',140,Y]]),
h2:T.talk(C.deep,K('worried',{arm:'phone'}),[['Clive','It’s five past seven.','At five past'],['Clive','My phone says TWELVE new episodes.','My phone says'],['Clive','So does my MOTHER’S.','So does my']],{z:76}),
h3:T.who(C.bad,M('worried'),[['900 people have got 12','Nine hundred',76],['Nobody’s recorded anything',"Nobody's recorded",68],['They only made ONE','They only made',84,Y]]),
guess:T.guess('Where did they come from?',[['lock','Somebody’s broken in','Has somebody'],['clock','They’re the OLD ones','Are they the old'],['phone','The phones are wrong','Or are the phones']]),
c1:T.who(C.blue,K('worried'),[['“Did I cut it up?”','Did I cut',84],['“I took out some ums”','I took out',80],['ELEVEN','Eleven.',120,Y]]),
c2:T.who(C.deep,A('calm',{arm:'phone'}),[['“That’s Lorna! In FEBRUARY”',"That's Lorna",70],['Why does my phone think it’s new?','So why does',66],['“It HEARD her”','It was there',88,Y]]),
c3:T.who(C.win,L('calm',{arm:'phone'}),[['“They’re MY words”',"They're my words",84],['“I spelled ‘pendulum’ wrong”','I spelled',68],['It’s STILL wrong',"And it's still",92,Y]]),
c4:T.talk(C.night,K('worried'),[['Clive','I moved it. On SUNDAY.','I moved it'],['Mia','And what did you do with the FEED?','And what did you'],['Clive','The what?','The what']],{z:80}),
c5:T.sheet(C.blue,'Episode 4',['The old list','The new list'],[['The Night Nurse','The Night Nurse'],['March 2','March 2'],['?','?']],{marks:[[0,1,'The same title',Y],[1,1,'The same date',Y],[2,1,"And then there's a line",Y]]}),
end:T.who(C.bad,K('worried'),[['He copied every word','He copied every word',76],['And every picture','He copied every picture',84],['Even the MISTAKES','He even copied',88,Y]]),
turn:T.turn(5,'Find the five','What couldn’t he <em>see?</em>','And then ask')};
