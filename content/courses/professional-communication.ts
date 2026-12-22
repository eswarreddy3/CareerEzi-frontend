// Professional Communication (11 lessons)
// Course 4 of 9 in the Professional Skills domain. Written for CareerEzi.
// Diagrams served from /public/professional_communication_images/image_*.png,
// drawn by course-import-tools/figures (figs/professional_communication.py).
// Course id: "professional-communication"  →  registered in content/index.ts
//
// The course, levels and lessons are created by the backend's
// seeds/seed_professional_skills.py; lesson `order` is global across the course,
// so it must match the keys below exactly.
//
//   Listen & Understand
//     1  How Communication Works & Where It Breaks
//     2  Words, Tone & Body Language
//     3  Active Listening
//     4  Asking Good Questions
//   Speak & Connect
//     5  Speaking with a Clear Structure
//     6  Interpersonal Skills & Building Rapport
//     7  Giving & Receiving Feedback
//     8  Being Assertive & Saying No
//   Handle Harder Conversations
//     9  Handling Difficult Conversations
//    10  Communicating Across Cultures & Remote Teams
//    11  Communicating with Managers & Stakeholders

const professionalCommunicationContent: Record<number, string> = {
1: `# How Communication Works & Where It Breaks

You said it clearly. They heard something else. Most problems at work are not caused by bad people or bad ideas, but by a message that changed on its way from one head to another.

![Six steps a message goes through, and how it can break at each one](/professional_communication_images/image_1.png)

## The Journey of a Message

A message begins as an idea. You turn it into words, send it by speech, email or chat, and the other person turns the words back into an idea. At every step, something can be lost. The only way to know what arrived is to look at the reply.

:::scenario
**"Send it soon"**
On Monday a manager tells Tarun, "Please send the report soon." Tarun thinks "soon" means this week. The manager meant today, because a client call is on Tuesday. Nobody was careless. One word had two meanings, and neither of them checked.
Better: "Please send me the report by 5 pm today. I need it for a client call tomorrow."
:::

## Five Common Causes

| Cause | Example | Repair |
|---|---|---|
| Vague words | "Soon", "a few", "properly" | Give a time, a number or an example |
| Hidden assumption | "You know the format, right?" | Say it, or show a sample |
| Technical language | "The API is down" to a shopkeeper | Use words the listener uses |
| Wrong channel | A complaint sent by group chat | Talk to the person directly |
| Bad moment | Explaining while they are rushing out | "Is this a good time?" |

## Choose the Right Channel

- **Talk** when it is urgent, sensitive or likely to need discussion.
- **Write** when people need details, a record or time to think.
- **Do both** when it matters a lot: talk first, and then send a short summary.

## Check Without Insulting

"Did you understand?" nearly always gets a "yes", even when the answer is no. Try these instead:

1. "Let me check that I explained it well. What will you do first?"
2. "Which part should I go over again?"
3. When you are the listener: "So I'll call the supplier today and tell you the price. Is that right?"

:::insight
**The speaker shares the responsibility**
If someone misunderstands you, "But I told them!" does not solve anything. Ask yourself, "What could I say differently so that this doesn't happen again?" That one habit will improve your communication more than any new vocabulary.
:::

:::mistake
**Saying more when they don't understand**
Repeating the same words more loudly, or adding ten details, rarely helps. Change the words, draw a picture or give an example.
:::

:::challenge
**Try this today**
Notice one vague word in your messages, such as "soon", "later", "some" or "properly". Replace it with a time, a number or an example.
:::

:::quiz
You explained a task to a new teammate. What is the best way to check?
- "Did you understand?"
- "It's easy, isn't it?"
- "What will you do first?" ✓
- Send the same message again
:::

## Summary

- A message can break when you think it, say it, send it, or when they receive and interpret it.
- Use times, numbers and examples in place of vague words.
- Ask questions that show what they understood, not only whether they did.
`,

2: `# Words, Tone & Body Language

Think of someone saying "Fine" when they are clearly not fine. You understood them perfectly, and it wasn't because of the word. People listen to your words, your voice and your body together.

![The same sentence with three different meanings, depending on which word is stressed](/professional_communication_images/image_2.png)

## Three Channels at Once

- **Words** carry facts, instructions and names.
- **Tone** carries attitude: calm, impatient, friendly or bored.
- **Body** carries interest and feeling: face, eyes, posture and distance.

When they agree, you are easy to believe. When they disagree, people notice the difference and begin to doubt you.

:::note
**A popular myth**
You may read that "93% of communication is non-verbal". The figure comes from small studies from the 1960s, about how people judge feelings from single words. It was never meant for all communication. An email, a lecture or a set of instructions depends mostly on words. Tone and body matter a lot, but nobody can give you one percentage.
:::

## Tone in Speech

The same request can help or hurt:

| Sentence | Impatient tone | Friendly tone |
|---|---|---|
| "Can you send it again?" | "You did it wrong" | "I've lost the file" |
| "What do you mean?" | "That's silly" | "Please tell me more" |
| "Okay." | "I give up" | "Agreed" |

If a sentence could be misheard, add a few words that remove the doubt: "Can you send it again? I can't find it in my inbox."

## Tone in Writing

A reader can't hear your voice, so short messages may seem colder than you intended. "Send the file." sounds like an order. "Could you send the file when you're free?" does not. Read the message once as if you were tired and busy, and you will hear how it may sound.

## Body Language Worth Practising

1. Turn your body towards the person, and not only your head.
2. Keep your phone out of your hand.
3. Nod now and then to show that you are following.
4. Keep a comfortable distance. If they step back, don't step forward.
5. Let your face match your message.

## Reading Others Carefully

Look for a **change** from a person's normal behaviour, and for **several signs together**. One sign proves nothing. Someone who avoids eye contact may be shy, tired, neurodivergent or simply being respectful in the way they were taught.

:::scenario
**Ask, don't guess**
During a call, Salma notices that her usually cheerful teammate is giving one-word answers. She doesn't decide that he is angry with her. After the call she writes, "You seemed quieter than usual today. Is everything okay?" His child had been ill all night. It had nothing to do with her.
:::

:::mistake
**Using sarcasm at work**
"Great job, really" can be a joke between friends. At work, and even more in writing, someone will take it seriously or feel insulted. Say what you mean.
:::

:::challenge
**Try this today**
Say "I need to talk to you about this" in three ways: worried, excited and angry. Ask a friend to guess each one. What did you change?
:::

:::quiz
A colleague says "I'm happy to help" in a flat voice, looking at the clock. What is a sensible response?
- "Is now a bad time? I can come back later." ✓
- "You're lying to me."
- Ignore everything except the words
- Tell others that they are unhelpful
:::

## Summary

- Words, tone and body work together, and people notice when they disagree.
- In writing, add a few words so that the tone is clear.
- Look for changes and groups of signs, and ask before you conclude.
`,

3: `# Active Listening

Most of us think we are good listeners. Then someone asks, "What did they just say?" and we realise that we were preparing our reply. Listening is a skill, and it is rarer than speaking well.

![Five steps of active listening: attend, let them finish, reflect, ask and confirm](/professional_communication_images/image_3.png)

:::definition
**Active listening**
Giving someone your full attention, trying to understand what they mean and feel, and showing it by reflecting, asking and confirming, before giving your own opinion.
:::

## Why It Pays

- You make fewer mistakes, because you hear the whole instruction.
- People tell you more, including problems you need to know about early.
- People listen to you in return.
- In interviews and group discussions, it is one of the easiest skills to notice.

## The Five Steps

**1. Attend.** Close the laptop halfway, put the phone face down and look at them. If you can't listen now, say so: "I want to hear this properly. Can we talk in ten minutes?"

**2. Let them finish.** Wait for two seconds after they stop. People often say the most important thing after the pause.

**3. Reflect.** Say the main point in your own words: "So the design is fine, but the date worries you."

**4. Ask.** "What happened next?" "What would help most?"

**5. Confirm.** Repeat what has been agreed: who, what, when.

:::scenario
**The same conversation, twice**
Colleague: "I'm not sure I can finish the testing. There's so much coming in."
Poor listening: "Don't worry, you'll manage! Anyway, did you see the match?"
Active listening: "A lot is coming in. Which part is hardest to fit?" "The client's new requests." "So if someone else took those, you could finish the testing by Friday?" "Yes, definitely."
The second conversation took twenty seconds longer, and it solved the problem.
:::

## Habits That Get in the Way

| Habit | What to do |
|---|---|
| Interrupting | Write down your point, and wait |
| Solving too early | Ask, "Do you want ideas, or do you just want me to listen?" |
| Turning it to yourself ("That happened to me too!") | Stay with their story first |
| Pretending to follow | "Sorry, I lost you after the second step." |
| Judging the speaker's accent or clothes | Return to what they are saying |

## Listening to Instructions

When a manager gives you a task, note four things: **what** is needed, **why**, **by when**, and **what "done" looks like**. If one is missing, ask. Then repeat it in one sentence. It takes ten seconds and can save two days.

:::tip
**On online calls**
It is easy to look attentive while reading email. Keep only the meeting window open, take short notes by hand, and use the person's name when you respond.
:::

:::mistake
**Listening only for mistakes**
If you listen in order to win, you will miss what is useful. Try to understand the point well enough that the other person would say, "Yes, that's what I mean." Then disagree if you still do.
:::

:::challenge
**Try this today**
In your next conversation, don't give your opinion until you have reflected their point once and asked one question. Notice what changes.
:::

:::quiz
A friend tells you about a bad day. What is usually the best first response?
- "That's nothing. Listen to what happened to me."
- "That sounds tiring. What was the worst part?" ✓
- "You should have planned better."
- "Just forget about it."
:::

## Summary

- Give full attention, wait, reflect, ask and confirm.
- Don't solve or judge until you have understood.
- For instructions, catch what, why, by when and what "done" looks like.
`,

4: `# Asking Good Questions

People who ask good questions learn faster, avoid mistakes and make others feel heard. Yet many new employees stay silent because they fear looking foolish. A clear question almost never looks foolish. A wrong result does.

![Types of questions with their use and an example](/professional_communication_images/image_4.png)

## From Wide to Narrow

Think of a funnel. Begin with **open** questions to see the whole picture. Use **probing** questions to look deeper. Finish with **closed** questions to confirm the facts.

:::scenario
**A support call**
"What happened when you tried to pay?" (open)
"You said it stopped. What did you see on the screen?" (probing)
"Was the money taken from your account?" (closed)
"So the payment failed twice, and one amount was taken. Is that right?" (confirming)
Four questions, and the problem is clear.
:::

## Asking for Help at Work

A good request for help shows what you have already done.

| Weak | Strong |
|---|---|
| "It's not working. Please help." | "I'm trying to export the report. I followed the guide, but I get an error at step 4. Here is a screenshot. Have you seen this before?" |
| "What should I do?" | "I see two options, A and B. I prefer A because it's quicker. Do you see a problem with it?" |

Collect small questions and ask them together, so that you don't disturb someone six times. Ask at once if the matter is urgent or a mistake could cause damage.

## Questions That Sound Like Attacks

"Why did you do that?" often makes people defend themselves. Ask about the thing, not the person:

- "Why didn't you test it?" becomes "What did the testing cover?"
- "Why is this late?" becomes "What slowed this down, and what would help?"

Your tone matters as much as your words.

## Asking to Understand Hidden Needs

When a customer or manager asks for something, ask what it is for. "Can you make the button bigger?" may really mean "People can't find the button." If you know the reason, you may find a better answer.

Good phrases are: "What will you use this for?" "What would a good result look like?" "What have you tried so far?"

:::tip
**Questions for your first week**
Who should I ask about what? What are the most common mistakes here? What does "finished" mean for this team? What do you wish someone had told you?
:::

:::mistake
**Asking several questions at once**
"What happened, who was there, and why didn't you call me?" People answer only the last one. Ask one question, and then wait. Silence gives them time to think.
:::

:::challenge
**Try this today**
In one conversation, replace a "why" question with a "what" or "how" question. Compare the answer with what you usually get.
:::

:::quiz
Which question is most useful at the beginning, when you know little about a problem?
- "It's a network problem, isn't it?"
- "Did you restart it?"
- "Can you tell me what happened, from the start?" ✓
- "Why did you break it?"
:::

## Summary

- Go from open to probing to closed questions.
- When you ask for help, show what you tried and what you think.
- Ask one question at a time, about the matter and not the person.
`,

5: `# Speaking with a Clear Structure

You know what you want to say, but it comes out in the wrong order, and the listener asks, "So what's the point?" Structure fixes this. It is a habit of a few seconds, and you can use it in every meeting.

![Say the main point first, then reasons, details and what you need](/professional_communication_images/image_5.png)

## Main Point First

At school we learn to give the background first and the conclusion at the end. At work, busy people want the conclusion first, and then as much background as they need.

| Background first | Main point first |
|---|---|
| "On Monday we got the files, then two were missing, so I called them, and they said Wednesday, but then…" | "The report will be two days late. Two files were missing, and they arrive on Wednesday. Is Friday okay for you?" |

## Three Simple Structures

**What? So what? Now what?** Use it for updates.
"The server was down for an hour. Forty orders were delayed. We're calling those customers now."

**Problem, options, recommendation.** Use it when you need a decision.
"The hall is booked on the 5th. We can move the date or use the smaller hall. I suggest moving to the 6th, because we expect 200 people."

**Point, reason, example, point (PREP).** Use it to give an opinion.
"I'd keep the old supplier. They deliver on time. Last year they were late only once. So I'd stay with them."

## Speaking in Meetings

1. Before the meeting, write down one thing you want to say.
2. Begin with a label: "I have a suggestion", "One risk", "A quick question".
3. Say the point in one sentence.
4. Add one reason or example.
5. Stop, and let others respond.

Try to speak once in the first ten minutes. The longer you wait, the harder it becomes.

:::scenario
**A thirty-second update**
Everyone in Anil's team gives a daily update. His used to be: "So yesterday I was working on that thing, and it was kind of confusing, and I'm still doing it."
Now it is: "I finished the login page. Today I'm testing it. I need the test accounts from Priya by noon." Nobody has to ask him anything, and Priya knows what to do.
:::

## Explaining Something Technical

- Begin with why it matters to them, not with how it works.
- Compare it with something they know: "A cache is like keeping your most-used spices on the table and not in the cupboard."
- Avoid short forms, or explain them once.
- Stop and ask, "Shall I go into more detail?"

:::tip
**Buy yourself a moment**
If you are asked something suddenly, say, "Let me think for a second", or repeat the question. Then choose one of the three structures and begin. Three seconds of silence is better than thirty seconds of wandering.
:::

:::mistake
**Being short at the cost of being kind**
When the news is bad or personal, give a gentle first sentence: "I'm afraid I have some bad news about your request." Direct does not mean cold.
:::

:::challenge
**Try this today**
Describe your current project in three sentences: what it is, why it matters, and what happens next. Say it aloud in under 20 seconds.
:::

:::quiz
Your manager asks how the project is going. What is the best start?
- "Well, it's a long story…"
- "On the first day we had a meeting, and then…"
- "Good."
- "It's on track for Friday, with one risk: the design approval." ✓
:::

## Summary

- Give the main point first, then reasons, then details if needed.
- Use "What, so what, now what", "Problem, options, recommendation" or PREP.
- In meetings, label your point, say it in one sentence, support it and stop.
`,

6: `# Interpersonal Skills & Building Rapport

Skill may get you a job, but the people around you decide how pleasant and how successful it is. Good relationships at work do not need a big personality. They come from small, reliable actions.

![Four habits that build trust: notice, be reliable, help and respect](/professional_communication_images/image_6.png)

:::definition
**Rapport**
A comfortable connection between people, in which each feels understood and respected. It makes working together, and even disagreeing, easier.
:::

## Starting Well

- Greet people first, by name.
- Ask about their work, and remember one detail for next time.
- Find something in common: a language, a hobby, a town, a difficult project.
- Eat lunch with different people now and then, not always with the same group.

If you are shy, one short conversation a day is plenty. "How did your presentation go?" is enough to begin.

## Reliability Is Better Than Charm

People relax around someone who keeps promises. So promise a little less, and deliver it. If you say "I'll send it tonight", send it tonight. If you can't, tell them before the time passes.

## Showing Understanding

Before you give your view, show that you see theirs: "You've been waiting for this since Monday, so I understand that you're frustrated." You are not saying that they are right about everything. You are saying that you have heard them.

## Working with Different Personalities

| Someone who is… | Often appreciates |
|---|---|
| Quick and direct | Short messages, the result first |
| Careful and detailed | Facts, time to check, no last-minute changes |
| Friendly and talkative | A little conversation before business |
| Quiet | Advance notice, written questions, space to answer |

These are tendencies, not boxes. Watch how people behave, and ask what they prefer.

:::scenario
**A small thank-you**
After a difficult week, Bhavna wrote to the office assistant, copying his manager: "Suresh stayed late on Thursday to get our samples packed. We wouldn't have met the deadline without him." It took one minute. Suresh kept the message for years, and he always remembered to help her team.
:::

## Gossip, Jokes and Groups

Don't share what someone told you in private. If people start talking badly about a colleague, change the subject or say, "I'd rather ask her directly." When someone new joins, invite them to sit with you. It is easy to forget how lonely the first week can be.

:::insight
**Friendly does not mean friends with everyone**
You don't have to like every colleague, or share your private life. You do have to be polite, fair and dependable with all of them.
:::

:::mistake
**Being nice only to important people**
People notice how you treat drivers, cleaners, security staff and juniors. It tells them who you really are.
:::

:::challenge
**Try this today**
Thank one person for something specific that they did. Say what it was and how it helped you.
:::

:::quiz
What builds trust fastest with a new team?
- Telling everyone about your achievements
- Doing what you said you would, and warning people early when you can't ✓
- Agreeing with everything
- Sharing secrets about others to become close
:::

## Summary

- Rapport comes from small things: names, interest, thanks and kept promises.
- Show people that you understand their view before giving yours.
- Be fair and polite to everyone, and keep private things private.
`,

7: `# Giving & Receiving Feedback

Feedback is information that helps someone do better. Given badly, it hurts and changes nothing. Received badly, it stops coming, and you lose one of the best ways to improve.

![The SBI method: situation, behaviour, impact and what to do next](/professional_communication_images/image_7.png)

## Giving Feedback with SBI

**Situation, Behaviour, Impact** keeps you with the facts. Describe when it happened, what you saw or heard, and what it caused. Then ask for their view, or suggest a next step.

| Judgement | SBI |
|---|---|
| "You're careless." | "In the invoice you sent this morning, two totals were wrong. The client called to ask about them. Could we check totals together before sending?" |
| "You never help." | "On Tuesday, when the orders came in late, you left at five. Ravi and I finished at nine. Can we plan late days together?" |

## Timing and Place

- Give **praise** soon, and in public if the person likes that.
- Give **correction** soon, but in private.
- If you are angry, wait until you can speak calmly.
- One or two points are enough. Nobody can work on seven.

:::insight
**Praise needs detail too**
"Good job" feels nice for a minute. "Your example about the bus made the idea clear to everyone" tells the person what to repeat. Give specific praise often, and not only just before criticism.
:::

## Giving Feedback to a Senior

Ask first, and keep to the effect on the work: "May I share something about our weekly calls? When the agenda comes in the morning, I can't prepare the numbers. Could we get it the evening before?"

## Receiving Feedback

1. **Listen** to the end. Don't explain yourself yet.
2. **Ask** for an example: "Can you tell me when that happened?"
3. **Thank** them. It is not easy to give honest feedback.
4. **Decide** what is useful. You don't have to agree with everything.
5. **Act** on one point, and tell them later: "I've started sending the summary first, as you suggested."

:::scenario
**The first reaction**
A senior tells Manav, "Your emails are too long, and I miss the important part." He feels his face getting hot. He wants to say that the topic was complicated. Instead he asks, "Which one was hardest to follow?" They look at it together, and he sees that his request was in the ninth line. From then on he writes the request first. Two weeks later the senior says, "Your emails are so clear now."
:::

:::note
**When feedback is unfair or rude**
Look for the useful part, and ignore the tone if you can. If it is about who you are and not what you did, or if it happens repeatedly, it is not feedback. Speak to your manager, HR or a mentor.
:::

:::mistake
**The hidden criticism**
Some people wrap criticism between two compliments so carefully that the listener never notices it, or begins to distrust every compliment. Be kind, and be clear: "I want to talk about one thing that I think you can improve."
:::

:::challenge
**Try this today**
Ask someone who knows your work: "What is one thing I could do better?" Say only "Thank you" and ask for one example.
:::

:::quiz
Which sentence is the most useful feedback?
- "In the demo, you spoke to the screen, so people at the back couldn't hear the results." ✓
- "You need to be more professional."
- "Everyone thinks your demo was bad."
- "It was fine, I suppose."
:::

## Summary

- Describe the situation, the behaviour and its impact, and then agree on a next step.
- Praise specifically, correct privately, and keep to one or two points.
- When you receive feedback, listen, ask for an example, say thanks, and act on one thing.
`,

8: `# Being Assertive & Saying No

If you say yes to everything, you will do many things late and badly. If you say no harshly, people stop asking, and stop helping. Assertiveness is the space between: honest about your needs, and respectful of theirs.

![Passive, aggressive and assertive responses compared, with three steps for saying no](/professional_communication_images/image_8.png)

## Three Styles

- **Passive:** you hide what you think, to avoid conflict. The problem stays, and you become resentful.
- **Aggressive:** you push your needs by attacking or ignoring the other person.
- **Assertive:** you say what you think or need, clearly and calmly, and you listen to them.

Most of us use all three at different times. What matters is noticing which one you are using.

## Using "I" Statements

| "You" statement | "I" statement |
|---|---|
| "You always send things late." | "I need the files by three to finish on the same day." |
| "You don't listen." | "I'd like to finish my point, and then I want to hear yours." |
| "You're giving me too much work." | "I have three tasks due on Friday. I can complete two of them well." |

## How to Say No

1. **Acknowledge** the request: "I know the event is important."
2. **State your limit** in a few words: "I can't take on the posters this week."
3. **Offer something** if you honestly can: "I can check the text for you tomorrow."

You don't have to give a long list of excuses. The more you explain, the more it sounds as if you could be persuaded.

## Saying No to Your Manager

You usually can't say, "I won't." You can show the choice: "I'm working on the audit, due on Thursday. If I start this today, the audit will move to Monday. Which one should come first?" That is not refusing. You are helping them decide with full information.

:::scenario
**The regular favour**
Every weekend, a friend asks Ritu for her assignment "just to look at". She has always said yes and been annoyed about it. This time she says, "I'm not comfortable sharing my assignment, because we could both get into trouble. I'm free at six if you want to work on it together." There is a short silence. Then: "Okay, six is fine."
:::

## When They Push

Stay calm and repeat your limit, without new reasons: "I understand, and I still can't do it this week." If they ask a third time, use the same sentence. You are allowed to end the conversation politely.

If you are asked to do something illegal, unsafe or humiliating, you owe no alternative. Say no, and report it.

:::insight
**"Let me check and tell you" is a complete answer**
If you usually say yes too quickly, give yourself time: "Let me look at my week. I'll tell you by four." Then really do tell them by four.
:::

:::mistake
**Saying yes and hoping**
Saying "Sure!" when you know you can't is kind for a minute and unkind on the day of the deadline. An early no gives people time to find another way.
:::

:::challenge
**Try this today**
Think of a request that you often accept and later regret. Write your three-step reply, and say it aloud twice.
:::

:::quiz
Which response is assertive?
- "Fine, I'll do it. I always do everything."
- "Do it yourself!"
- Saying nothing and missing the deadline
- "I can't do it today. I could start tomorrow morning. Would that work?" ✓
:::

## Summary

- Assertive means honest and respectful at the same time.
- Acknowledge, state your limit, and offer another way if you can.
- With a manager, show what will move, and ask which should come first.
`,

9: `# Handling Difficult Conversations

There are some conversations we put off for weeks: a teammate who doesn't do their share, a mistake we must admit, a friend who owes us money. Waiting usually makes them harder. Preparation makes them easier.

![Six steps through a difficult conversation: prepare, open, listen, share, agree and follow up](/professional_communication_images/image_9.png)

## Before You Talk

Answer three questions on paper:

1. **What exactly happened?** Write facts that a camera could have recorded.
2. **What do I want in the end?** To win, or to solve it and still work together?
3. **What might their side be?** Think of at least two possible reasons.

Choose a private place and a time when neither of you is rushing. If it is important, don't do it by text message.

## The First Sentence

It sets the mood, so practise it. State the issue calmly, and invite their view.

| Risky opening | Better opening |
|---|---|
| "We need to talk about your attitude." | "I'd like to talk about how we share the project work. Is now okay?" |
| "Everybody is upset with you." | "I noticed that two of the last three parts came in late. I want to understand what's happening." |

## During the Talk

- Let them speak fully, even if you disagree.
- Name the feeling without judging it: "I can see this is frustrating."
- Use "and" in place of "but": "You had exams, **and** the team still needs the work."
- Stay with this issue. Don't bring up last year.
- If voices rise, lower yours and slow down.

:::scenario
**The teammate who disappeared**
Naveen hadn't replied to the group for a week. Fatima wanted to write, "You're useless," and remove him from the project. She called him instead: "We haven't had your part, and the review is on Friday. Are you okay?" His father was in hospital, and he had been ashamed to say so. They agreed that he would do the slides at night, and that Fatima would take over the data. One call saved the project, and a friendship.
:::

## Admitting Your Own Mistake

Say it early, and in one go: what happened, its effect, what you have done and what you will change. "I sent the wrong price to the client. I've called them and sent the right one. From now on, I'll ask someone to check quotes." Don't hide behind "Mistakes were made."

## When You Need to Stop

If either of you is too angry to listen, pause: "I want to sort this out, and I'm not calm enough right now. Can we continue at four?" Then come back at four. A pause without a time feels like walking away.

:::note
**You don't have to do it alone**
If you feel unsafe, if the person has power over you and is misusing it, or if you have tried and nothing has changed, ask a manager, HR or a teacher to help. For harassment, go straight to the Internal Committee.
:::

:::mistake
**Leaving without an agreement**
A good talk can still change nothing if it ends with "Okay, let's see." Finish with who will do what, and by when.
:::

:::challenge
**Try this today**
Think of a conversation you are avoiding. Write only the first sentence. Read it aloud, and change it until you would be willing to hear it yourself.
:::

:::quiz
A teammate missed two deadlines. What is the best opening?
- "You're letting everyone down."
- "I noticed the last two parts were late. What's making it difficult?" ✓
- "Fine, I'll do your work, as usual."
- Complain in the group chat
:::

## Summary

- Prepare the facts, your goal and their possible side.
- Open calmly, listen first, stay with one issue, and use "I" and "and".
- End with a clear agreement, and check on it later.
`,

10: `# Communicating Across Cultures & Remote Teams

Your first team may include people from five states and three countries, and you may never meet some of them. What seems polite, clear or late to you may look different to them.

![The same behaviour can mean different things: silence, a direct no, "I'll try" and a late reply](/professional_communication_images/image_10.png)

## Culture Is More Than Country

People differ by region, language, age, profession and company. A start-up in Bengaluru and a bank in the same street may have quite different habits. So use what you know about a culture as a **first guess**, never as a rule about a person.

## Some Common Differences

| Topic | Some people prefer | Others prefer |
|---|---|---|
| Disagreement | Saying it openly | Saying it privately or indirectly |
| Time | Exact start and finish | More flexible timing |
| Hierarchy | First names, open debate | Titles, letting the senior speak first |
| Starting a meeting | Straight to business | A few minutes of conversation first |

Neither side is right. Problems begin when each one thinks its own way is simply "normal".

## Speaking So That Everyone Understands

- Use short sentences and common words. Avoid idioms such as "hit it out of the park".
- Take care with Indian English phrases. "Prepone", "do the needful" and "out of station" may puzzle people elsewhere. "Move earlier", "please approve it" and "away" are understood everywhere.
- Say dates in words: "4 March", not 04/03, which means April 3 in the United States.
- Include the time zone: "3 pm IST".
- Don't make fun of accents, and don't apologise for yours. If you didn't understand, say so: "Could you say that once more?"

:::scenario
**"Yes" that was not yes**
A manager in Germany asks an Indian team, "Can you finish by Friday?" The lead says, "Yes, we will try our best." The manager hears a promise. The team meant, "It's very difficult." On Friday both sides are unhappy.
Better: "Friday isn't possible for everything. We can give you the first two parts on Friday and the rest on Tuesday."
:::

## Working in Remote Teams

1. **Write things down.** Decisions made on a call must be sent to those who weren't there.
2. **Give the full picture in one message,** so that someone in another time zone can work without waiting a day for your reply.
3. **Share your status:** working hours, holidays, and when you will reply.
4. **Take turns** with inconvenient meeting times.
5. **Make room for quiet people:** go round by name, or ask for comments in the chat.
6. **Meet socially sometimes,** even for ten minutes. Trust grows more slowly through a screen.

:::tip
**When a message feels rude**
Written words from another culture may sound sharper than they were meant. Assume good intent once, and ask: "I want to be sure I understood you correctly. Do you mean…?"
:::

:::mistake
**Speaking your own language in a mixed group**
If five people understand Telugu and one doesn't, the sixth person is alone in the room. Use the shared language, or translate at once.
:::

:::challenge
**Try this today**
Look at one of your messages. Would someone in another country understand every word, date and time? Change whatever they might not.
:::

:::quiz
A foreign colleague replies, "No, this will not work," with no other words. What is the best first step?
- Decide that they dislike you
- Reply equally sharply
- Ask which part won't work, and what they would suggest ✓
- Complain to your manager
:::

## Summary

- Treat cultural knowledge as a first guess about a person, and then ask.
- Use plain words, dates in words and time zones.
- In remote teams, write down decisions and give full information in one message.
`,

11: `# Communicating with Managers & Stakeholders

Doing good work is half the job. The other half is making sure that the people who depend on it know what is happening, early enough to act.

![A grid of influence and interest showing how much to tell different stakeholders](/professional_communication_images/image_11.png)

:::definition
**Stakeholder**
Anyone who can affect your work or is affected by it: your manager, the client, another team, users or the finance department.
:::

## What Your Manager Needs

Most managers don't want to know everything. They want to know:

1. Is it on track?
2. Is there a risk, and what are you doing about it?
3. Do you need anything from me?

Send it before they ask. If they often have to ask you, "What's happening with…?", you are sharing too little.

:::scenario
**A weekly update in five lines**
"Done: customer survey, 82 replies.
Next: summary by Wednesday.
Risk: two shops haven't answered. I'm visiting them tomorrow.
Need: your approval for the taxi, about ₹600.
On track for Friday: yes."
It can be read in fifteen seconds.
:::

## Find Out How They Like to Work

Ask early: "Do you prefer a message or a quick call? How often would you like updates? What should I always tell you at once?" One manager wants details, and another wants a single line. It is easier to adjust than to guess.

## Bringing Bad News

| Don't | Do |
|---|---|
| Wait and hope it will improve | Tell them as soon as you are fairly sure |
| Hide it in the last line | Say it first |
| Bring only the problem | Bring the problem, its effect and one or two options |

"The parts will arrive three days late, so we'll miss the 10th. We can deliver half on time, or everything on the 13th. I'd suggest half now. What do you think?"

## Talking to Different Stakeholders

The same news needs different words. If a website will be offline for two hours:

- **To the client:** "Customers can't order from 1 to 3 am on Sunday. We chose the quietest time."
- **To the support team:** "Expect some calls on Sunday morning. Here is what to say."
- **To finance:** "The expected loss of sales is small, about ₹4,000."
- **To your technical team:** the exact steps, and who does each.

Use the grid above to decide who needs close contact and who needs only a short note.

## Disagreeing with a Manager

Do it privately, with facts, and offer an alternative: "I see why we want to launch on Monday. My worry is that payments haven't been tested. Could we launch without payments on Monday, and add them on Thursday?" If they decide against you, and it is legal and safe, support the decision and do it well.

:::insight
**No surprises**
Managers can usually handle bad news. What damages trust is hearing it late, or from someone else.
:::

:::mistake
**Promising on behalf of others**
If a client asks, "Can your team add this by Friday?", don't say yes to please them. Say, "Let me check with the team, and I'll reply by four today."
:::

:::challenge
**Try this today**
Write a five-line update on something you are working on: done, next, risk, need, on track. Send it to your guide or teammates.
:::

:::quiz
You discover on Monday that Friday's delivery is at risk. What should you do?
- Tell your manager now, with the effect and two options ✓
- Say nothing until you are completely certain on Friday
- Mention it to a friend in another team
- Tell the client it is somebody else's fault
:::

## Summary

- Share status, risks and needs before you are asked.
- Give bad news early, first, and with options.
- Adapt the message to each stakeholder, and never promise for others.
`,
}

export default professionalCommunicationContent
