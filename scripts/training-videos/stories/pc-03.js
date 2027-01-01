const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'augusta',mood:m,...x}),K=(m,x={})=>({who:'clive',mood:m,...x}),L=(m,x={})=>({who:'lorna',mood:m,...x});
module.exports={
h1:T.who(C.win,A('happy'),[['A SPONSOR! It’s tea',"The podcast's got",82],['A code: 10% off',"And there's a code",86],['She reads it herself','Augusta reads',82,Y]]),
h2:T.who(C.deep,A('worried',{arm:'phone'}),[['Three weeks later','Three weeks',84],['How many used the code?','How many',74],['ZERO','Zero.',140,Y]]),
h3:T.who(C.bad,M('worried'),[['Not ONE person','Not one person',90],['And something else…',"And there's something",84],['They’ve SOLD OUT of tea',"They've sold out",80,Y]]),
guess:T.guess('Who bought the tea?',[['who','Somebody else','Was it somebody'],['moon','They forgot the code','Did our listeners'],['no','They tried, and it didn’t WORK','Or did they try']]),
c1:T.talk(C.blue,A('worried'),[['Augusta','Maybe it’s two thousand MACHINES.',"Maybe it's two"],['Mia','Ruth isn’t a machine.',"Ruth isn't"],['Mia','She sent you a SCARF.','She sent you']],{z:64}),
c2:T.who(C.win,L('happy',{arm:'phone'}),[['A clip: 40 seconds','I put out',84],['Shared 600 times',"It's been shared",88],['“I cried on the BUS”','I cried on',84,Y]]),
c3:T.steps(C.deep,'What did we promise?',[['3 ads, on 3 Tuesdays','Three ads'],['They did ALL of it','They did all'],['And the code works. It’s been TESTED','And the code works']]),
c4:T.talk(C.night,K('calm'),[['Augusta','I have a cup at four, when the clocks go.','I have a cup'],['Augusta','Use the code, tick ten.','Use the code'],['Clive','It’s PERFECT. What’s wrong with it?',"It's perfect"]],{z:72}),
c5:T.talk(C.blue,M('calm',{arm:'phone'}),[['Mia','I don’t want the codes that worked.',"I don't want"],['Mia','Have you got the ones that DIDN’T?','Have you got'],['Tea company','Oh my GOODNESS.','Oh my goodness']],{z:74}),
end:T.who(C.bad,A('worried'),[['The code works','The code works',92],['The ad’s perfect',"The ad's perfect",92],['And nobody USED it','And nobody',84,Y]]),
turn:T.turn(5,'Find the five','How would <em>you</em> spell it?','And then ask')};
