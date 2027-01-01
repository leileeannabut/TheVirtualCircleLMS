const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),B=(m,x={})=>({who:'bram',mood:m,...x}),K=(m,x={})=>({who:'coco',mood:m,...x});
module.exports={
h1:T.cards(C.night,'Saturday, 5:00 AM',[['warn','The website','It’s down',"The website's"],['who','Sveta','She’s on a plane','The only one'],['q','A black window','It’s blinking',"And there's"]]),
h2:T.who(C.black,B('worried'),[['“Delete the','It says',84],['old photos”','the old photos',84,Y],['ENTER','He presses',120,R,'pop']]),
h3:T.cards(C.bad,'',[['pic','Old photos','All still there','The old photos'],['no','Every cake','Gone','Every cake'],['ok','The computer','“That’s fine.”','And the computer']]),
guess:T.guess('What went wrong?',[['q','The computer mixed them up','Did the computer'],['folder','He was in the wrong folder','Was he'],['type','It did just what he typed','Or did it']]),
c1:T.talk(C.night,B('worried',{arm:'phone'}),[['Bram','It’s BLINKING at me.',"It's blinking"],['Mia','Don’t type!',"Don't type"],['Mia','Read me what’s in front of the light.','Read me']],{z:70}),
c2:T.files(C.blue,'What’s in here?',[['logs','There are the logs','folder'],['old photos','There are the old','folder'],['photos  ???',"Isn't there",'q']],{hit:2,hitAt:"just called"}),
c3:T.big(C.black,[['Since 2:00 AM','since two',110],['214 times','Two hundred',170,Y,'pop'],['Nobody looked.','Nobody',90]]),
c4:T.talk(C.deep,K('worried',{arm:'phone'}),[['Coco','So get them out of the BIN.','So get'],['Mia','There isn’t a bin.',"There isn't"],['Coco','There’s ALWAYS a bin!',"There's always"]],{z:72}),
c5:T.talk(C.night,B('worried',{arm:'phone'}),[['Mia','Read it to me.','Read it to'],['Bram','Delete. Old. Photos.','Delete.'],['Mia','Now read it again. Slowly.','Now read']],{z:72}),
end:T.who(C.bad,B('worried'),[['The right words','He typed',84],['The right place','He was in',84],['The WRONG photos','And the wrong',90,Y]]),
turn:T.turn(5,'Find the five','What did it <em>hear</em>?','And then ask')};
