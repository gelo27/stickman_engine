// @ розмови англійською: дерева, де кожна репліка відповідає саме на попередню
// «= привід» — розділ; рядок без відступу починає розмову, кожен пробіл відступу — наступна репліка того, хто слухав. Кілька рядків з однаковим відступом — різні відповіді на ту саму репліку: звучить одна.
// @bold, @timid, @hot, @calm — так відповість лише людина такої вдачі; @friend — лише приятель; @hero — лише коли йдеться про гравця. <настрій/тон> — як сказати. Решта знаків — у Grammar.js. Дерева ті самі, що в ukTales.js
// Приводи: talk — про життя; saw.подія — бачив, що сталося з кимось; mine.подія — сталося зі мною; you — з тобою; did — це зробив я; caught — це зробив ти; rumor — переказали; recall — бачили обоє; hero — винен гравець; sorry, reproach — після сварки: yes — помиряться, no — ні
// call — розмова телефоном: чути лише одного, тож усі репліки його; bridge — слова перед власною пригодою у відповідь на чужу
export const TALES = `
= talk
They raised the rent on my spot by the wall.
 <surprised>Wait. You have to pay for the wall?
  You mean you've been standing here for free? For three years?
   I thought the wall belonged to everyone!
    It does. And somehow only one person pays for it.
   <scared>Shh! Nobody asked, so I kept quiet.
 By how much?
  Double. It was zero, now it's two zeros.
   That's robbery. For two zeros I'd rather stand in the sun.
   Try the fence. The first month is free.
 @hot <angry>Tell them the wall is crooked! They should be paying you!
  <sad>I did. They said I'm the crooked one.
Do you remember anything from before you showed up here?
 Nothing. Darkness, and then straight to pavement.
  Same here! So none of us ever went to school?
   <joyful>On the bright side, no homework.
   That explains why I can only count to three.
 A loading screen. A long one. With tips.
  What kind of tips?
   Do not stand near red barrels. I didn't read the rest.
    Too bad. They always put the important part at the end.
I saw a doctor. He says I have no muscles at all.
 Did he notice that you're a drawing?
  He did. He said that's no excuse.
   Strict. Mine at least prescribed an eraser.
 So what does he recommend?
  Stand more, fall less.
   And people pay for that?
    No. I fell over in his office and he felt sorry for me.
 @timid <scared>Oh no. Do I have any? Can you check?
  Let me see. No. But you carry it well.
Why are there so many red barrels in this town?
 They look nice.
  <surprised>They explode!
   Exactly. And it looks nice.
 Somebody puts them out every night. I heard footsteps.
  And you didn't look to see who it was?
   <scared/hesitate>I did. It was a barrel. It walked here by itself.
    That's it, I'm sleeping behind the fence tonight.
 @calm The barrels were here first. We're their guests.
  Then why do the guests always end up across the street?
   Because they have bad manners.
The unpainted one is running back and forth again. What is he looking for?
 The exit. They always look for the exit.
  Is there an exit?
   Yes. The little X in the corner of the screen. We can't reach it.
 Maybe he lost his car keys?
  He sank his car yesterday. What would he need the keys for?
   Fair point. Then he's looking for another car.
 @timid <scared>Don't look at him! He'll come over here!
  Too late. I already looked.
   <scared>Stand straight and smile. Maybe he'll walk past.
How do you eat breakfast without a mouth?
 I look at a sandwich. For a long time.
  Does that fill you up?
   No. But the sandwich is getting nervous.
   <joyful>Oh yes! Yesterday I looked so much I could hardly get up.
 How do you know I don't have one?
  I looked closely. Nobody here has one.
   <surprised>Then what are we talking with right now?!
    <scared/hesitate>Don't think about it. The last one who did went silent.
<excited/proud>I started going to the gym. Look at these arms!
 They're exactly as thick as yesterday.
  It's definition. You can only see it from the side.
   I'm looking from the side. I can't see you at all.
 <surprised>Wow! How much can you lift?
  Myself. Every time I fall down.
   <joyful>Then I'm in shape too! Six sets today already!
<sad>They won't give me a passport.
 Why not?
  They say there's no face in the photo.
   Did you tell them there isn't one in real life either?
    I did. Now they want it in writing. From the face.
 @hot <angry>Me neither! I had to retake the photo three times!
  And what did they say?
   <angry>Please don't blink. What am I supposed to not blink with?!
Have you noticed that time slows down sometimes?
 You mean when the unpainted one is aiming? Yes.
  So what do you do?
   <scared>I panic. Slowly.
   I have time to remember if I turned off the iron. I didn't.
 That's just the heat.
  No, I checked. There was a pigeon frozen in midair.
   The pigeon may have had its reasons.
Somebody left a car in the middle of the road again.
 They didn't leave it. That's how they park.
  <surprised>It's upside down!
   Saves the tires.
 I'd move it, but my license is just a drawing.
  Everyone here is just a drawing. Can you drive?
   Straight ahead, perfectly. Turns and I have a complicated relationship.
What do you do when the shooting starts?
 I lie down and pretend to be a crack in the pavement.
  Does it work?
   Too well. Last time they almost paved over me.
 @bold <excited/proud>I stand my ground. Let them be afraid of me.
  You stood your ground last time too.
   So? Somebody picked me up afterwards.
 I run wherever everyone else is running.
  What if everyone's running the wrong way?
   Then at least I'm not alone.
<joyful>I got a job. I'm a pedestrian now.
 But you already walk around here all day.
  Yes, but now it's official.
   Do you get vacation?
    I do. For two weeks I walk on a different street.
 How much does it pay?
  I don't have to fall down on Sundays.
   <surprised>Not bad! I don't even get that on holidays.
Why does it never rain here?
 They painted the sun and ran out of paint for the clouds.
  Then why did I buy an umbrella?
   For the debris. All sorts of things fall from the sky here.
 It did once. It rained cars.
  <surprised>What do you mean, cars?
   The unpainted one found a gun that lifts things up. And lets them go.
<scared/hesitate>I think somebody is controlling the unpainted one.
 Who?
  Someone big. With a mouse.
   <laughing>You're scared of someone with a mouse?
    You haven't seen what they do with the right button!
 Then who's controlling us?
  Nobody. We're just like this.
   <sad>That's a shame. I was hoping it was somebody's fault.
 @calm We're all controlled by something. For me it's lunch.
  And what does lunch say?
   It says it's time to go.
<tender>I met someone beautiful yesterday.
 How did it go?
  We stood next to each other for two hours. In silence.
   And then?
    <sad>It turned out to be a road sign.
     Cheer up. At least a sign knows what it wants.
 @friend <excited>Tell me everything! Who is it?
  Great posture, strong character, dressed in red...
   <confused/doubt>It's a fire hydrant, isn't it?
    <sad>Yes. But what posture!
It turns out my insurance doesn't cover explosions.
 So what does it cover?
  Me. It's about the size of a blanket.
   Well, that'll be handy in winter.
 What about falls?
  Only downward.
   That's something. People rarely fall up.
    You must be new here.
I still don't understand how we walk.
 You fall forward and keep changing your mind.
  <joyful>Brilliant! And how do you stop?
   You don't change your mind.
   With a wall. There's always a wall.
 Don't think about it or you'll forget how.
  <scared>Too late. Which leg comes after the left one?
   The other left one. That's how I do it.
I gave our street two stars.
 Why so few?
  One for the pavement, one for the wall.
   What about the people?
    <sad>The people pushed me yesterday.
 Generous. I'd give it one, and it would have a crack in it.
<sad>My internet went down.
 How are you holding up?
  It was hard at first. Then I saw the sky.
   What's up there?
    Nothing. It feels strange without any ads.
 @hot <angry>So what do we do now?! Talk to people?!
  We're talking right now.
   <surprised>Oh. Since when?
    For a minute now. You are doing great.
Have you noticed there isn't a single bench here?
 I have. I've been standing for four years.
  Why not sit on the ground?
   I've already been on the ground today. Three times.
 There was one. It got blown up.
  <surprised>The bench? Why?
   They say it was standing next to a barrel. Bad luck.
I bought a helmet. Just in case.
 So why aren't you wearing it?
  It won't go on. My head is too round.
   Then carry it around. Let them see you're prepared.
 @bold What for? Nothing can hurt my head anymore.
  <laughing>I can tell.
Somebody asked me yesterday what I want to be.
 What did you say?
  Alive. They wrote it down and left.
   Good plan. Simple but ambitious.
 Strange question. You already are somebody.
  <joyful>Thank you. Nobody's told me that in a long time.
   Don't get used to it. I just didn't know what to say.
How old are you?
 Three minutes. Counting from the last restart.
  Wow. You look five.
   It's the sun. And the explosions.
 @timid <scared>Why do you ask? Is this a test?
  No, I'm just making conversation.
   Well, be careful. I almost confessed to everything.
I signed up for a class. I'm learning not to fall.
 How's it going?
  The first lesson was canceled. The teacher fell.
   Good sign. At least he knows what he's talking about.
 What do they teach there?
  First, how to fall with style. Then, how to pretend you meant it.
   Oh, I can do that without a class.
Somebody was walking up a wall today. I saw it myself.
 <surprised>Right up the wall? With their feet?
  With their feet. They didn't even apologize to it.
   Poor wall. It's already holding everything up.
 @timid <scared>Did they climb over to our side?
  Not yet.
   <scared>Oh, I really don't like the word yet.
Would you like to be the main character?
 No. He's always running. I like standing.
  But he gets cars, a jetpack, a cannon.
   And I get peace and quiet. And a wall. Almost my own.
 For one day. Then I'd like to go back.
  What would you do?
   I'd walk up to myself and say hello. Nicely.
    <tender>That's lovely. I'd watch that.
Yesterday was a very quiet day.
 Completely quiet?
  Two explosions and one fight.
   Boring. I would have slept through it.
 <scared>Don't say that out loud!
  Why not?
   Because something always happens right after someone says it.
    <scared/hesitate>Then I'm silent. Very, very silent.
My phone died.
 So what now?
  I look at the blank screen. We have a lot in common.
   That's the saddest thing I've heard today.
 Find someone with a taser. It charges instantly.
  The phone or me?
   Whoever's closer.
What do you think is past the edge of the world?
 Nothing. I went there.
  <surprised>What's it like?
   Peaceful. But it's a long way down.
 @timid <scared>Don't go there! People come back completely different.
  Different how?
   The same. But from the very beginning.
The artist asked me to move away from the wall.
 Why?
  He says I'm blocking his work.
   Tell him you're his work too.
    I did. He was quiet for a long time. Then he apologized.
 @hot <angry>And you moved?!
  Half a step. My pride wouldn't go any further.
= saw.boom
Did you hear that explosion? I actually ducked.
 I did. My head is still ringing.
  That's not your head. That's your phone.
   <confused>Hello? No, the explosion is over. Call back later.
 Which one? There were a few today.
  The loudest one. The one that sent a car flying.
   Oh, that one. It was good. Seven out of ten.
 @timid <scared>Now I'm scared of everything red and round.
  Do you mean barrels or tomatoes?
   <scared>Tomatoes are suspicious too.
Something blew up again. I don't even duck anymore.
 Is that good or bad?
  That's experience.
   Well, my experience says run.
 @calm Back in my day even the grass was quieter.
= saw.fire
Did you see that? $to.n $to.was on fire right in the street!
 I did. Everyone yelled for water and took out their phones.
  And you?
   I yelled the loudest. That's help too.
   <sad>I was filming. I feel bad now. But it came out great.
 So how is $to.he?
  $to.he ran in circles until it went out. Says it wakes you up.
   After that I'd stay away from teapots for a month.
 @timid <scared>Is it contagious?
  Not if you don't hug.
$by.n set $to.a on fire! In front of everyone!
 On purpose?
  Says it was to see if the flamethrower works.
   And does it?
    It does. $to.n can confirm.
 I've always said: don't stand next to $by.a.
  So where should I stand?
   Behind me. No, not behind me. Over there.
= saw.fly
Did you see $to.n fly?
 I did. Beautiful arc, terrible landing.
  Who lands on their face?
   Someone who doesn't have one. Nothing to lose.
 No, I was looking the other way. Was it far?
  All the way across the road. Against the light.
   <joyful>How convenient! I should try that. No, I shouldn't.
= saw.zap
$to.n got zapped! You should have seen the moves.
 And who asked for that dance?
  A taser. It doesn't take no for an answer.
   I know the type. Then they step on your feet.
 Is $to.he okay?
  Yes. But now spoons stick to $to.him.
   Handy. You'd never lose one in a cafe.
= saw.web
Somebody wrapped $to.a in web from head to toe.
 How is $to.he doing in there?
  Very quiet. Ripening, I guess.
   Into what?
    A very angry butterfly.
 Was it the unpainted one again?
  Who else? That's how he says good morning.
   Shh. He could be on the roof.
= saw.held
$to.n $to.was hanging in the air! No rope, no nothing!
 For how long?
  Until the one with the gun got bored.
   And then?
    And then gravity came back from lunch.
 Maybe $to.he likes it up there?
  $to.he kept yelling put me down.
   That's what I yell when I'm having fun.
= saw.fight
$by.n and $to.n had a fight! I saw the whole thing!
 What about?
  Nobody remembers. But it was a matter of principle.
   That's how traditions are born.
 Who won?
  They both lost. They just took turns.
   Fair enough. I respect that.
 @bold Why didn't anyone call me?
  To break it up?
   <excited/proud>To win it!
Two people were fighting and everyone just stood and watched.
 You too?
  Me too. But I watched with disapproval.
   Disapproval is powerful. I'd feel ashamed already.
= saw.ko
$to.n $to.was lying in the street and not getting up.
 Was it a nap or a knockout?
  A knockout. But a very restful one.
   <sad>I'm jealous. I never sleep that well.
 Did you help at least?
  I stood nearby and shook my head.
   That's support too. The moral kind.
$by.n knocked $to.a out with one punch!
 One? Then what were the others for?
  The others were spares. Not needed.
   Very efficient. Scary, but efficient.
 @timid <scared>And where is $by.he now?
  <scared/hesitate>Don't turn around.
   <scared>You're joking? Tell me you're joking!
= saw.crash
$to.n drove into a wall!
 How's the wall?
  Still standing. It's used to it.
   That wall is the safest driver on this street.
 Did the brakes fail?
  No. They were just forgotten.
   It happens. I also forget which pedal is the nice one.
Somebody braked so hard that the bumper kept going without them.
 How far did it get?
  To the next traffic light. It's waiting for green.
   At least someone here knows the rules.
= saw.shot
There was shooting here! Did you hear it?
 I did. I hid behind a barrel.
  <scared>A red one?!
   <confused>What's wrong with a red one?
    I'll explain later. Just step away. Slowly.
 Who got hit?
  $to.n. Now $to.he says there's a draft in $to.his chest.
   Tell $to.him to breathe gently, or it'll whistle.
 @calm People used to argue with words. Slower, but no holes.
= saw.swim
$to.n fell in the water. Right off the edge!
 Can $to.he swim?
  Now, yes. Water is a fast teacher.
   It taught me three times. I'm still failing the class.
 Is it deep there?
  Ask the fish. They still haven't recovered.
= saw.jet
$to.n is flying with a jetpack! A real one!
 And I'm still walking like it's the last century.
  You fall over when you walk. Picture yourself up there.
   I did. Thanks, I'll walk.
 Where is $to.he going?
  Up. I don't think there's a plan after that.
   There will be one when the fuel runs out.
= saw.hit
$by.n hit $to.a! Just like that, without a word!
 Maybe that's how they say hello?
  With a fist to the jaw?
   Every family has its traditions.
 And what did $to.n do?
  $to.he stood there thinking of a comeback.
   And?
    Nothing. $to.he went away to keep thinking.
 @hot <angry>I would never put up with that!
  Last time you hid behind me.
   That wasn't fear. That was tactics.
= saw.fell
$to.n fell over on flat ground!
 Everyone falls there. That spot is cursed.
  It's ordinary pavement.
   Exactly! Ordinary. Nobody suspects a thing.
 You think it's funny?
  A little. I fell there myself an hour ago.
   <laughing>So that's why you stand there! Waiting for the next one!
= saw.runover
$to.n got hit by a car!
 At a crosswalk?
  There are no crosswalks here.
   Oh, right. Then technically it's nobody's fault.
 How is $to.he?
  $to.he got up and yelled at the tire.
   Good. You have to be firm with tires.
$by.n ran over $to.a and didn't even stop!
 Maybe $by.he didn't notice?
  The car bounced twice!
   Well, the roads here aren't great either.
= saw.jacked
$by.n pulled $to.a out of the car and drove off!
 What about the alarm?
  It was screaming. I mean, the owner was.
   The most reliable kind. Doesn't stop the car, though.
 <surprised>How rude! So now what?
  Now $to.n walks. They say it's healthy.
   For the heart, yes. For the nerves, no.
= mine.fire
I was on fire today. Right up until I wasn't.
 <surprised>Real fire?
  Real fire. Now I know how toast feels.
   <tender>Poor thing. Did anyone bring water?
    They gave me advice. It was dry.
 At work? I'm burned out too.
  No! Literally! With flames!
   <surprised>Oh. Sorry. I thought you were just tired.
= mine.hit
Somebody hit me today. For no reason!
 No reason at all?
  Well, I did say that somebody walks funny.
   Was it true?
    <sad>It was. That's why it hurt.
 Does it hurt?
  Only my pride. And my elbow. And my pride again.
   <tender>Pride heals. Take care of that elbow.
 @hot <angry>Who was it?! Show me!
  <scared/hesitate>Over there. The big one.
   You know, violence is not the answer.
= mine.ko
I got knocked out today. One punch.
 So what's it like on the other side?
  Dark, quiet, and nobody pushes you.
   Sounds like a vacation.
 How long were you out?
  No idea. When I got up, there was a pigeon sitting on me.
   <tender>It was probably guarding you.
= mine.zap
I got zapped. I'm still twitching.
 Oh, I thought you were dancing.
  <sad>Everyone did. They even clapped.
 Try charging your phone off yourself.
  I did. Now the phone's at a hundred and I'm at two.
   You should lie down on a socket. I mean, no. Just lie down.
= mine.web
I got wrapped in a web today.
 <surprised>Ew! Is it sticky?
  Very. I still get stuck to doors.
   Look on the bright side: you never need to hold a door again.
 How did you get out?
  I didn't. The web just got tired of me.
   I can see why. I mean, I'm sorry to hear that.
= mine.held
Somebody lifted me into the air and didn't even ask!
 Was the view nice, at least?
  For two seconds. Then I saw the ground.
   It always ruins the view.
 What for?
  To throw me at somebody.
   <surprised>And did it hit?
    <sad>It did. We're not on speaking terms now.
= mine.fly
I flew today. Without a plane.
 How was the service?
  They served pavement.
   Same as my last flight. I even got seconds.
 Did you go far?
  Over the fence. With a stopover at a lamp post.
   Long trip. You should get bonus miles for that.
= mine.shot
I got shot today. Look, here's the hole!
 Where? I don't see anything.
  That's because you're looking through it.
   <surprised>Oh. Nice view from here.
 @friend <angry>Who did this? I'll give them a piece of my mind!
  They're armed.
   Then I'll write a letter. Unsigned.
= mine.runover
A car hit me today.
 Did you look left and right?
  I did. It came from above.
   <confused>The rules don't say anything about above.
 What did the driver do?
  Honked. Afterwards.
   How polite. Most don't even do that.
= mine.fell
<sad>I fell over today in front of everyone.
 I'm sure nobody noticed.
  Three people filmed it.
   Well, three isn't everyone.
 It happens. I fell this morning before I even got up.
  How does that work?
   It's a gift. You can't explain it.
= mine.swim
I fell in the water today.
 Refreshing?
  For two seconds. Then you remember you can't swim.
   So what did you do?
    I learned. Very fast. Very ugly.
 Didn't your paint wash off?
  It held. The artist didn't cut corners.
= mine.crash
I crashed the car a little today.
 What do you mean, a little?
  The steering wheel is fine.
   And the rest?
    The rest is fine too. It's just in different places.
 Your car?
  It is now. The owner took one look and said keep it.
   <joyful>Congratulations on your new car!
= mine.jacked
<angry>Somebody took my car! With me still in it!
 Why didn't you hold on?
  I did. To the steering wheel. It left too.
   The wheel always sides with the car.
 Did you report it?
  I did. They asked what it looks like. I said four wheels, leaving without me.
   That describes half the cars in town.
= mine.fight
I got into a fight today.
 Who won?
  We agreed that I did.
   Who's we?
    <sad>Me and myself.
 @calm I hope it was worth it.
  No. We never found out what it was about.
= mine.jet
<excited>I flew a jetpack today!
 <surprised>What was it like?
  Wonderful! Until I remembered I had to land.
   Landing and falling are almost the same thing.
= you
I saw it when $E. How are you?
 <tender>Thanks for asking. Everyone else just filmed it.
  <sad>I filmed it too. But respectfully.
   Send it to me. I want to know if I looked good.
 Surviving. Sleeping badly, falling well.
  <tender>Hang in there. If you need me, I'm close by. Around the corner.
 @bold <excited/proud>It was nothing! That sort of thing makes me stronger.
  Your knee is shaking.
   It's shaking with pride.
 @timid <scared>Don't remind me. I just stopped shaking.
  <tender>Sorry. Want to just stand here quietly?
   Yes. Just don't go anywhere.
 @hot <angry>And you couldn't help?!
  I was helping with my eyes.
   <angry>So that's who was staring a hole in my back!
Wait, is it true what they say, that $E?
 <surprised>Everyone knows already?
  Even the pigeons.
   Great. I'll have to move to the other side of the street.
 <scared/hesitate>No. That was someone who looks a lot like me.
  Everyone here looks alike. But only you scream like that.
   <sad>Fine. It was me. Just don't tell anyone.
Oh, $you.v! They say $E. Tell me everything!
 There's nothing to tell. It hurt, and then it stopped.
  That's it? I was expecting drama.
   <sad>The drama is in my knee. It still aches.
 @bold <excited/proud>Have a seat. It's a long and heroic story.
  There's nowhere to sit.
   Then the short version: I survived.
Feeling better? I was there when $E.
 Almost. I still jump at loud noises.
  Boo!
   <angry>Why would you do that?!
    <laughing>Sorry. I had to check.
 Yes. The doctor told me not to worry.
  Is it working?
   No. Now I worry that I'm worrying.
= did
I have to confess: $E.
 <surprised>What for?
  My hand did it. I just didn't stop it.
   Then keep it in your pocket.
    I have no pockets. That's where all my problems start.
 @timid <scared>And... you're not angry with me, are you?
  No. Not yet.
   <scared>That was a very long yet.
 @hot Good for you! It was about time!
  Thanks. Too bad $to.n doesn't see it that way.
Between you and me, $E. And I'm not sorry.
 You should be.
  <sad>Fine. I'm a little sorry. In my left knee.
 Good to know. I'll keep my distance.
  From me?
   From your news.
<sad>You know, I keep thinking about the time $E.
 Is that your conscience?
  Maybe. It itches somewhere between my ribs.
   Then scratch it. Or better, apologize.
 @calm What's done is done. Just don't do it again.
  <sad>I won't. At least not before Sunday.
= caught
I was there when $E.
 That was an accident.
  I watched the whole thing. You were taking aim.
   It was a very careful accident.
 @hot <angry>So what? Are you going to tell on me?
  I already did. I told the wall. It took my side.
 @calm Yes. I already apologized. In my head.
  Say it out loud. It travels better.
   <sad>All right. Sorry, $to.v. Can you hear me? No, can't hear me.
Why did you do it? I was there when $E.
 <sad>I don't know. I had a bad day.
  Now $to.n is having one too.
   <sad>Okay. I'll go and apologize. Slowly.
 @bold Somebody had to do it.
  Nobody had to. I checked.
= rumor
$src.n says that $E. Did you hear?
 Did $src.n actually see it?
  That's what $src.he says. But $src.he also saw a dragon yesterday.
   Well, I saw the dragon too. It was a small one.
 I did. But I heard there were three bears too.
  The bears came later.
   I always miss the best part.
 @calm A rumor is like a ball. By the time it rolls here, it has changed.
They say $E.
 Who says?
  Everyone. I mean, one person, but three times.
   Three times is statistics.
 Stranger things have happened on this street.
  True. Nothing surprises me anymore, except silence.
   <scared>When it goes silent, that's when we run.
Did you hear the news? $E.
 Everyone knows that already. Even the wall.
  The wall? Who told the wall?
   Everyone tells the wall. It's a good listener.
 Is that true?
  I heard it from someone you can trust.
   Who?
    I can't say. It's a secret. I've told everyone so.
Just between us: $E.
 <scared>Why are you whispering?
  Because it sounds more important that way.
   <scared/hesitate>It really does. I'm scared already.
 You're the third person who told me that.
  <sad>You can't trust anyone with a secret.
= recall
I still can't forget how $E.
 Me neither. The worst part is that we just stood there.
  What could we have done?
   Moved away. Farther. Faster.
 I was standing closer. I still dream about it.
  How does the dream end?
   You fall on my foot.
Remember when $E?
 How could I forget? I've told three people already.
  What did they say?
   <angry>They said I made it up. They were standing right there!
 @timid <scared>I remember. Can I please stop remembering?
  <tender>Sorry. Let's talk about something calm. Like concrete.
   <tender>Thank you. Concrete helps.
You were there too when $E, right?
 I was. And you screamed louder than anyone.
  I was warning people!
   You were screaming mommy.
    I was warning my mommy.
 <sad>Unfortunately. I'd love to forget it.
  They say a good bump on the head helps.
   Well, those are easy to find around here.
Every time I walk past there, I remember how $E.
 I go around that spot. Just in case.
  Come on. Lightning never strikes twice.
   Tell that to the ones it hit three times.
= hero
$E! In broad daylight!
 I'd expect worse from him.
  Yesterday he stood there hitting a wall for half an hour.
   <surprised>Who won?
    The wall. It's still there. Very proud.
 Where are the police?
  We don't have police. We have disapproval.
   Then I disapprove. Loudly. Once he's gone.
Do you think the unpainted one is mean, or just bored?
 Bored. Maybe nobody told him we're alive.
  <scared/hesitate>So go and tell him.
   <scared>You tell him. I like being alive.
 Yesterday he helped somebody get up.
  <surprised>No way! And then?
   Then he knocked them over again. But it was a lovely start!
Be careful around him. I was there when $E.
 @bold Let him try that with me!
  <scared/hesitate>He's standing right behind you.
   <scared>What?! Oh, you're joking. Very funny.
 How do I recognize him?
  He's the only one with no color. And everyone runs away from him.
   That's easy. I'll just run with everybody else.
= sorry.yes
$you.v, I'm sorry. I lost my temper.
 <tender>It's okay. I'm no angel either.
  Friends?
   <joyful>Friends. But no hugs, my rib is still fresh.
 That took you a while.
  I was rehearsing. In front of the wall.
   What did the wall say?
    It said you'd forgive me.
     <tender>Smart wall. I forgive you.
= sorry.no
$you.v, can we make up?
 Maybe. But not today. Today I'm still angry.
  What about tomorrow?
   Tomorrow we'll see how you behave.
 @hot <angry>No! I'm not done telling you off!
  So go ahead.
   <angry>I... forgot what I wanted to say! But it was very insulting!
= reproach.yes
<angry>Oh, $you.v. My rib remembers you.
 <sad/gentle>I'm sorry. I really went too far.
  At least you admit it. All right, it's forgotten.
   And the rib?
    The rib will think about it.
<angry>$you.v, is there something you want to say to me?
 <sad/gentle>Yes. I'm sorry. I thought you wouldn't notice.
  You hit me. That's hard to miss.
   <tender>I owe you lunch. An imaginary one, but filling.
    <joyful>Deal. But I pick the dessert.
= reproach.no
<angry>$you.v, you owe me an apology.
 <angry>For what? You started it!
  And I finished it! That's a completely different thing!
   <angry>That's it. I'm not talking to you.
    You're talking to me right now!
     <angry>Well, now I'm really not.
 @calm I'll think about what you said.
  When?
   When you leave.
= call
Hello! Yes, I'm here. I'm standing by the wall.
 No, the other wall. The straighter one.
  What do you mean, there are two? Tell me what yours looks like.
   Gray? Mine is gray too! Wave your hand!
Mom, I'm eating. Yes, three times a day.
 No, still no mouth. I look at the food.
  Mom, I didn't lose weight. I've always been a line.
   Okay. Yes. I'll wear a hat. Love you too.
Hello, is this the insurance company? I had another explosion.
 No, this is a new one. That one was on Tuesday.
  Yes, I was standing next to it. No, not on purpose.
   What do you mean, the barrel was my choice?!
Hello, is this the pizza place? Where's my delivery guy?
 What do you mean, he flew away? Where to?
  Is the pizza with him? Well, at least it gets some air.
   One more, then. But tell him to take the long way around.
Listen, he's here again. The unpainted one.
 Nothing. He's walking around and looking. It's suspicious.
  No, I'm being quiet. He's far away. I think.
   <scared>Oh no, he turned around! Bye!
I can't talk, I'm at work.
 I'm a pedestrian. Yes, I walk. No, it's harder than it looks.
  Yesterday somebody walked the wrong way and everything stopped.
   Okay, here comes the boss. I have to look busy.
Yes, I got your photo. It's very nice.
 No, I can see it's a person. A circle and some sticks.
  Oh, it's you! Of course, I knew it right away.
Hello, is this the repairman? My knee is squeaking.
 No, not a door. A knee. Mine.
  Restart it? How do I restart myself?
   Fall down and get up? Oh, I can do that!
= bridge
That's nothing.
You think that's bad?
It could be worse.
`;
