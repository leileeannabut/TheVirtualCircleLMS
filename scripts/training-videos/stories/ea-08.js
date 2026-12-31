const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(w,m,x={})=>({who:w,mood:m,...x});
module.exports={
h1:T.big(C.blue,[['7:40 AM',"It's twenty",150],['200 people','And two hundred',110],['From: MARIA',"It's from",120,Y,'pop']]),
h2:T.mail(C.deep,'Maria Chen','Dear all',[['I’m [leaving].',"I'm leaving"],['I can’t do this [any more].',"I can't"]]),
h3:T.who(C.bad,A('mchen','calm'),[['They’re CRYING','And people',90],['The BANK’s calling',"And the bank's",80],['Maria’s in the SHOWER',"And Maria's",68,Y]]),
guess:T.guess('Who wrote it?',[['lock','Somebody’s got in','Has somebody'],['warn','Somebody wants her gone','Does somebody'],['q','MARIA wrote it','Or did']]),
c1:T.sheet(C.blue,'Who can send as Maria?',['Name','Was it them?'],[['Maria','In the shower'],['Mia','NO. Checked. Twice']],{marks:[[0,1,"There's Maria"],[1,1,"And it wasn't",R]]}),
c2:T.who(C.deep,A('tomc','worried',{arm:'phone'}),[['First saved: February 9','First saved',62],['TWO years ago','That was two',96,Y],['The week of the TROPHY',"That's the week",66]]),
c3:T.talk(C.blue,M('calm'),[['Tom','DELETE it! Say that it’s FAKE!','Delete'],['Mia','We don’t KNOW that it’s fake.',"We don't"],['Mia','Let me CALL her.','Let me']],{z:92}),
c4:T.cards(C.deep,'One true line',[['form','The newspaper','line 1',"There's a newspaper"],['cash','The bank','line 2',"There's a bank"],['heart','Bernard','He’s crying',"There's Bernard"]]),
c5:T.talk(C.blue,M('worried'),[['Mia','It can’t send ITSELF.',"An email can't"],['Mia','What happened last NIGHT?','So what'],['IT','We moved everybody to the new system!','We moved']],{z:76}),
end:T.who(C.bad,M('worried'),[['They print at 9:00',"The newspaper's",84],['It’s 7:52',"It's eight",130,Y]]),
turn:T.turn(5,'Find the five','<em>Ask</em> her.','And then,')};
