const {T,C,N,Y,P,G,R}=require('./kit.js');const W=(who)=>(m,x={})=>({who,mood:m,...x}),M=W('mia'),A=W('pilar'),D=W('dario'),H=W('thorne');
module.exports={
h1:T.who(C.night,A('worried',{arm:'phone',day:0}),[['Friday night',"It's Friday",72],['The phone’s ringing',"and the phone's",76],['“They’ve taken my SON.”',"They've taken",92,Y]]),
h2:T.who(C.deep,D('worried',{arm:'phone'}),[['Saturday','On Saturday',72],['“I had the blue jacket on.”','I had the blue',88,Y],['He only says it ONCE','He only says',72]]),
h3:T.cards(C.bad,'Monday, in court',[['law','The prosecutor','reads it out','the prosecutor','Every word',R,'Word for word']]),
guess:T.guess('How did they know?',[['talk','His mother told somebody','Did his mother'],['q','The police guessed','Did the police'],['who','Somebody else was listening','Or was somebody']]),
c1:T.talk(C.blue,M('calm',{arm:'phone'}),[['Pilar','I’ll tell you what happened!',"I'll tell"],['','Please don’t.',"please don't"],['','Tell me his full name.','Tell me his']]),
c2:T.sheet(C.deep,'In custody',['Row','Name'],[['7','Reed, M.'],['8','Rey, Paul'],['9','Reyna Soto, Dario']],{marks:[[2,1,'And there he is',Y]],end:['He isn’t on the list… or is he?',"He isn't",64]}),
c3:T.cards(C.blue,'Who needs him?',[['form','A job','',"He's got a job"],['heart','His gran','',"He's got a grandmother"],['who','The under-7s','They run like bees','And he coaches']]),
c4:T.talk(C.deep,H('worried',{arm:'phone'}),[['Dario','I need to explain…','I need'],['Ms. Thorne','STOP!','Stop!'],['Ms. Thorne','Tell me about the weather.','Tell me about']]),
c5:T.who(C.black,W('ruben')('think'),[['A camera, across the street',"There's a camera",76],['It keeps SEVEN days','It keeps',80],['It’s been TWO',"And it's been",104,Y]]),
end:T.who(C.bad,A('worried'),[['She didn’t tell a soul',"Pilar didn't",76],['She was ALONE','She was alone',88],['And they had every word','And they had',84,Y]]),
turn:T.turn(5,'Find the five','Who else was <em>there?</em>','And then ask')};
