const {T,C,N,Y,P,G,R}=require('./kit.js');const M=(m,x={})=>({who:'mia',mood:m,...x}),A=(m,x={})=>({who:'andre',mood:m,...x}),H=(m,x={})=>({who:'hale',mood:m,...x});
module.exports={
h1:T.who(C.blue,A('happy'),[['This is Andre','This is',100],['Outside the bank',"He's outside",84],['With a CHECK',"And he's got",92,Y]]),
h2:T.steps(C.deep,'He’s checked it',[['The right name',"It's got the right name"],['The right number',"It's got the right number"],['“For your vehicle”','And the letter']]),
h3:T.who(C.bad,H('worried'),[['“STOP.”','Stop, says',190,Y,'pop'],['“Don’t cash it.”','Tell him',92]]),
guess:T.guess('What’s wrong with the check?',[['warn','It’s a fake','Is it a fake'],['cash','It’s too little','Is it too'],['q','It’s for more than the car','Or is it']]),
c1:T.talk(C.blue,A('worried',{arm:'phone'}),[['Andre','But it still STARTS!','But it'],['Mia','It isn’t about if she starts.',"It isn't"],['Mia','It’s a SUM.',"It's a sum"]],{z:86}),
c2:T.sheet(C.deep,'What was she worth?',['','Miles'],[['The report','92,000'],['Denise','61,000']],{marks:[[0,1,'Ninety',R],[1,1,"She's done",G]]}),
c3:T.talk(C.blue,A('happy',{arm:'phone'}),[['Andre','$13,400! There’s a blue TRUCK!','Thirteen'],['Mia','How much do you still OWE?','How much']],{z:86}),
c4:T.talk(C.deep,A('calm',{arm:'phone'}),[['Andre','Just my stuff.','Just my'],['Mia','WHAT stuff?','What stuff'],['Andre','Oh. A CELLO.','Oh.']],{z:100}),
c5:T.talk(C.black,A('happy',{arm:'phone'}),[['Andre','I don’t even need to SIGN anything!',"I don't"],['Andre','He’s such a NICE man.',"He's such"]],{z:86}),
end:T.who(C.bad,A('worried'),[['An operation, in September',"He's having",64],['Nobody’s talked about it',"Nobody's talked",64,Y]]),
turn:T.turn(5,'Find the last','Turn it <em>over</em>.','And then,')};
