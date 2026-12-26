const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'nadiay',mood:m,...x});
module.exports={
h1:T.big(C.blue,[['500 people','Five hundred',170,Y,'pop'],['They read','They read',84],['They looked','They looked',84]]),
h2:T.talk(C.deep,A('happy'),[['A note','Can I bring my SISTER?','Can I bring'],['A note','Do you do WEDDINGS?','Do you do']],{z:96}),
h3:T.who(C.bad,A('calm'),[['“It’s funny.”',"It's funny",96],['“Nobody WRITES to me any more.”','Nobody writes',68,Y]]),
guess:T.guess('Why’s it so quiet?',[['seed','They can’t find the page',"Can't they"],['star','They don’t need to ask',"Don't they"],['mail','They ARE writing','Or are']]),
c1:T.steps(C.blue,'“beginner yoga Port Alder”',[['A gym',"There's a gym"],['A dentist',"There's a dentist"],['“Home”',"And there's a page"]]),
c2:T.talk(C.deep,A('worried',{arm:'phone'}),[['Nadia','The map says we’re OPEN!','He drove'],['Mia','Have we EVER been, on Thursdays?','Have we ever'],['Nadia','In 2021.','In twenty']],{z:80}),
c3:T.talk(C.blue,M('worried'),[['Mia','(She sits on her hands.)','She sits'],['Her mother','Is this a HOTEL?','Is this']],{z:100}),
c4:T.who(C.deep,M('worried'),[['BIG letters','Ruth made',110],['No button','And the button',96],['“I thought you didn’t WANT me.”','I thought',64,Y]]),
c5:T.sheet(C.blue,'Messages from the website',['Month','Messages'],[['Jan','9'],['Feb','4'],['Mar','0'],['Apr','0'],['May','0']],{marks:[[2,1,"And then it's",R],[4,1,"It's too",R]]}),
end:T.who(C.bad,M('worried'),[['60 nurses','A hospital',130],['3 studios. 2 answered.','They wrote',72,Y]]),
turn:T.turn(5,'Find the last','Write <em>yourself</em> a letter.','And then,')};
