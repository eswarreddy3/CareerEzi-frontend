// Productivity & Problem Solving (12 lessons)
// Course 2 of 9 in the Professional Skills domain. Written for CareerEzi.
// Diagrams served from /public/productivity_problem_solving_images/image_*.png,
// drawn by course-import-tools/figures (figs/productivity_problem_solving.py).
// Course id: "productivity-problem-solving"  →  registered in content/index.ts
//
// The course, levels and lessons are created by the backend's
// seeds/seed_professional_skills.py; lesson `order` is global across the course,
// so it must match the keys below exactly.
//
//   Plan Your Goals & Time
//     1  Setting Goals That Work
//     2  Turning Goals into Weekly Plans
//     3  Time Management: Where Your Hours Go
//     4  Prioritising with the Eisenhower Matrix
//   Focus, Learn & Question
//     5  Focus & Beating Procrastination
//     6  Building Habits That Stick
//     7  Learning How to Learn
//     8  Critical Thinking: Claims & Evidence
//   Solve, Decide & Use AI
//     9  Problem Solving Step by Step
//    10  Creative Thinking Techniques
//    11  Making Better Decisions
//    12  Using AI Tools Well for Study & Work

const productivityProblemSolvingContent: Record<number, string> = {
1: `# Setting Goals That Work

Most people don't fail at their goals because they are lazy. Their goals are too vague to begin. A good goal tells you what to do on an ordinary Tuesday.

![A wish turned into a goal with the five SMART questions](/productivity_problem_solving_images/image_1.png)

## From Wish to Goal

"I want to be fit" and "I want a good job" are wishes. Turn a wish into a goal with **SMART**:

| Letter | Question | Example |
|---|---|---|
| Specific | What exactly? | Easy Python problems |
| Measurable | How will I know? | 60 problems |
| Achievable | Can I do it with my time? | Five a week |
| Relevant | Why does it matter to me? | Placement tests |
| Time-bound | By when? | 31 March |

"Solve 60 easy Python problems by 31 March, five a week, so that I'm ready for placement tests."

## Result Goals and Action Goals

- A **result goal** is what you want: "Get an internship." It depends partly on others.
- An **action goal** is what you will do: "Send five good applications every week." It depends on you.

Use the result goal to choose a direction. Use the action goal every day.

## Know Your Why

Ask "why?" three times. "I want to learn SQL." Why? "To get a data role." Why? "I like finding patterns, and I want to support my parents." When you're tired, the last answer will help more than the first.

If your only answer is "because everyone else is doing it", you may not need that goal.

## Choose Few

Every goal takes time from another. Have one main goal and one small one at a time. Write down what you will **not** do this semester. That list protects your goal.

:::scenario
**Two New Year lists**
Akash writes twelve goals on 1 January: gym, guitar, German, coding, reading and more. By February he has stopped them all, and he feels guilty.
Nisha writes one: "Finish the statistics course by 15 March: one lesson every weekday after dinner." On most days, she does it. In March she chooses the next goal. By the end of the year, she has completed four.
:::

## Write It and Share It

Put your goal where you will see it. Tell one person who will ask you about it. Choose someone who encourages you and also tells you the truth.

:::tip
**Plan for the bad day**
Write an if-then plan: "**If** I come home late, **then** I'll solve just one easy problem." You will have bad days. Decide now what a small success looks like on them.
:::

:::mistake
**Making it too big to begin**
"Study six hours daily", when you study thirty minutes now, will last three days. Start with a little more than you do at present, and raise it every two weeks.
:::

:::challenge
**Try this today**
Write one SMART goal for the next eight weeks. Under it, write what you'll do this Tuesday, and at what time.
:::

:::quiz
Which one is an action goal?
- "Get placed in a top company"
- "Send five tailored applications every week" ✓
- "Be the best in my class"
- "Become successful"
:::

## Summary

- Turn a wish into a goal: specific, measurable, achievable, relevant and time-bound.
- Follow action goals daily, because they depend on you.
- Choose one or two, know why, and plan for bad days.
`,

2: `# Turning Goals into Weekly Plans

A goal says where you are going. A plan says what you'll do on Wednesday at seven. Without a plan, the goal waits for "free time", and free time never comes.

![A semester goal broken into a month, a week and today, with a Sunday review](/productivity_problem_solving_images/image_2.png)

## Break It Down

Take the goal and divide it until one piece fits into one sitting.

1. **Semester:** 60 Python problems by 31 March
2. **Month:** 20 problems, on lists and strings
3. **Week:** five problems
4. **Today:** one problem, 7:00 to 7:45 pm, in the library

If you look at a task and don't know how to start, it is still too big.

## Why Plan by the Week?

A day is too short: one surprise ruins it. A month is too long: everything can wait. A week is long enough to recover from a bad day, and short enough to feel real.

## A Twenty-Minute Sunday Plan

1. **Look back.** What did I finish? What got in the way?
2. **Put in what is fixed:** classes, travel, exams, family events, sleep.
3. **Choose three main tasks** for the week.
4. **Give each one a day and time.** "Sometime" is not a time.
5. **Leave space.** Plan only about two thirds of your free hours. Life will fill the rest.

:::scenario
**Before and after the calendar**
Pallavi's to-do list has 23 items. Every night she moves most of them to tomorrow. One Sunday, she writes only three main tasks: finish the lab record, five problems, one mock test. She gives each a time in her phone calendar. On Wednesday, guests arrive and she misses a session, so she moves it to the empty slot on Saturday. By Sunday, all three are done. The rest of the list was mostly not important.
:::

## A Good Daily List

- Make it the evening before, so that you start without thinking.
- Write one **must do** and two **nice to do**.
- Begin each task with a verb: "**Write** the introduction", not "Project".
- Match the task to your energy. Do hard thinking when you are fresh, and easy work when you're tired.

## Estimating Time

Nearly everyone believes that a task will take less time than it does. This is called the **planning fallacy**. Write your guess, measure the real time, and compare. If your work usually takes one and a half times longer, plan for it.

:::tip
**Any tool will do**
A notebook, a wall calendar or a phone app all work. Use **one** place for everything. A plan divided between four apps gets lost.
:::

:::mistake
**Filling every hour**
A timetable with no gaps looks impressive and breaks by Monday evening. Then people give up on planning altogether. Leave empty slots on purpose.
:::

:::challenge
**Try this today**
Open your calendar and place three main tasks for the next seven days, each with a day, a time and a place.
:::

:::quiz
Guests arrive, and you miss your Wednesday study time. What does a good weekly plan let you do?
- Study all night on Wednesday
- Drop the goal for this week
- Start again next month
- Move the session to an empty slot later in the week ✓
:::

## Summary

- Break the goal down until one piece fits into one sitting.
- Every Sunday: look back, choose three main tasks and give them times.
- Leave space, and expect tasks to take longer than you think.
`,

3: `# Time Management: Where Your Hours Go

Everybody has 168 hours in a week. You can't manage time itself, but you can manage where your attention goes. The first step is to find out where it is going now.

![One student's 168 hours, with phone time much higher and study time lower than her guess](/productivity_problem_solving_images/image_3.png)

## Do a Time Check

For seven days, note what you do, in half-hour blocks. Don't try to be good. Just be honest. Check your phone's screen-time report as well, because it remembers better than you do.

Then add up the hours in groups: sleep, classes, travel, home, study, phone, people, exercise.

:::scenario
**Sowmya's surprise**
Sowmya is sure that she studies twenty hours a week and uses her phone for ten. Her notes show nine hours of real study and 26 hours of phone. She isn't lazy. The phone time comes in small pieces of six or seven minutes, and each one feels like nothing. She changes just two things: no phone in the study room, and no phone in bed. She gains about ten hours a week.
:::

## Find the Leaks

| Leak | Fix |
|---|---|
| Checking the phone "for a minute" | Fixed times: lunch, 6 pm, 9 pm |
| Waiting, travelling | Keep something small ready: cards, audio, a reading list |
| Looking for notes and files | Name files clearly, one folder for each subject |
| Saying yes to everything | "Let me check my week and tell you tomorrow" |
| Doing small jobs one by one | Put them together: all calls and forms at 5 pm |

## Use Your Best Hours

Notice when you think most clearly. Some people are fresh at six in the morning, and others at eight at night. Protect one or two of these hours for your hardest work, and don't spend them on messages or washing clothes.

## Block Your Time

Put important work in your calendar as if it were a class:

- 7:00 to 7:45, problems (library)
- 7:45 to 8:15, dinner
- 8:15 to 9:00, lab record

When someone asks, "Are you free at seven?", you can honestly say no.

## Rest Is Part of the Plan

Sleep, food, exercise and friends aren't wasted hours. Without them, a two-hour task takes four. Plan real rest, such as a walk, a game or a meal with friends. It refreshes you more than an hour of scrolling.

:::note
**People have different amounts of free time**
Some students work part-time, travel three hours a day, or look after family. If you're one of them, don't compare your study hours with a hostel friend's. Look for your own leaks, and use short, fixed sessions.
:::

:::mistake
**Doing several things at once**
Studying with chats open isn't doing two things together. Your mind keeps switching, and each switch costs time and causes errors. Do one thing, then the next.
:::

:::challenge
**Try this today**
Write down how many hours you think you used your phone this week. Then open the screen-time report and compare.
:::

:::quiz
What should you do before you try to manage your time better?
- Buy a planner
- Wake up at four in the morning
- Record how you really spend a week ✓
- Stop all entertainment
:::

## Summary

- Measure a real week before you change anything.
- Close the leaks, and protect your best hours for hard work.
- Do one thing at a time, and plan rest as well.
`,

4: `# Prioritising with the Eisenhower Matrix

On some days you are busy from morning to night, and still nothing important gets done. The reason is often that urgent things shout, while important things wait quietly.

![The Eisenhower Matrix: do now, plan, limit or hand over, drop](/productivity_problem_solving_images/image_4.png)

## Urgent Is Not the Same as Important

- **Urgent** means that it needs attention now. The phone rings, or a form closes at midnight.
- **Important** means that it matters for your goals, your health or the people you care about.

The matrix is named after Dwight Eisenhower, a US president who spoke about this difference. It gives you four boxes.

## The Four Boxes

| Box | What to do | Student examples |
|---|---|---|
| Urgent and important | **Do now** | Assignment due tonight, a sick friend |
| Important, not urgent | **Plan a time** | Building a skill, exercise, starting the project early |
| Urgent, not important | **Limit or hand over** | Most notifications, small favours |
| Neither | **Drop** | Endless scrolling, gossip, arguments online |

## The Second Box Changes Your Life

Nobody reminds you to build a skill, sleep well or call your grandmother. These things have no deadline, so they get postponed. If you neglect them long enough, they move into the first box as emergencies: a backlog, an illness, a placement season with nothing on your resume.

Give the second box a fixed time each week, before the week fills up.

:::scenario
**Rohit's evening**
It is six o'clock, and Rohit has a list: a lab record due tomorrow, a friend who wants help choosing a phone, 74 unread group messages, resume work, and a cricket match.
He sorts them. **Do now:** the lab record, two hours. **Plan:** the resume, Saturday at ten. **Limit:** the friend, a ten-minute call at dinner. **Drop:** the group messages. He watches the last hour of the match without guilt, because it is his rest.
:::

## When Everything Seems Important

1. **Ask what happens if it isn't done today.** Often the answer is "nothing".
2. **Look for the one task** that makes the others easier or unnecessary.
3. **Compare two at a time.** "If I could finish only one, which would it be?"
4. **Ask the person who gave you the work.** "I have A and B. Which one do you need first?" At work, this is a good question, not a weak one.

## Saying No Politely

"I'd like to help, but I have a deadline tonight. Can it wait until Friday?" You don't need to invent an excuse. Each yes to something unimportant is a silent no to something important.

:::mistake
**Living in the first box**
Some people enjoy last-minute pressure and feel useful in a crisis. If you're always putting out fires, ask how many of them you lit yourself by waiting.
:::

:::challenge
**Try this today**
Write everything that is on your mind. Put each item in one of the four boxes. Choose one from the second box, and give it a time this week.
:::

:::quiz
Learning a skill for next year's placements belongs in which box?
- Important, not urgent ✓
- Urgent and important
- Urgent, not important
- Neither
:::

## Summary

- Urgent things demand attention, and important things matter for your goals.
- Do, plan, limit or drop: every task fits into one box.
- Protect time for important things that aren't urgent yet.
`,

5: `# Focus & Beating Procrastination

You sit down to study, and twenty minutes later you are watching a stranger repair a tractor. It happens to everyone. Focus isn't a gift. It depends mostly on how you set up your place and your task.

![A focus session in four steps, and three reasons why it is hard to start](/productivity_problem_solving_images/image_5.png)

## Set Up the Place

- Put the phone in **another room**, not face down on the desk. If it's near, you'll think about it.
- Close every tab that you don't need.
- Keep water, pens and notes ready.
- Tell others: "I'm busy until 7:30."
- If home is noisy, try a library, an empty classroom or simple earplugs.

## Work in Rounds

The **Pomodoro Technique**, created by Francesco Cirillo, uses a timer:

1. Choose one task.
2. Work on it for 25 minutes.
3. Rest for 5 minutes, away from screens.
4. After four rounds, take 20 to 30 minutes.

The numbers aren't magic. If 25 minutes is too long, start with 10. If you're deep in work, continue. When another thought appears, write it on paper and return to the task.

:::definition
**Procrastination**
Delaying something you mean to do, even though you know the delay will hurt you. It is usually not laziness. Often we are avoiding a feeling, such as boredom, confusion or fear of doing badly.
:::

## Find the Reason

| What you feel | What to do |
|---|---|
| "It's too big." | Work for just five minutes. Starting is the hardest part |
| "I don't know how to begin." | Write the very next step: "Open the file and write the title" |
| "It won't be good enough." | Make a bad first version on purpose, and improve it later |
| "It's boring." | Do it with a friend beside you, or give yourself a reward afterwards |
| "I have plenty of time." | Make a closer deadline: "Show Ritu the draft on Thursday" |

:::scenario
**Five minutes**
Gautam has avoided his project report for nine days. He opens it and feels heavy. He tells himself, "Five minutes, and then I may stop." He writes the title, the headings and three ugly sentences. The timer rings, but he goes on for forty minutes. The report wasn't as bad as the feeling of not doing it.
:::

## When You Slip

You'll lose a day sometimes. Attacking yourself with "I'm useless" makes the next start harder. Say, "That happened. What is the next small step?"

:::tip
**Stop in the middle**
End a session where you know what comes next, and leave a note: "Next: add the results table." Tomorrow's start will be easy.
:::

:::note
**If focusing is always very hard**
If you've struggled to concentrate since childhood, in most situations, and it is hurting your studies or relationships, talk to a doctor or a psychologist. Conditions such as ADHD are real and treatable. They are not a weakness of character.
:::

:::mistake
**Waiting for the right mood**
Motivation often arrives **after** you begin. If you wait for it, you may wait all semester.
:::

:::challenge
**Try this today**
Choose the task you've avoided longest. Put your phone in another room, and work on it for five minutes. You're allowed to stop after that.
:::

:::quiz
You keep delaying a project because it feels huge. What helps most?
- Wait until you feel motivated
- Work on the first small step for five minutes ✓
- Plan to finish everything in one night
- Think about how bad you'll feel if you fail
:::

## Summary

- Remove distractions from the room. Don't depend on willpower.
- Work on one thing in timed rounds, with real breaks.
- Find out why you delay, and begin with five minutes.
`,

6: `# Building Habits That Stick

Motivation starts things, and habits continue them. When something is a habit, you don't have to argue with yourself each day. You just do it, like brushing your teeth.

![The habit loop of cue, action and reward, with ways to build and break habits](/productivity_problem_solving_images/image_6.png)

## How a Habit Works

- **Cue:** something that starts it, such as a time, a place or a feeling
- **Action:** what you do
- **Reward:** the good feeling that tells your brain to repeat it

You make tea (cue), pick up your phone (action) and see something funny (reward). After a hundred times, tea **means** phone. You can use the same loop for something useful.

## Build a New One

**1. Join it to something you already do.** "After I ______, I will ______." After I make my evening tea, I'll read two pages.

**2. Make it tiny.** Two pages, five push-ups, one problem. It should be so small that you can do it on your worst day. It will grow by itself.

**3. Make it easy to begin.** Leave the book on the pillow. Keep your shoes by the door.

**4. Give yourself a small reward at once.** Tick a calendar, or tell a friend. Future benefits are too far away for the brain.

**5. Never miss twice.** One missed day is an accident. Two can become a new habit.

## How Long Does It Take?

You may have heard "21 days". There is no fixed number. In one well-known study in London, it took from 18 to 254 days, and about 66 days on average. It depends on the person and the habit. Missing one day made very little difference.

:::scenario
**Two pages**
Farhan wants to read more. In the past, he decided on thirty pages a day and stopped within a week. This time it's two pages after his evening tea. On some days he reads exactly two. On others he goes on for twenty. After four months, he has finished five books, and it feels strange to drink tea without one.
:::

## Break an Old One

| Rule | Example with the phone at night |
|---|---|
| Hide the cue | Charge it outside the bedroom, and use a cheap alarm clock |
| Make it harder | Log out each time, delete the app for the exam month |
| Put something else in its place | Keep a book beside the bed |
| Change your company | Join friends who sleep early |

It's hard to remove a habit and leave an empty space. Find out what it gave you, such as rest, company or escape, and get it in another way.

## Think About Who You Are

"I'm trying to run" is about a task. "I'm a person who exercises" is about you. Each time you do the small action, you cast a vote for that person.

:::note
**Some habits need medical help**
Stopping smoking, alcohol or other drugs can be very hard alone, and stopping some of them suddenly can be dangerous. A doctor can help, and it isn't a question of willpower.
:::

:::mistake
**Changing your whole life on Monday**
Waking at five, running, meditating and studying four hours, all from tomorrow, usually ends by Thursday. Build one habit for a month, and then add another.
:::

:::challenge
**Try this today**
Complete the sentence "After I ______, I will ______" with an action that takes less than two minutes. Do it today.
:::

:::quiz
Which plan is most likely to become a habit?
- "I'll study more from now on."
- "I'll solve twenty problems every day from Monday."
- "After dinner, I'll solve one problem at my desk." ✓
- "I'll study when I feel fresh."
:::

## Summary

- A habit is a loop of cue, action and reward.
- Join a tiny action to something you already do, and never miss twice.
- To break a habit, hide the cue, make it harder and put something else in its place.
`,

7: `# Learning How to Learn

Tools and jobs will change many times during your career. The skill that stays useful is learning quickly and well. Yet many students use study methods that feel good and work badly.

![Study methods that fade fast and methods that last, with reviews on days 1, 2, 7 and 21](/productivity_problem_solving_images/image_7.png)

## Why Reading Again Isn't Enough

When you read a page for the third time, it looks familiar, and you think, "I know this." But recognising isn't remembering. In the exam or the interview, nobody shows you the page.

## Four Methods That Work

**1. Test yourself.** Close the book and write what you remember. Then check. The effort of pulling it out of your memory makes it stronger. Use old papers, flash cards, or a friend's questions.

**2. Leave gaps.** Five sessions of one hour on different days beat five hours in one night. Review after one day, one week and three weeks. Just before you forget is a good time.

**3. Mix problems.** Don't solve twenty of the same type in a row. Mix them, so that you must decide which method to use. Tests and real work are mixed too.

**4. Explain it simply.** Teach it to a twelve-year-old, real or imaginary. Where you get stuck is exactly what you don't understand yet. This is often called the **Feynman technique**, after the physicist Richard Feynman.

:::scenario
**Same hours, different result**
Swathi and Jaya both study a chapter for four hours. Swathi reads it four times and underlines a lot. Jaya reads it once, writes down what she remembers, checks it, solves mixed questions two days later, and explains it to her brother on Sunday. The day before the exam, Swathi feels confident, and Jaya feels unsure. In the exam, Jaya writes more. Learning that lasts often feels harder while you are doing it.
:::

## Learning a Practical Skill

You can't learn swimming from videos, and you can't learn coding, Excel or speaking from them either.

1. Learn the smallest useful part.
2. Do something with it on the same day.
3. Get feedback from a teacher, a friend or a test.
4. Correct one thing, and repeat.
5. Build a small project that you can show.

A good rule: for each hour of watching, spend at least an hour doing.

## Take Better Notes

- Write in your own words, not the teacher's.
- Put a question in the margin for each part, and use it to test yourself later.
- Add an example that you made up.

:::insight
**"I'm a visual learner"**
Many people believe that they learn best in one style: seeing, hearing or doing. Research hasn't found that matching teaching to a style improves learning. Use whatever suits the **topic**: a map for geography, sound for pronunciation, and your hands for a circuit.
:::

:::mistake
**Collecting courses**
Starting six courses and finishing none feels like progress. Choose one, finish it and build something with it. Then choose the next.
:::

:::challenge
**Try this today**
Close this lesson and write the four methods from memory, each with an example from your own subject. Then check. You've just used the first method.
:::

:::quiz
You have four hours for a chapter. Which plan will help you remember it longest?
- Four hours of reading the night before
- Highlighting every important line
- Watching four different videos
- One hour a day on four days, testing yourself each time ✓
:::

## Summary

- Recognising a page is not the same as remembering it.
- Test yourself, leave gaps, mix problems and explain in simple words.
- For skills: do, get feedback, correct, repeat.
`,

8: `# Critical Thinking: Claims & Evidence

Every day somebody wants you to believe something: an advertisement, a forwarded message, a politician, a friend or an AI tool. Critical thinking doesn't mean criticising everybody. It means asking for good reasons before you agree.

![Five questions applied to an advertisement for a job app](/productivity_problem_solving_images/image_8.png)

## Claim, Evidence, Conclusion

- **Claim:** what someone wants you to accept. "This course guarantees a job."
- **Evidence:** the reasons they give. "See our 500 success stories."
- **Conclusion:** what really follows. We don't know how many people took the course and **didn't** get a job.

## Five Questions

1. **Who says so,** and what do they gain if I believe it?
2. **What is the evidence?** A study, a number, one story, or nothing?
3. **Compared with what?** "Improves marks by 20%" over whom?
4. **Could there be another reason?**
5. **What do independent sources say?**

## Common Tricks and Traps

| Trap | Example | Why it is weak |
|---|---|---|
| One story as proof | "My uncle smoked and lived to 90." | One case doesn't show what usually happens |
| Cause and coincidence | "Ice cream sales and drownings rise together." | Hot weather causes both |
| Attack the person | "What does she know? She's a first-year." | The idea may still be right |
| Only two choices | "Engineering or failure." | There are many other paths |
| Everyone does it | "Everyone is buying this coin." | A crowd can be wrong |
| Small or chosen group | "9 out of 10 agree." | Which ten? |

## Check Your Own Mind Too

We easily believe what agrees with us, and look for mistakes only in what doesn't. This is called **confirmation bias**. Try to say what would change your mind. If the answer is "nothing", it is a belief, not a conclusion.

:::scenario
**The forwarded message**
A family group receives: "Government is giving free laptops to all students. Register here before midnight. Forward to 10 people." Kavitha checks. No official website mentions it. The link isn't a gov.in address. The hurry and the "forward to 10" are typical of scams. She replies kindly: "This is fake. The link may steal your details. Please don't open it." She saves her cousin from entering a bank number.
:::

## Checking Online Information

- Leave the page, and see what other reliable sources say about it.
- Look at the date. Old photos often return as "today's news".
- Search for the image to find where it first appeared.
- Remember that photos, voices and videos can now be made by AI. If a relative "calls" for money in a strange way, hang up and call the number you know.

:::tip
**Disagree without a fight**
Ask questions, and don't announce that someone is wrong. "Where did you read that?" "How do they know?" People think more when they aren't being attacked.
:::

:::mistake
**Doubting everything**
Believing nothing is as lazy as believing everything. Give more trust where the evidence is stronger: several good studies, clear methods, experts who mostly agree. And be ready to change your view.
:::

:::challenge
**Try this today**
Take one advertisement you see today, and answer the five questions about it.
:::

:::quiz
"Students who eat breakfast get better marks, so breakfast causes good marks." What is the best question?
- "What did they eat?"
- "Could something else, like a stable home, explain both?" ✓
- "Who doesn't like breakfast?"
- "How many marks did I get?"
:::

## Summary

- Separate the claim, the evidence and what really follows from it.
- Ask who says so, with what evidence, compared with what, and what else could explain it.
- Check your own beliefs in the same way.
`,

9: `# Problem Solving Step by Step

Employers don't pay you to know answers. They pay you to solve problems, including ones that you've never seen before. A simple method helps you to stay calm and to avoid fixing the wrong thing.

![Six steps: define, find causes, list options, choose, test and check](/productivity_problem_solving_images/image_9.png)

## Step 1: Define the Problem

Describe what is happening, where, when and how much. Don't put the solution into the problem.

- Weak: "We need a new printer."
- Better: "On most mornings, students wait 25 minutes to print, between nine and ten."

A good definition often shows you half of the answer.

## Step 2: Find the Cause

Ask **"why?"** several times. This method is called the **5 Whys** and was made popular by Toyota.

1. Why do students wait? The queue is long at nine.
2. Why at nine? All departments collect assignments at ten.
3. Why print at the last minute? The library, where the printer is, opens only at nine.

The cause isn't the printer. A new one would have cost money and helped very little. Check each "because" with facts, and remember that a problem can have several causes.

## Step 3: List Options

Write at least three, before you judge any of them:

- Open the print room at eight
- Move the submission time for some departments
- Accept PDFs by email

## Step 4: Choose

| Option | Effect | Cost | Time |
|---|---|---|---|
| Open at eight | Medium | Staff hours | One week |
| Different submission times | High | None | Two weeks |
| Accept PDFs | High | None | Needs agreement |

## Step 5: Test It Small

Try it with one department for a week. A small test is cheap, and it shows you what you forgot.

## Step 6: Check the Result

Measure the same thing again. Is the wait shorter? If not, go back to step 2. If it worked, make it permanent, and write down what you learned.

:::scenario
**The app that crashes**
Users complain, "The app always crashes!" Mahesh wants to rewrite the code. Lekha asks for details first. It crashes only on uploading photos, only on two older phones, and only when the photo is large. The cause is memory. She reduces the photo size before upload, tests it on one phone, and then releases it. Two hours of questions saved two weeks of work.
:::

## When You're Stuck

- Explain the problem aloud to someone, or even to a chair. Programmers call this **rubber duck debugging**.
- Solve a smaller or simpler version.
- Draw it.
- Work backwards from the result you want.
- Leave it overnight.
- Ask for help, and say what you've already tried.

:::mistake
**Jumping to the first solution**
The first idea is often only the most familiar one. Ten minutes on the cause can save days on the wrong fix.
:::

:::challenge
**Try this today**
Choose a small problem that keeps coming back, such as being late for the first class. Ask "why?" until you reach a cause that you can change.
:::

:::quiz
Which is the best problem statement?
- "In Block B, the Wi-Fi drops several times between 8 and 11 pm." ✓
- "The hostel Wi-Fi is hopeless."
- "We should buy a new router."
- "Someone should fix the internet."
:::

## Summary

- Define the problem with facts, without hiding a solution inside it.
- Look for the cause, and list at least three options before you choose.
- Test small, measure, and learn from the result.
`,

10: `# Creative Thinking Techniques

Creativity isn't only for artists. When you find a cheaper way to organise a trip, or a cleverer way to test a program, you are being creative. You can practise it with a few simple techniques.

![Open up, narrow down, build and test, with four SCAMPER questions for a canteen queue](/productivity_problem_solving_images/image_10.png)

## Two Kinds of Thinking

- **Opening up:** make many ideas. Don't judge.
- **Narrowing down:** compare, combine and choose.

Most groups mix the two. Someone gives an idea, and someone else says, "It won't work." After that, people stop offering ideas. Do one first, and then the other.

## Techniques to Open Up

**Brainwriting.** Everyone writes three ideas silently for five minutes, then passes the paper on. Others add to them. Quiet people contribute as much as loud ones, and nobody copies the first speaker.

**SCAMPER.** Seven questions that change something that already exists:

| Letter | Question |
|---|---|
| Substitute | What can I use in its place? |
| Combine | What can I join together? |
| Adapt | Who has solved something similar? |
| Modify | What if it were bigger, smaller or faster? |
| Put to other use | Who else could use it? |
| Eliminate | What can I remove? |
| Reverse | What if I did it the other way round? |

**Worst idea first.** Ask, "How could we make the queue **longer**?" People laugh and relax. Then turn each bad idea around.

**Borrow.** Ask how a hospital, a railway station or an ant colony would handle it. Many inventions came from another field.

:::scenario
**The empty library**
A college wants more students in the library. The first idea is a poster. In ten minutes of brainwriting, the group gets 31 ideas. Most are ordinary, and some are silly. One silly idea is "Let people shout in the library". They turn it round: a **talking room** for group study, with a door. It costs almost nothing, and it is full every evening.
:::

## Then Narrow Down

1. Group ideas that are similar.
2. Each person marks three favourites.
3. Discuss the top few: is it useful, possible and new?
4. Build a rough version, and show it to a real user.

## Feed Your Creativity

- Read and watch things outside your subject.
- Talk to people who live differently from you.
- Keep a list of things that annoy you. Each one is a possible project.
- Take a walk. Many ideas arrive when you've stopped trying.
- Accept many poor ideas. Good ones usually come after the obvious ones.

:::insight
**Limits help**
"Make something creative" is hard. "Make a game with one button and a budget of ₹200" is easier. A clear limit gives your mind something to push against.
:::

:::mistake
**"I'm not creative"**
You've probably decided this because you can't draw. Creativity is making useful connections, and it improves with practice, like any other skill.
:::

:::challenge
**Try this today**
Take an everyday object, such as an umbrella. Write one new idea for each of the seven SCAMPER questions in ten minutes.
:::

:::quiz
During the opening-up stage, a friend gives an idea that seems impossible. What should you do?
- Explain why it can't work
- Laugh and move on
- Vote on it at once
- Write it down, and try to build on it ✓
:::

## Summary

- First open up without judging. Then narrow down.
- Use brainwriting, SCAMPER, the worst idea and borrowing.
- Look for many ideas, and test the best ones quickly.
`,

11: `# Making Better Decisions

Which elective? Which offer? Move to another city or stay? You can't be certain about the future. You can decide in a way that you'll respect later, whatever happens.

![A decision table comparing two job offers with weights and scores](/productivity_problem_solving_images/image_11.png)

## Match the Effort to the Decision

| Decision | How to treat it |
|---|---|
| Small, easy to change (lunch, a pen) | Decide in seconds |
| Medium (an elective, a laptop) | Compare a few options, and decide this week |
| Big, hard to undo (a course, a loan, a job with a bond) | Take time, collect facts, ask people |

Many of us do the opposite. We think for an hour about a phone cover, and accept an offer in five minutes.

## A Simple Process

1. **Write the question clearly.** Not "Should I take the job?" but "Which of these three options is best for the next two years?"
2. **List real options.** If you have only two, look for a third.
3. **Decide what matters,** and how much.
4. **Get facts,** especially about your weakest assumption. Talk to someone who has done it.
5. **Compare** in a table.
6. **Decide, and act.** Set a date, or you'll keep thinking.
7. **Review later.** What did I know, and what did I miss?

## Using a Decision Table

Give each factor a weight from 1 to 5, and score each option. Multiply and add. If the winner disappoints you, that is useful information. Perhaps you gave the wrong weight to something. The table is there to help you think.

:::scenario
**Two offers**
Sameer has two offers. One pays ₹60,000 a year more. The other has six months of training in the area he wants. His uncle says, "Take the money." Sameer writes what matters: learning 5, pay 4, distance 2. The training offer wins by a little. He then calls two people who joined last year. Both say that the training is real. He chooses it, and he can explain why.
:::

## Traps to Watch

- **Sunk cost:** "I've already spent two years on it." The past is spent. Ask what is best from today.
- **The first number:** a shop shows ₹9,999 crossed out, so ₹5,999 feels cheap. Is it worth ₹5,999 to you?
- **Following the crowd:** your friends' choice fits their lives, not necessarily yours.
- **Fear of regret:** doing nothing is also a decision, and it has a cost.
- **Strong feelings:** don't decide something big when you are angry, excited or exhausted.

## Two Quick Tests

- **10/10/10:** how will I feel about this in ten minutes, ten months and ten years?
- **The friend test:** what would I tell a friend in the same position?

:::insight
**A good decision can have a bad result**
You carry an umbrella because rain is likely, and it stays dry. The decision was still sensible. Judge a decision by what you knew at the time, not only by what happened.
:::

:::mistake
**Asking everyone**
Fifteen opinions make you more confused. Ask two or three people who know the subject and care about you. Then decide for yourself.
:::

:::challenge
**Try this today**
Take a decision you are facing. Write three options, three things that matter with weights, and the one fact you need to find out.
:::

:::quiz
You dislike your course, but you've paid for a year of it. What should guide your next decision?
- The money you've already paid
- What is best for you from today onwards ✓
- What your friends are doing
- How embarrassed you'd feel
:::

## Summary

- Spend more time on decisions that are big and hard to undo.
- List options, weigh what matters, check facts, and set a date.
- Ignore sunk costs, and judge a decision by what you knew then.
`,

12: `# Using AI Tools Well for Study & Work

AI assistants can explain, summarise, write and code. Used well, they are like a patient tutor. Used badly, they do your thinking for you, and leave you with nothing to say in the interview.

![Good uses of AI, things to check first and things not to do](/productivity_problem_solving_images/image_12.png)

## Good Ways to Use AI for Learning

- "Explain recursion to me as if I were twelve, with an example from daily life."
- "Ask me ten questions about this chapter, one at a time. Tell me what I got wrong."
- "Here is my solution. Don't give me the answer. Where is the first mistake?"
- "Interview me for a junior data analyst role."
- "What are three weak points in my argument?"

Notice that in all of these, **you** still do the thinking.

## How to Ask

| Part | Example |
|---|---|
| Situation | "I'm a second-year civil student." |
| Task | "Explain bending moment." |
| Limits | "Use simple English, under 200 words." |
| Example or format | "Give one worked example with numbers." |

Then continue the conversation: "That part isn't clear. Try another example."

## Always Check

AI tools can be wrong and sound completely certain. They may invent facts, quotations, books, laws or website addresses. This is often called **hallucination**. So:

- Check facts, numbers and dates in a reliable source.
- Open every source it mentions. Does it exist, and does it say that?
- Run the code, and test it with unusual inputs.
- For health, law or money, ask a qualified person.
- Watch for bias. Its answers reflect the data it learned from.

:::scenario
**Two students, one tool**
Yash asks AI for a complete project, submits it, and gets a good mark. In the interview he is asked, "Why did you choose this database?" He has no answer.
Ananya builds the project herself. She uses AI to explain errors, and to suggest tests. She can explain every line, including two suggestions from AI that she rejected, and why. Ananya gets the job.
:::

## Honesty and Privacy

- Follow your college's and company's **rules** on AI. If you aren't sure, ask. If you must say that you used it, say so.
- Never use it in an exam or a hiring test unless it is allowed.
- Don't paste personal data, passwords, Aadhaar numbers, client information or company code into a public tool. You may not know who can see it, or how long it is kept.
- Don't put a friend's photo or voice into a tool without permission.

## Will AI Take My Job?

Nobody knows exactly how work will change. Some tasks will disappear, and new ones will appear. People who understand their subject, check results, talk to other people and keep learning will be in a better position than those who can only copy an answer.

:::tip
**Try first**
Work on a problem yourself for fifteen or twenty minutes before you ask. The struggle is what builds the skill. Then ask for a **hint**, not the answer.
:::

:::mistake
**Sending AI text without reading it**
Long, smooth, empty paragraphs are easy to recognise. So is a letter that still says "[your name here]". Rewrite it in your own words, and add details that only you know.
:::

:::challenge
**Try this today**
Choose a topic you studied this week. Ask an AI tool to quiz you with five questions. Then check one of its answers in your textbook.
:::

:::quiz
An AI tool gives you a perfect quotation, with the book and page number, for your report. What should you do?
- Use it, because the details look exact
- Ask the tool whether it is sure
- Find the book, and check that the quotation is really there ✓
- Change a few words and use it
:::

## Summary

- Use AI to explain, quiz and give feedback, so that you still do the thinking.
- Check facts, sources and code, because it can be confidently wrong.
- Follow the rules, protect private data, and be able to explain all your work.
`,
}

export default productivityProblemSolvingContent
