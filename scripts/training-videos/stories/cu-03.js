const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.steps(C.blue,'Interview 1',[['They LOVE her!',"The first one's"],['$20 an hour',"It's twenty"],['5 minutes','It takes']]),
h2:T.who(C.deep,M('worried',{arm:'phone'}),[['Interview 2',"And then there's the second",92],['The lights go OUT','The lights',84],['🐓','a rooster',200,Y,'pop']]),
h3:T.talk(C.bad,A('quinn','calm',{arm:'phone'}),[['Ms. Quinn','Thank you. We’ll SEE.','Thank you'],['Mia','(Head. Table.)','Mia puts'],['','One of them isn’t REAL.','And one of']],{z:92}),
guess:T.guess('Which one’s real?',[['star','The perfect one','Is it the perfect'],['bolt','The terrible one','Is it the terrible'],['heart','Both of them','Or are']]),
c1:T.cards(C.blue,'Mia looks them up',[['house','A street',"This one's real?",'got a street'],['heart','A cat','on a filing cabinet',"It's got a cat"],['star','A logo','That’s all','got a logo']]),
c2:T.talk(C.deep,M('worried',{arm:'phone'}),[['Ms. Quinn','Tell me about yourself.','Tell me about yourself'],['Mia','I was BORN in St. Luke’s…','Well, I'],['','(The lights go OUT.)','And the lights']],{z:86}),
c3:T.talk(C.blue,A('quinn','calm',{arm:'phone'}),[['Mia','I’m very HARDWORKING.',"I'm very"],['Ms. Quinn','EVERYBODY says that.','Everybody'],['Ms. Quinn','Tell me about a TIME.','Tell me about a time']],{z:88}),
c4:T.who(C.deep,A('quinn','calm',{arm:'phone'}),[['“What’s your weakness?”',"What's your",72],['A question in a COAT',"It's a question",76],['“Will you TELL me?”','If something',84,Y]]),
c5:T.talk(C.blue,M('calm',{arm:'phone'}),[['Mia','WHO would I be working with?','Who would'],['Ms. Quinn','That’s a good question.','Miss Quinn thinks'],['The perfect one','👍','The other one']],{z:88}),
end:T.who(C.bad,M('happy'),[['By MIDNIGHT!','The perfect one wants',104],['Her wallet’s out',"Mia's got her wallet",84,Y]]),
turn:T.turn(5,'Find the last','Who <em>pays</em> whom?','And then ask')};
