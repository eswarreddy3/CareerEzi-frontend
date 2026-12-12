// Agent Memory, Context & State Management — Basic → Intermediate → Advanced (18 topics)
// Extracted verbatim from Course_6.docx (Course 6 of 11, Agentic AI domain).
// Diagrams served from /public/agentic_memory_context_state_images/image_*.png
// Course id: "agentic-memory-context-state"  →  registered in content/index.ts
//
// Create these in the super-admin UI (/super-admin/courses); lesson `order` is
// global across the course, so it must match the keys below exactly.
//
//   Basic         — The types of agent memory, conversation and context handling, and how state differs from memory.
//     1  Agent Memory Fundamentals
//     2  Short-Term Memory
//     3  Conversation Memory
//     4  Context Management
//     5  State vs Memory
//     6  Agent State
//   Intermediate  — Long-term, semantic and episodic memory, and how memories are stored, retrieved and updated.
//     7  Long-Term Memory
//     8  Semantic Memory
//     9  Episodic Memory
//    10  Memory Storage
//    11  Memory Retrieval
//    12  Memory Updating
//   Advanced      — Persistence, consolidation, management, optimisation, shared memory and memory-augmented agents.
//    13  Persistent Memory
//    14  Memory Consolidation
//    15  Memory Management
//    16  Memory Optimization
//    17  Multi-Agent Memory
//    18  Memory-Augmented Agents

const agenticMemoryContextStateContent: Record<number, string> = {
1: `# TOPIC 1: Agent Memory Fundamentals

A language model has no memory of its own between calls. Everything it 'remembers' in an agent is something the surrounding system chose to store and chose to show it again. Memory is therefore not a feature of the model but a design decision — one of the most important in any agent.
This topic introduces the kinds of memory agents use, borrowed from the study of human memory: working, short-term and long-term, with long-term memory divided into semantic, episodic and procedural. It explains what each is for, where each lives, and how they work together.

:::definition
**Agent Memory**
Agent memory is the set of mechanisms by which an agent system retains information beyond a single model call — in the current context, within a session, or across sessions — and makes the relevant parts available to the model when needed.
:::

:::insight
**Why This Matters**
Without memory, an agent forgets the user's name between messages, repeats questions already answered, loses track of multi-step tasks and cannot learn from experience. With badly designed memory, it remembers the wrong things, fills its context with noise, or leaks one user's information to another.
:::

![Figure 1.1 — Working memory (the context), short-term memory (the session), and three kinds of long-term memory: semantic, episodic and procedural.](/agentic_memory_context_state_images/image_1.png)

**Figure 1.1** — Working memory (the context), short-term memory (the session), and three kinds of long-term memory: semantic, episodic and procedural.

:::scenario
**Example — A Travel Agent's Memory**
When Priya asks a travel agent to 'book my usual Delhi trip', every box in the diagram contributes. Working memory holds this message, the tools and the rules. Short-term memory holds what she said two messages ago: 'next Tuesday, back Thursday'. Semantic memory supplies facts: she prefers aisle seats and her company's travel policy caps hotels at ₹8,000 a night. Episodic memory recalls that her last three Delhi trips used the same hotel near Connaught Place and that one flight was cancelled. Procedural memory supplies the method: check policy, search flights, hold, then ask for approval. Without any one of these, the agent would ask more questions or make worse choices.
:::

## 1.1 The Memory Types

| Type | Holds | Lifetime | Typical location |
|---|---|---|---|
| Working | What the model sees in this call | One call | Context window |
| Short-term | This session's messages and results | One session | Message list, session store |
| Semantic (long-term) | Facts and knowledge | Months or longer | Profile store, knowledge graph |
| Episodic (long-term) | Past events and their outcomes | Months or longer | Vector store of episodes |
| Procedural (long-term) | How to do things | Long | Prompts, method libraries, insights |

:::note
**Note to Remember**
The human-memory terms are analogies, not precise biology. They are useful because they separate questions that need different storage and retrieval: 'what is true?', 'what happened?' and 'how do I do this?'
:::

## 1.2 The Memory Loop

Every memory system has two paths. The read path decides what to retrieve and put into the context before the model acts. The write path decides what to save after the model acts. Both are usually code, sometimes helped by the model — and both need rules.

**💻 Memory Around One Turn**

\`\`\`python
def handle_turn(user_id, message):
    # READ: build working memory from the other stores
    profile   = semantic.get(user_id)                   # facts
    episodes  = episodic.search(user_id, message, k=3)  # similar past events
    history   = session.recent(user_id, n=6)            # short-term
    context   = assemble(SYSTEM, profile, episodes, history, message)

    reply = agent.run(context)

    # WRITE: save what's worth keeping
    session.append(user_id, message, reply)
    for fact in extract_facts(message, reply):
        semantic.upsert(user_id, fact)                  # with rules (see updating)
    return reply
\`\`\`

## 1.3 What Memory Makes Possible

- Continuity: the conversation doesn't restart with every message.
- Personalisation: preferences and history shape responses.
- Task persistence: long tasks survive interruptions.
- Learning: past outcomes improve future decisions.
- Efficiency: known facts don't have to be asked for again.

:::scenario
**Example — The Cost of No Memory**
A B2B support agent without long-term memory asked every returning customer for their GST number, company address and preferred contact method. Adding a small semantic profile per customer removed an average of three questions per conversation and made the agent noticeably more pleasant to deal with.
:::

## 1.4 What Memory Costs

Memory is not free. Every retrieved memory takes context space and tokens. Every stored memory is data that must be secured, kept accurate and eventually deleted. Wrong memories are worse than none, because the agent will act on them confidently.

:::mistake
**Common Pitfall**
Storing everything 'just in case' leads to large, noisy memory stores where retrieval surfaces irrelevant or outdated items. Decide what is worth remembering, and for how long.
:::

:::insight
**Real-World Case Study — Memory in a Consumer Assistant**
In February 2024, OpenAI began testing a memory feature for ChatGPT that let the assistant remember details users shared — such as preferences or ongoing projects — across conversations, with controls to view, delete or turn memory off. The feature was later extended, and in April 2025 OpenAI added the ability to reference past chat history more broadly. The rollout surfaced the practical questions this course addresses: what to remember, how users see and correct it, how to avoid remembering things users did not want kept, and how memory affects the relevance of answers.
:::

## Common Misconceptions

**✗ Misconception:** The model remembers previous conversations.
**✓ Reality:** The model is stateless. Only what the system stores and re-supplies is 'remembered'.
**✗ Misconception:** More memory always makes a better agent.
**✓ Reality:** Irrelevant or outdated memories add cost and can mislead. Memory must be selective.
**✗ Misconception:** Memory is one database.
**✓ Reality:** Different kinds of memory need different stores and retrieval methods.

## Topic Summary

- Agent memory is designed by the system; the model itself is stateless.
- Types: working (context), short-term (session), and long-term semantic, episodic and procedural.
- Every memory system has a read path (retrieve into context) and a write path (save what matters).
- Memory enables continuity, personalisation, task persistence, learning and efficiency.
- Memory costs context, tokens, security effort and accuracy maintenance.`,

2: `# TOPIC 2: Short-Term Memory

Short-term memory is what the agent keeps from the current session: recent messages, recent tool results, and the state of the conversation. In most agents it lives in the context window itself, which makes it fast and directly usable — and also limited, because the window has a fixed size and fills quickly.
This topic covers how short-term memory works as a buffer, what to pin and what to let go, eviction strategies, and the risk of losing important information when content leaves the buffer.

:::definition
**Short-Term Memory**
Short-term memory is the information an agent retains for the duration of a session or task — typically the recent message history, tool calls and results held in or near the context window — which is bounded in size and discarded or summarised when space runs out or the session ends.
:::

:::insight
**Why This Matters**
Short-term memory decides what the agent 'has in mind' right now. If it keeps the wrong things, the agent forgets what the user said a few minutes ago; if it keeps too much, the agent gets slow, expensive and distracted.
:::

![Figure 2.1 — Short-term memory as a rolling buffer: pinned items stay, new turns enter, old turns are evicted.](/agentic_memory_context_state_images/image_2.png)

**Figure 2.1** — Short-term memory as a rolling buffer: pinned items stay, new turns enter, old turns are evicted.

:::scenario
**Example — The Forgotten Order Number**
A customer gave their order number in turn 3 and then discussed options for ten turns. With a simple buffer keeping the last eight turns, turn 3 was evicted, and at turn 13 the agent asked for the order number again. Two fixes, shown in the diagram, solved it: important facts from the conversation (the user's name and order ID) are pinned so they never leave, and before any turn is evicted, a small extraction step copies anything worth keeping into the session's fact list.
:::

## 2.1 Buffer Strategies

| Strategy | How it works | Trade-off |
|---|---|---|
| Keep everything | Full history until the window is full | Simple; fails on long sessions |
| Last-N turns | Keep only the most recent N | Bounded; forgets early details |
| Token window | Keep as many recent turns as fit a budget | Uses space well; same forgetting |
| Pinned + window | Always keep key items; window for the rest | Remembers what matters |
| Summary + window | Summarise evicted turns; keep recent in full | Bounded and continuous; summaries lose detail |

## 2.2 What to Pin

- The goal and success criteria of the current task.
- Identifiers: user, account, order, ticket.
- Decisions made and commitments given ('we'll reship tomorrow').
- Constraints the user stated ('budget ₹20,000', 'not before 10 am').
- Open questions awaiting an answer.

**💻 Pinned Facts for a Session**

\`\`\`python
class Session:
    def __init__(self):
        self.pinned = {}          # key facts, never evicted
        self.turns = []           # rolling buffer

    def add_turn(self, msg, reply, max_tokens=6000):
        self.turns.append((msg, reply))
        for k, v in extract_key_facts(msg, reply):   # e.g. order_id, deadline
            self.pinned[k] = v
        while tokens(self.turns) > max_tokens:
            self.turns.pop(0)                         # evict oldest

    def context(self):
        return render_pinned(self.pinned) + render_turns(self.turns)
\`\`\`

## 2.3 Tool Results in Short-Term Memory

Tool results are often the largest items in short-term memory. Once the agent has used a result, the full output is rarely needed again; a one-line summary with any IDs usually suffices. Replacing old tool results with summaries is typically the first and cheapest step in keeping short-term memory bounded.

:::scenario
**Example — Summarising Old Results**
A research agent kept every fetched web page in full. After six pages, its context was 40,000 tokens. Replacing each page, after it had been read, with a 100-token note of the relevant findings and the URL kept the agent's context under 8,000 tokens with no loss in the quality of its final report.
:::

## 2.4 Capacity Is Smaller Than It Looks

A model's advertised context length is the maximum it can accept, not the amount it can use equally well. Performance on tasks that require finding and combining information typically declines as context grows. Treat short-term memory as more limited than the headline figure suggests.

:::mistake
**Common Pitfall**
Filling the context close to its maximum and expecting uniform recall across it leads to missed details. Keep short-term memory well below the limit, with the most important items pinned.
:::

:::insight
**Real-World Case Study — RULER and 'Effective' Context Length**
In 2024, NVIDIA researchers published RULER, a benchmark designed to measure how well long-context models actually use their context, with tasks beyond simple 'find the needle' retrieval — such as tracing variables across the text and aggregating information. Although many models claimed context windows of 32,000 tokens or more, only about half of the models tested maintained satisfactory performance at 32,000 tokens, and performance generally fell as length increased. The study introduced the useful idea of an 'effective' context length that is often much shorter than the advertised one.
:::

## Common Misconceptions

**✗ Misconception:** If it fits in the context window, the agent remembers it.
**✓ Reality:** Recall degrades with length; important items should be pinned and the buffer kept well below the limit.
**✗ Misconception:** Short-term memory is just the chat history.
**✓ Reality:** It also includes tool results, pinned facts and task state for the session.
**✗ Misconception:** Evicting old turns is harmless.
**✓ Reality:** Eviction can lose key facts. Extract and pin them before evicting.

## Topic Summary

- Short-term memory holds the current session's messages, results and key facts, usually in the context.
- Strategies: keep all, last-N, token window, pinned + window, summary + window.
- Pin goals, identifiers, decisions, constraints and open questions.
- Replace old tool results with short summaries.
- Effective context capacity is smaller than the advertised maximum.`,

3: `# TOPIC 3: Conversation Memory

Conversation memory is how an agent keeps track of a dialogue as it grows: what was asked, what was answered, what was agreed. For short chats, sending the full history works. For long ones — support threads, advisory sessions, multi-day projects — it quickly becomes too large, too slow and too expensive.
This topic compares the main conversation-memory strategies, shows how to combine them, and covers conversations that span several sessions.

:::definition
**Conversation Memory**
Conversation memory is the mechanism by which an agent represents the history of a dialogue to the model on each turn — as full text, a window of recent turns, a running summary, retrieved relevant turns, or a combination — within a token budget.
:::

:::insight
**Why This Matters**
The way conversation history is represented determines whether the agent remembers early details, how much each turn costs, and how fast it responds. The right strategy depends on conversation length and how often early details matter.
:::

![Figure 3.1 — Illustrative prompt size across 60 turns for different strategies. Only full history grows without limit.](/agentic_memory_context_state_images/image_3.png)

**Figure 3.1** — Illustrative prompt size across 60 turns for different strategies. Only full history grows without limit.

:::scenario
**Example — Choosing a Strategy for a Support Desk**
A company's support conversations average 12 turns but some reach 80. With full history (red line), long conversations became slow and expensive, and a few exceeded the context limit. Last-N window (blue) was cheap, but customers complained the agent forgot what they said at the start. The team chose window + summary (purple): the last eight turns in full, plus a running summary of everything earlier that keeps order numbers, decisions and promises exactly. Cost stayed flat after turn 10, and 'you already asked me that' complaints disappeared.
:::

## 3.1 The Strategies

| Strategy | Sends | Good for | Weakness |
|---|---|---|---|
| Full history | Every turn | Short chats | Unbounded growth |
| Last-N window | Recent N turns | Casual chat | Forgets early details |
| Running summary | One evolving summary | Very long, low-detail chats | Loses exact wording |
| Window + summary | Summary of old + recent in full | Most assistants and support | Summary quality matters |
| Window + retrieval | Recent turns + relevant old turns | Long chats with varied topics | Retrieval can miss context |

## 3.2 Writing a Good Running Summary

**💬 Running Summary Update Prompt**

\`\`\`prompt
Update the conversation summary with the new turns.

Keep EXACTLY: names, IDs, amounts, dates, addresses, promises made
by either side, decisions, and anything the user asked to remember.
Keep briefly: topics discussed and their outcome.
Drop: greetings, repeated explanations, small talk.
If something in the new turns corrects the summary, replace the old
version.

Current summary:
{{summary}}

New turns:
{{turns}}

Return the updated summary as short bullet points, under 300 words.
\`\`\`

:::note
**Note to Remember**
Update the summary incrementally as turns leave the window, rather than re-summarising the whole conversation each time. This is cheaper and keeps earlier content stable.
:::

## 3.3 Retrieval Over Conversation History

In long conversations that range over many topics, a summary can lose details that suddenly become relevant again. Storing each turn with an embedding and retrieving the most relevant earlier turns for the current message complements the summary: the agent sees recent turns, the summary, and the specific old turns that match what the user just said.

:::scenario
**Example — The Warranty Question**
In turn 45 of a long thread, the customer asked, 'What about the warranty you mentioned?' The running summary said only 'discussed warranty options'. Retrieval over earlier turns found turn 9, where the agent had said 'extended warranty is ₹1,499 for two years', and included it. The agent answered precisely instead of re-explaining all options.
:::

## 3.4 Conversations Across Sessions

When a user returns days later, the agent needs a bridge: a short session summary saved at the end of each session, and the ability to retrieve earlier sessions when relevant. Session summaries should record what was resolved and what was left open.

:::mistake
**Common Pitfall**
Starting each new session from nothing makes returning users repeat themselves; loading every previous session in full makes the agent slow and confused. Load a short summary of recent sessions and retrieve older ones only when needed.
:::

:::insight
**Real-World Case Study — LoCoMo: Very Long Conversations**
The LoCoMo benchmark (2024, from researchers at Snap and several universities) tested how well models remember very long conversations — dialogues averaging around 300 turns across up to 35 sessions, generated with grounded personas and events. Questions required recalling single facts, reasoning across sessions, understanding time and events, and summarising. Models struggled particularly with temporal and multi-session questions; long-context approaches and retrieval both helped but still fell well short of human performance. The benchmark has since become a common test for conversation-memory systems.
:::

## Common Misconceptions

**✗ Misconception:** Sending the whole conversation is the most accurate option.
**✓ Reality:** Beyond a point, it becomes costly and recall in long contexts degrades; bounded strategies can be as good or better.
**✗ Misconception:** A summary can replace the conversation.
**✓ Reality:** Summaries lose detail; combine them with recent turns and, for long chats, retrieval.
**✗ Misconception:** Each session should start fresh.
**✓ Reality:** Returning users expect continuity; bridge sessions with short summaries and retrieval.

## Topic Summary

- Strategies: full history, last-N, running summary, window + summary, window + retrieval.
- Window + summary suits most assistants; add retrieval for long, varied conversations.
- Summaries must keep exact IDs, amounts, dates, promises and decisions.
- Update summaries incrementally as turns leave the window.
- Bridge sessions with end-of-session summaries and retrieval of older sessions.`,

4: `# TOPIC 4: Context Management

Context management decides, at every model call, exactly what goes into the context window — from all the memory sources available. It is where short-term memory, retrieved long-term memory, tool results, instructions and state compete for limited space.
This topic treats context management as a budgeting problem: priorities for each kind of content, compaction when the budget fills, and the decision to start a fresh context from saved state.

:::definition
**Context Management**
Context management is the policy and machinery that select, prioritise, compress and order the information placed in each model call's context — within a token budget — from the agent's instructions, state, memories, history and tool results.
:::

:::insight
**Why This Matters**
The context is the only thing the model sees. Good context management keeps the most relevant information present and sharp; poor management lets noise crowd out what matters, raising cost and lowering quality.
:::

![Figure 4.1 — Context parts with priorities (P1 never removed, P5 removed first) and the compaction steps triggered at 80% of the budget.](/agentic_memory_context_state_images/image_4.png)

**Figure 4.1** — Context parts with priorities (P1 never removed, P5 removed first) and the compaction steps triggered at 80% of the budget.

:::scenario
**Example — Compaction in a Long Session**
A procurement agent's context reaches the 80% trigger during a long supplier comparison. Step 1 replaces the oldest turns (P5) with a summary — enough on its own most of the time. Here it isn't, so step 2 shrinks old tool results (P4) to their key fields. The context falls to 55%. Retrieved memories (P3) are untouched, and the system prompt, goal and reserved output space (P1) are never at risk. Had the context still been too full, step 4 would start a fresh context built from the saved task state — the same approach a person takes when they start a clean page of notes.
:::

## 4.1 Priorities

| Priority | Content | Rule |
|---|---|---|
| P1 | System prompt, rules, goal, output reserve | Never removed |
| P2 | Recent turns, user profile, current state | Kept; trimmed only in emergencies |
| P3 | Retrieved memories | Reduce count before removing |
| P4 | Tool results | Shrink to key fields after use |
| P5 | Older turns | Summarise, then remove |

## 4.2 A Context Budget in Code

**💻 Budgeted Context Assembly**

\`\`\`python
BUDGET = 60_000
TRIGGER = 0.8 * BUDGET

def build_context(state):
    parts = [
        (1, SYSTEM), (1, state.goal_block()), (1, OUTPUT_RESERVE),
        (2, state.profile()), (2, state.recent_turns(8)), (2, state.status()),
        (3, state.retrieved_memories(k=6)),
        (4, state.tool_results()),
        (5, state.older_turns()),
    ]
    if total_tokens(parts) > TRIGGER:
        parts = summarise_priority(parts, 5)        # step 1
    if total_tokens(parts) > TRIGGER:
        parts = shrink_priority(parts, 4)           # step 2
    if total_tokens(parts) > TRIGGER:
        parts = reduce_memories(parts, k=3)         # step 3
    if total_tokens(parts) > BUDGET:
        return fresh_context_from_state(state)      # step 4
    return render(parts)
\`\`\`

## 4.3 Order and Stability

Order matters for both quality and cost. Put stable content first (system, tools, goal) so it can be cached, then reference material and memories, then the recent conversation, with the current request last. Keep the stable parts byte-for-byte identical between calls.

:::scenario
**Example — A Moving Timestamp**
A team placed 'Current time: …' at the top of the system prompt. Because it changed every call, prompt caching never worked, and every call paid full price for 5,000 tokens of unchanged instructions. Moving the time to the end of the context restored caching and cut input costs substantially.
:::

## 4.4 Fresh Contexts

For long tasks, it is often better to start a new, compact context from saved state than to keep compacting an old one. The new context contains the goal, the current state and plan, key findings from notes, and the next step — everything needed, nothing accumulated.

:::mistake
**Common Pitfall**
A fresh context only works if the state and notes are good. If important facts lived only in the old context, they are lost. Write them to state or notes as the task proceeds.
:::

:::insight
**Real-World Case Study — 'Context Rot'**
In mid-2025, the vector-database company Chroma published a technical report titled 'Context Rot', testing 18 language models on tasks where the relevant information was held constant while the amount of surrounding text grew. Performance degraded as input length increased, even on simple tasks such as repeating text or finding a fact, and irrelevant but similar 'distractor' text made the decline worse. The report reinforced a practical lesson for context management: adding more tokens is not neutral, and focused, curated context tends to outperform simply filling the window.
:::

## Common Misconceptions

**✗ Misconception:** Context management is only needed near the token limit.
**✓ Reality:** Quality can degrade well before the limit; manage context continuously.
**✗ Misconception:** All retrieved memories should be included.
**✓ Reality:** Include only the most relevant few; reduce before removing higher-priority content.
**✗ Misconception:** Compacting forever is fine for long tasks.
**✓ Reality:** Starting a fresh context from good saved state is often cleaner and more reliable.

## Topic Summary

- Context management selects, prioritises, compresses and orders what the model sees.
- Assign priorities; never remove P1 content; compact P5 and P4 first.
- Trigger compaction below the limit (e.g. 80%) and follow a fixed order of steps.
- Keep stable content first and unchanged for caching; put the current request last.
- For long tasks, start fresh contexts from saved state and notes.`,

5: `# TOPIC 5: State vs Memory

'State' and 'memory' are often used interchangeably, but they are different things with different jobs, lifetimes and storage. Confusing them leads to agents that lose track of tasks, or that carry stale task details into unrelated conversations.
This topic draws the line clearly: what belongs in state, what belongs in memory, how they interact at the start and end of tasks, and how frameworks represent them.

:::definition
**State and Memory**
State is the structured, current record of a specific task or session — its goal, plan, progress, pending actions and intermediate results — which exists for the task's lifetime. Memory is information retained beyond individual tasks — facts, preferences, events and lessons — used to inform future tasks.
:::

:::insight
**Why This Matters**
State needs precision, consistency and checkpointing; memory needs retrieval, updating and forgetting. Designing them separately lets each be done well, and makes it clear what should survive when a task ends.
:::

![Figure 5.1 — Each task has its own state, created at the start and archived at the end. Memory runs underneath, read at task start and written at task end.](/agentic_memory_context_state_images/image_5.png)

**Figure 5.1** — Each task has its own state, created at the start and archived at the end. Memory runs underneath, read at task start and written at task end.

:::scenario
**Example — Three Tasks for One Customer**
Task A resolves a late delivery; its state tracks the plan, step 4 of 7 and a pending approval. When Task A ends, its state is archived — nobody needs 'step 4 of 7' next month — but a lesson is written to memory: 'dispute resolved with a voucher'. Task B, a GST invoice request two weeks later, starts by reading memory: the customer prefers email and the VAT number is on file, so the agent doesn't ask again. Task B's own state is new and clean. The same pattern repeats for Task C. State is per task; memory connects them.
:::

## 5.1 Side-by-Side

| — | State | Memory |
|---|---|---|
| Question answered | Where is this task? | What do we know from before? |
| Scope | One task or session | Across tasks, per user or organisation |
| Lifetime | Task duration (then archived) | Weeks to years |
| Structure | Fixed schema | Flexible records |
| Access pattern | Read and write the whole object | Search and retrieve relevant items |
| Consistency needs | Exact, transactional | Approximate is often fine |
| Typical store | Checkpoint store / database row | Vector store, profile store, graph |

## 5.2 What Goes Where

| Information | State or memory? | Why |
|---|---|---|
| Current plan and step | State | Only meaningful for this task |
| Pending approval reference | State | Needed to resume this task |
| User prefers email | Memory | True beyond this task |
| Order ID being discussed | State (and maybe memory) | Needed now; worth remembering if the case recurs |
| Lesson: voucher worked for this delay type | Memory | Useful for future tasks |
| Retry count for step 3 | State | Operational detail |

:::mistake
**Common Pitfall**
Storing task details in long-term memory ('currently waiting for approval AP-331') leaves stale facts that later tasks may act on. Keep operational details in state; move only durable facts and lessons into memory.
:::

## 5.3 The Hand-offs

**💻 Task Start and End**

\`\`\`python
def start_task(user_id, request):
    mem = memory.retrieve(user_id, request)          # read memory
    state = State(goal=request, context_facts=mem)   # new state
    checkpoints.save(state)
    return state

def end_task(state, outcome):
    for lesson in extract_lessons(state, outcome):   # durable only
        memory.write(state.user_id, lesson)
    state.status = "done"
    checkpoints.archive(state)                       # keep for audit, not recall
\`\`\`

## 5.4 How Frameworks Represent Them

Agent frameworks increasingly make the distinction explicit. A common pattern is a checkpointer, which saves the state of one conversation thread or task after each step so it can resume, and a separate store for information shared across threads — such as user profiles or learned facts.

:::insight
**Real-World Case Study — Checkpointers and Stores in LangGraph**
The LangGraph framework distinguishes between 'short-term memory', persisted by a checkpointer that saves the graph's state for a particular thread after each step, and 'long-term memory', kept in a separate store that can be read and written across threads, organised by namespaces such as a user ID. Checkpoints allow a conversation or task to resume exactly where it stopped, and to be inspected or rewound; the store holds information meant to outlive any single thread. The design mirrors the state/memory split described in this topic.
:::

:::scenario
**Example — Fixing a Confused Agent**
An agent stored everything — plans, pending steps and customer preferences — in one 'memory' collection. A new task for the same customer retrieved 'next step: send refund confirmation' from an old, finished task and sent a confusing email. Splitting operational data into per-task state, and allowing only durable facts into memory, stopped the cross-task confusion.
:::

## Common Misconceptions

**✗ Misconception:** State and memory are the same thing.
**✓ Reality:** State tracks one task's progress; memory carries knowledge across tasks.
**✗ Misconception:** Everything about a task should be remembered.
**✓ Reality:** Only durable facts and lessons go to memory; operational details stay in state.
**✗ Misconception:** State can live in the conversation history.
**✓ Reality:** State should be a structured, checkpointed object so tasks can resume reliably.

## Topic Summary

- State: where this task is. Memory: what we know from before.
- State is structured, exact, task-scoped and checkpointed; memory is flexible, searchable and long-lived.
- Read memory at task start; write durable lessons at task end; archive state.
- Keep operational details out of long-term memory.
- Frameworks separate per-thread checkpoints from cross-thread stores.`,

6: `# TOPIC 6: Agent State

Agent state is the structured record of a task in progress: what it is trying to do, what it has done, what it is waiting for and what comes next. Good state design is what lets agents pause, resume after crashes, wait for approvals and be inspected by people.
This topic covers what to put in the state object, task status and its transitions, checkpointing, and choices about where state is stored.

:::definition
**Agent State**
Agent state is the structured, persisted data describing a task's current condition — including its goal, plan, current step, results so far, pending external events, status, counters and costs — saved at defined points so the task can be resumed, audited and controlled.
:::

:::insight
**Why This Matters**
Without explicit state, an agent's progress exists only in its context, which can be lost, truncated or misread. With it, tasks survive restarts, approvals can take hours, and anyone can see exactly where a task stands.
:::

![Figure 6.1 — A state object and the status machine it moves through. State is saved to a checkpoint store after every step.](/agentic_memory_context_state_images/image_6.png)

**Figure 6.1** — A state object and the status machine it moves through. State is saved to a checkpoint store after every step.

:::scenario
**Example — Surviving an Approval Wait**
Task T-8812 is a refund. After step 2, the agent requests approval for ₹4,500 and the status becomes \`waiting_approval\` with the approval reference AP-331 stored under \`pending\`. The process can then stop entirely — no model is running. Three hours later, a supervisor approves. The system loads T-8812 from the checkpoint store, sees status \`waiting_approval\` and the approval now granted, sets status to \`running\`, and continues from step 3. The cost so far (₹4.20) and attempt counts carry over, so limits still apply.
:::

## 6.1 The State Object

| Field | Purpose |
|---|---|
| \`task_id\`, \`user_id\` | Identity and ownership |
| \`goal\`, \`criteria\` | What 'done' means |
| \`plan\`, \`step\` | Where the task is |
| \`results\` | Outputs of completed steps (IDs, values) |
| \`pending\` | What the task is waiting for (approval, reply, job) |
| \`status\` | \`pending\` / \`running\` / \`waiting\` / \`done\` / \`failed\` |
| \`attempts\`, \`cost\`, \`started_at\` | Limits and accounting |
| \`version\`, \`updated_at\` | Concurrency control and audit |

## 6.2 Status Transitions

A small, explicit set of statuses and allowed transitions prevents confusion. A task cannot go from \`done\` back to \`running\` without an explicit reopen; a \`waiting\` task only resumes when its pending event arrives. Enforcing transitions in code catches bugs such as a task being run twice.

**💻 Enforcing Transitions**

\`\`\`python
ALLOWED = {
  "pending": {"running"},
  "running": {"waiting", "done", "failed"},
  "waiting": {"running", "failed"},       # resume, or time out
  "done":    set(),
  "failed":  {"pending"},                  # explicit retry only
}

def set_status(state, new):
    if new not in ALLOWED[state.status]:
        raise InvalidTransition(f"{state.status} → {new}")
    state.status = new
    state.version += 1
    checkpoints.save(state, expected_version=state.version - 1)  # optimistic lock
\`\`\`

:::note
**Note to Remember**
Saving with an expected version prevents two workers from updating the same task at once: the second save fails, and that worker reloads the latest state.
:::

## 6.3 Checkpointing

- Save state after every step that changes it, especially after side effects.
- Record side effects immediately after they succeed, so a restart never repeats them.
- Keep old checkpoints for a while: useful for debugging, audits and 'rewinding'.
- Make state serialisable (plain JSON) so it can be stored and inspected easily.

:::scenario
**Example — The Crash After the Email**
A worker crashed right after sending a confirmation email but before saving state. On restart, the task re-ran the step and sent the email again. Moving the save to immediately after the send — and giving the email tool an idempotency key derived from the task and step — made duplicates impossible.
:::

## 6.4 Where State Lives

State can be kept in your own database, in a workflow engine designed for durable execution, or on a model provider's servers through stateful APIs. Keeping state in your own systems gives the most control and portability; provider-managed state is convenient but ties the agent to that provider's API design and lifecycle.

:::mistake
**Common Pitfall**
Relying on a provider's conversation objects as your only record of task state makes migration, audit and recovery harder. Keep your own authoritative state even when using stateful APIs.
:::

:::insight
**Real-World Case Study — Stateful APIs Change**
In November 2023, OpenAI launched the Assistants API, which stored conversation 'threads' and runs on OpenAI's servers so developers did not have to manage history themselves. In March 2025, it introduced the Responses API with a different approach to conversation state, and later announced plans to retire the Assistants API in favour of the newer design, with a migration period for developers. Teams that had kept their own task state and history could migrate by changing how they called the model; teams whose only record lived in provider-managed threads had more work to do. The episode illustrates why an agent's authoritative state belongs in systems you control.
:::

## Common Misconceptions

**✗ Misconception:** The conversation history is the agent's state.
**✓ Reality:** History is unstructured and can be truncated; state should be a structured, checkpointed object.
**✗ Misconception:** Saving state at the end of the task is enough.
**✓ Reality:** Save after every state-changing step, especially side effects.
**✗ Misconception:** Provider-managed threads remove the need for your own state.
**✓ Reality:** Keep your own authoritative state for portability, audit and recovery.

## Topic Summary

- Agent state records goal, plan, step, results, pending events, status, counters and version.
- Use a small set of statuses with enforced transitions.
- Checkpoint after every state-changing step; record side effects immediately.
- Use versioned saves to prevent concurrent updates.
- Keep authoritative state in systems you control.`,

7: `# TOPIC 1: Long-Term Memory

Long-term memory lets an agent carry knowledge across sessions: who a customer is, what they prefer, what happened last time, what worked. It turns a sequence of disconnected conversations into a relationship.
This topic covers the architecture of long-term memory — the write path that decides what to keep, and the read path that decides what to bring back — along with what makes a memory worth storing and how to evaluate a memory system.

:::definition
**Long-Term Memory**
Long-term memory is information an agent system stores beyond the current session — facts, preferences, events and learned procedures — organised so that relevant items can be retrieved and supplied to the model in future sessions.
:::

:::insight
**Why This Matters**
Users expect agents to remember what they have been told. Long-term memory reduces repetition, enables personalisation and continuity, and lets agents improve over time. Done poorly, it recalls the wrong things or keeps outdated facts.
:::

![Figure 1.1 — The write path extracts and filters memories after an interaction; the read path retrieves and injects relevant memories before the next one.](/agentic_memory_context_state_images/image_7.png)

**Figure 1.1** — The write path extracts and filters memories after an interaction; the read path retrieves and injects relevant memories before the next one.

:::scenario
**Example — Remembering Where to Ship**
In March, a customer mentions in passing: 'Please ship to our office, not my home — I'm never there.' On the write path, the extraction step finds a candidate fact about delivery preference, the filter decides it is durable and useful, and it is stored with its source and date. In May, the same customer orders again. On the read path, the new message is used to search memory, the delivery preference is retrieved and injected, and the agent confirms: 'Shall I send this to your office address as before?' — without the customer having to repeat it.
:::

## 1.1 The Write Path

**💬 Memory Extraction Prompt**

\`\`\`prompt
From the conversation below, extract facts worth remembering about
the user for FUTURE conversations.

Keep: stable preferences, important personal or business details,
commitments, recurring problems, explicit 'remember this' requests.
Skip: one-off details of this task, small talk, anything sensitive
(health, finances beyond what's needed, passwords, card numbers),
and anything the user asked not to be kept.

Return JSON list: [{"fact": str, "type": "preference"|"profile"|
  "event"|"commitment", "confidence": "high"|"medium", "quote": str}]
Return [] if nothing qualifies.

<conversation>{{conversation}}</conversation>
\`\`\`

- Extract at the end of a session, or when turns leave short-term memory.
- Keep the source (conversation, date) and a supporting quote.
- Filter out sensitive and one-off information.
- Compare with existing memories before writing (see Memory Updating).

## 1.2 The Read Path

- Always load a small, stable profile (name, key preferences) for known users.
- Search for memories relevant to the current message.
- Include only the top few, with their dates, in a labelled block.
- Tell the model to treat memories as possibly outdated and to confirm important ones.

**💬 Injected Memory Block**

\`\`\`prompt
<memories about this user — may be outdated; confirm before acting
 on anything important>
- Prefers delivery to office address (said 3 Mar 2025)
- Company: Acme Ltd, GSTIN 29ABC… (verified 12 Jan 2025)
- Had a late-delivery dispute via Vellore hub (Feb 2025)
</memories>
\`\`\`

## 1.3 What Makes a Good Memory

| Property | Good | Bad |
|---|---|---|
| Durable | 'Prefers email updates' | 'Is waiting for a callback today' |
| Specific | 'Ships to Chennai office, Anna Salai' | 'Has an office somewhere' |
| Sourced | Linked to the conversation and date | Unknown origin |
| Actionable | Changes what the agent does | Trivia |
| Appropriate | Expected by the user | Sensitive detail the user didn't intend to share |

:::mistake
**Common Pitfall**
Remembering things users did not expect — a health condition mentioned once, a family detail — can feel intrusive even when accurate. Be conservative about what categories of information are stored, and let users see and delete their memories.
:::

## 1.4 Evaluating Long-Term Memory

Test memory with multi-session scenarios: facts stated in early sessions, questions asked in later ones. Check that the agent recalls correctly, updates when facts change, reasons about when things happened, and says 'I don't know' rather than inventing a memory.

:::insight
**Real-World Case Study — LongMemEval**
LongMemEval (2024) is a benchmark of 500 questions embedded in long, multi-session chat histories, designed to test five long-term memory abilities: extracting information, reasoning across sessions, reasoning about time, handling updated knowledge, and abstaining when the answer was never given. The authors reported that commercial chat assistants and long-context models showed accuracy drops of around 30% when information had to be remembered across sustained interactions, and proposed design improvements — such as splitting sessions into rounds, adding time information to memories, and expanding retrieval keys with extracted facts — that improved recall.
:::

## Common Misconceptions

**✗ Misconception:** Long-term memory means saving all conversations.
**✓ Reality:** It means extracting and keeping selected, durable information in a retrievable form.
**✗ Misconception:** Retrieved memories are facts.
**✓ Reality:** They may be outdated; present them with dates and confirm important ones.
**✗ Misconception:** If memory recall works in a demo, it works.
**✓ Reality:** Test with multi-session scenarios including updates, time and questions with no answer.

## Topic Summary

- Long-term memory persists selected information across sessions.
- Write path: extract, filter, source and compare before storing.
- Read path: profile + relevant memories, few and dated, labelled as possibly outdated.
- Good memories are durable, specific, sourced, actionable and appropriate.
- Evaluate with multi-session tests covering recall, updates, time and abstention.`,

8: `# TOPIC 2: Semantic Memory

Semantic memory holds facts: who the user is, what company they work for, what they prefer, which products they own, how things relate. Unlike episodic memory, it is not about when something happened but about what is true.
This topic covers representing semantic memory as profiles and as graphs of entities and relationships, handling facts that change over time, and keeping semantic memory consistent.

:::definition
**Semantic Memory**
Semantic memory is an agent's store of general and user-specific facts — attributes, preferences and relationships between entities — represented as structured records or a knowledge graph, and used to answer 'what is true?' questions.
:::

:::insight
**Why This Matters**
Facts drive correct actions: the right address, the right tax number, the right contact channel. Structured semantic memory makes these facts easy to retrieve exactly, update cleanly and verify.
:::

![Figure 2.1 — Semantic memory as a graph. Each relationship has a source or time range; outdated facts are closed rather than deleted.](/agentic_memory_context_state_images/image_8.png)

**Figure 2.1** — Semantic memory as a graph. Each relationship has a source or time range; outdated facts are closed rather than deleted.

:::scenario
**Example — The Address Change**
The graph records that Priya works at Acme Ltd, that Acme has a verified GSTIN, and that Priya prefers aisle seats. Until February 2025, Acme shipped to its Bengaluru office. In March, Priya said deliveries now go to the Chennai office. Instead of overwriting the old fact, the system closed the Bengaluru edge ('until Feb 2025') and added a new Chennai edge ('from Mar 2025'). When a question arrives about a February shipment, the agent can still see where it would have gone; for new orders, it uses Chennai.
:::

## 2.1 Profiles and Graphs

| Representation | Looks like | Good for | Limits |
|---|---|---|---|
| Flat profile | \`{name, email, preferences…}\` | Simple per-user facts | Relationships, history of changes |
| Fact list | \`[subject, predicate, object]\` records | Flexible facts, easy updates | Multi-hop questions |
| Knowledge graph | Nodes and typed edges | Relationships, multi-hop, time | More complex to build |

**💻 Temporal Facts**

\`\`\`python
facts = [
  {"s": "Acme Ltd", "p": "ships_to", "o": "Bengaluru office",
   "valid_from": "2023-06-01", "valid_to": "2025-02-28", "source": "chat 2023-06-01"},
  {"s": "Acme Ltd", "p": "ships_to", "o": "Chennai office",
   "valid_from": "2025-03-01", "valid_to": None, "source": "chat 2025-03-03"},
]

def current(s, p, on=None):
    on = on or today()
    return [f for f in facts if f["s"] == s and f["p"] == p
            and f["valid_from"] <= on and (f["valid_to"] is None or on <= f["valid_to"])]
\`\`\`

## 2.2 Extracting Facts

Facts are extracted from conversations, documents and tool results. Extraction should normalise entity names ('Acme', 'Acme Ltd', 'ACME Limited' → one entity), attach a source, and assign a confidence. Facts from verified systems (a CRM record) should outrank facts inferred from chat.

:::scenario
**Example — Entity Resolution**
Without normalisation, one customer's memory held three separate entities: 'Acme', 'Acme Ltd' and 'Acme Limited, Bengaluru', each with different facts. The agent sometimes used an old GSTIN attached to one of them. Adding an entity-resolution step that matched names against the CRM's company records merged them into one entity with one GSTIN.
:::

## 2.3 Consistency

- One current value per single-valued attribute (e.g. primary email).
- Close old values with an end date instead of deleting them.
- Prefer verified sources over inferred ones when facts conflict.
- Flag conflicts that can't be resolved automatically for confirmation.
- Periodically re-verify important facts against systems of record.

:::mistake
**Common Pitfall**
Letting semantic memory become a second, unofficial copy of your CRM invites drift. For facts owned by a system of record — addresses, tax numbers, contracts — read from that system, and store only references or user preferences in memory.
:::

:::insight
**Real-World Case Study — Temporal Knowledge Graphs for Agent Memory**
In 2025, the company Zep described its memory architecture built on Graphiti, an open-source temporal knowledge graph engine. Facts extracted from conversations and business data are stored as graph edges with validity periods, so when new information contradicts an old fact, the old edge is marked as no longer valid rather than deleted. This lets agents answer both 'what is true now?' and 'what was true then?', and reason across related entities. The design illustrates the value of combining graph structure with time for semantic memory.
:::

## Common Misconceptions

**✗ Misconception:** Semantic memory is just a user profile.
**✓ Reality:** Profiles are one form; fact lists and knowledge graphs capture relationships and change over time.
**✗ Misconception:** When a fact changes, overwrite it.
**✓ Reality:** Close the old fact with an end date so history remains available.
**✗ Misconception:** Memory should hold a copy of all business data.
**✓ Reality:** Read authoritative data from systems of record; store preferences and references.

## Topic Summary

- Semantic memory stores facts: attributes, preferences and relationships.
- Represent it as profiles, fact lists or knowledge graphs depending on needs.
- Attach sources, confidence and validity periods to facts.
- Resolve entities, keep one current value per attribute, prefer verified sources.
- Don't duplicate systems of record; re-verify important facts.`,

9: `# TOPIC 3: Episodic Memory

Episodic memory records what happened: a specific interaction, the situation, what the agent did and how it turned out. It lets an agent say 'last time this happened, we tried X and it worked' — the basis of experience.
This topic covers what an episode record contains, how episodes are segmented and stored, how similar episodes are retrieved, and how episodes feed both decisions and later consolidation.

:::definition
**Episodic Memory**
Episodic memory is an agent's record of specific past events — each with its time, context, actions taken and outcome — stored so that episodes similar to the current situation can be retrieved to inform decisions.
:::

:::insight
**Why This Matters**
Facts say what is true; episodes say what works. An agent that can recall how similar situations turned out makes better choices than one that reasons from scratch every time.
:::

![Figure 3.1 — A timeline of episodes, each with situation, action and outcome. For a new situation, similar episodes are retrieved and their outcomes compared.](/agentic_memory_context_state_images/image_9.png)

**Figure 3.1** — A timeline of episodes, each with situation, action and outcome. For a new situation, similar episodes are retrieved and their outcomes compared.

:::scenario
**Example — Learning From Vellore Delays**
A new ticket arrives: a parcel stuck at the Vellore hub for five days. The agent searches episodic memory for similar situations and finds three: in January, a voucher was offered and the customer churned; in February and March, express reshipping resolved the issue, and one customer placed a repeat order. The retrieved outcomes point clearly to reshipping. The agent does not need a written rule about Vellore — the episodes carry the lesson.
:::

## 3.1 The Episode Record

**💻 An Episode**

\`\`\`json
{
  "episode_id": "EP-2025-03-03-0142",
  "user_id": "U-2231",
  "time": "2025-03-03T11:20+05:30",
  "situation": "Parcel delayed 5 days at Vellore hub; customer upset",
  "tags": ["late_delivery", "vellore_hub"],
  "actions": ["track_parcel", "reship(express)", "reply"],
  "outcome": "resolved; customer rated 5",
  "outcome_score": 1.0,
  "summary": "Express reship resolved a 5-day Vellore delay.",
  "embedding": [ ... ]            # of situation + summary
}
\`\`\`

:::note
**Note to Remember**
Recording the outcome is what turns a log into experience. An episode without an outcome says what was done, not whether it worked.
:::

## 3.2 Segmenting Episodes

What counts as one episode? For support agents, usually one ticket or task. For long-running assistants, conversations may need to be split at natural boundaries: a change of topic, a completed task, a long pause. Good segmentation keeps each episode coherent enough to be useful when retrieved.
- Task boundaries: an episode per completed task.
- Topic shifts: split when the subject changes substantially.
- Time gaps: split after long pauses.
- Outcome events: close an episode when a result is known.

## 3.3 Retrieving Episodes

Episodes are usually retrieved by similarity of situation (via embeddings), filtered by tags or user, and ranked with outcome and recency in mind. For decisions, it helps to retrieve both successes and failures so the model can compare.

**💬 Using Retrieved Episodes**

\`\`\`prompt
<similar_past_episodes>
1. [3 Feb] Late parcel, Vellore hub → reshipped express → 5★, repeat order
2. [12 Jan] Late parcel, Vellore hub → voucher → customer churned
3. [3 Mar] Late parcel, Vellore hub → reshipped express → resolved
</similar_past_episodes>

Consider what worked and what didn't in these cases. They are
evidence, not rules: if the current case differs in an important
way, say so and decide accordingly.
\`\`\`

:::mistake
**Common Pitfall**
Treating one or two past episodes as rules leads to over-generalisation. Present episodes as evidence and let rules come from consolidated, reviewed patterns.
:::

## 3.4 From Episodes to Knowledge

Individual episodes are detailed but numerous. Over time, recurring patterns across episodes are distilled into semantic facts or procedural insights — covered in Memory Consolidation. The raw episodes remain available as evidence.

:::insight
**Real-World Case Study — Event Segmentation in EM-LLM**
EM-LLM (2024), a research method inspired by human episodic memory, organised very long inputs into 'episodes' by detecting boundaries where the model found the next text surprising — similar to how people perceive event boundaries — and then refined those boundaries. Episodes were later retrieved by similarity and by their position in time, echoing how human recall tends to bring back neighbouring events together. On long-context benchmarks, the authors reported better performance than an earlier retrieval approach. The work highlights two ideas useful for agent episodic memory: meaningful segmentation and retrieval that considers both content and time.
:::

## Common Misconceptions

**✗ Misconception:** Episodic memory is the same as chat logs.
**✓ Reality:** Episodes are structured records with situation, actions and outcome, built for retrieval.
**✗ Misconception:** One similar episode tells the agent what to do.
**✓ Reality:** Episodes are evidence; compare several and check for differences.
**✗ Misconception:** Episodes should be kept forever in full.
**✓ Reality:** Consolidate patterns into knowledge; archive or summarise old episodes.

## Topic Summary

- Episodic memory records specific events with time, context, actions and outcome.
- Outcomes turn logs into experience.
- Segment by task, topic, time gaps or outcomes.
- Retrieve similar episodes, including successes and failures, as evidence.
- Consolidate recurring patterns into semantic and procedural knowledge.`,

10: `# TOPIC 4: Memory Storage

Memory has to live somewhere. The choice of storage shapes what questions the agent can ask of its memory, how fast answers come back, how accurate they are, and how easy it is to update and delete. Most real memory systems use several stores together.
This topic compares the main storage options — vector stores, document and key-value stores, graph databases, relational databases and files — explains how vector search works, and covers practical concerns such as metadata, isolation and deletion.

:::definition
**Memory Storage**
Memory storage is the set of data stores in which an agent's memories are persisted — each suited to particular access patterns such as similarity search, key lookup, relationship traversal or exact filtering — together with the metadata and indexes that make retrieval, updating and deletion possible.
:::

:::insight
**Why This Matters**
A memory the agent cannot find is useless, and a memory it cannot delete is a liability. Choosing stores that match how memories will be queried — and designing their metadata — determines whether the memory system works in practice.
:::

![Figure 4.1 — Five kinds of store, the questions each answers best, and their typical weaknesses.](/agentic_memory_context_state_images/image_10.png)

**Figure 4.1** — Five kinds of store, the questions each answers best, and their typical weaknesses.

:::scenario
**Example — One Agent, Three Stores**
A customer-support agent uses three stores. A key-value store holds each customer's profile JSON, fetched instantly by user ID at the start of every conversation. A vector store holds past episodes, searched by similarity to the current problem. The company's relational database holds orders and tickets, queried by tools with exact filters. When the agent needs 'what does this customer prefer?' it uses the first; 'have we seen this problem before?' the second; 'what is the status of order 40028821?' the third. No single store would answer all three well.
:::

## 4.1 How Vector Search Works

A vector store saves each memory with an embedding — a list of numbers produced by an embedding model, positioned so that texts with similar meaning are close together. To retrieve, the query is embedded and the store returns the nearest memories. Approximate nearest-neighbour indexes make this fast even for millions of items.

**💻 Storing and Searching Memories**

\`\`\`python
def remember(user_id, text, meta):
    vec = embed(text)
    store.upsert(id=new_id(), vector=vec,
                 payload={"user_id": user_id, "text": text, **meta})

def recall(user_id, query, k=5):
    return store.search(vector=embed(query), limit=k,
                        filter={"user_id": user_id,            # isolation
                                "status": "active"})           # skip deleted/outdated
\`\`\`

:::note
**Note to Remember**
Always filter by owner (user or organisation) inside the query itself. Filtering after retrieval risks another user's memories being returned when filters are forgotten or buggy.
:::

## 4.2 Metadata Matters

| Metadata | Used for |
|---|---|
| \`user_id\` / \`org_id\` | Isolation between users and tenants |
| \`type\` (\`fact\`, \`episode\`, \`insight\`) | Retrieving the right kind of memory |
| \`created_at\`, \`valid_from/to\` | Recency, time reasoning, expiry |
| \`source\` | Trust, audit, deletion by source |
| \`confidence\`, \`importance\` | Ranking |
| \`status\` (\`active\`, \`superseded\`, \`deleted\`) | Excluding outdated memories |

## 4.3 Choosing Stores

- Start simple: many agents need only a profile store and one vector collection.
- Add a graph when relationships and multi-hop questions matter.
- Use existing relational databases for business records; don't copy them into memory.
- Many relational databases now support vector search (for example, PostgreSQL with pgvector), which can avoid a separate system.
- Plan deletion from the start: every store must support deleting all of a user's memories.

:::scenario
**Example — One Database Instead of Three**
A small team initially ran a separate vector database, a document store and PostgreSQL. Maintaining three systems — and deleting a user's data from all of them — was painful. Moving profiles and vectorised episodes into PostgreSQL with a vector extension simplified operations, and deletion became a single transaction. At their scale, search speed was more than sufficient.
:::

:::mistake
**Common Pitfall**
Embeddings from different embedding models are not comparable. If you change the embedding model, re-embed stored memories before mixing them in searches.
:::

## 4.4 Under the Hood

:::insight
**Real-World Case Study — HNSW**
Most vector databases use approximate nearest-neighbour algorithms to search millions of embeddings quickly. The most widely adopted is HNSW (Hierarchical Navigable Small World graphs), published by Yury Malkov and Dmitry Yashunin in 2016. HNSW builds layered graphs in which each vector links to near neighbours; a search starts on a sparse top layer and descends to denser layers, quickly homing in on close matches. It trades a small loss of exactness for very large gains in speed, which is why memory retrieval over large stores can return results in milliseconds.
:::

## Common Misconceptions

**✗ Misconception:** A vector database is all an agent's memory needs.
**✓ Reality:** Different questions need different stores: key lookup, graphs, relational queries.
**✗ Misconception:** Filtering by user can be done after retrieval.
**✓ Reality:** Filter inside the query to guarantee isolation.
**✗ Misconception:** Deletion can be added later.
**✓ Reality:** Design every store to support deleting a user's memories from the start.

## Topic Summary

- Stores: vector (similarity), document/KV (lookup), graph (relationships), relational (exact records), files (notes).
- Vector search finds memories by meaning using embeddings and approximate nearest-neighbour indexes.
- Rich metadata enables isolation, recency, trust, ranking and exclusion of outdated items.
- Start simple, avoid duplicating systems of record, and plan deletion from the start.
- Re-embed when changing embedding models.`,

11: `# TOPIC 5: Memory Retrieval

Storing memories is easy; bringing back the right ones at the right moment is hard. Retrieval decides which few memories, out of thousands, enter the agent's limited context — and so it strongly shapes the agent's behaviour.
This topic covers retrieval signals beyond simple similarity — recency and importance — query construction, filtering, hybrid search, how many memories to retrieve, and how to evaluate retrieval.

:::definition
**Memory Retrieval**
Memory retrieval is the process of selecting, from stored memories, the items most useful for the agent's current situation — typically by combining relevance to a query with signals such as recency, importance and type — and returning a small, ranked set for inclusion in the context.
:::

:::insight
**Why This Matters**
If retrieval returns irrelevant or stale memories, the agent is distracted or misled; if it misses the key memory, the agent acts as if it never knew. Retrieval quality directly limits memory's usefulness.
:::

![Figure 5.1 — Candidate memories scored on relevance, recency and importance. The two highest totals are injected.](/agentic_memory_context_state_images/image_11.png)

**Figure 5.1** — Candidate memories scored on relevance, recency and importance. The two highest totals are injected.

:::scenario
**Example — Why Similarity Alone Isn't Enough**
The query is about a refund for order 40028821. By similarity alone, an eight-month-old memory about a previous refund dispute ranks fairly high — it mentions refunds. Adding recency pulls it down, because it is old. Adding importance keeps the recent approval (AP-331) at the top, because it records a decision. The final top two are the approval from two days ago and the delay at the Vellore hub from five days ago — exactly what the agent needs to answer. The gift-wrap question from a year ago never had a chance.
:::

## 5.1 Retrieval Signals

| Signal | Measures | How computed |
|---|---|---|
| Relevance | Similarity to the current need | Embedding similarity, keyword match |
| Recency | How recently created or used | Exponential decay by age |
| Importance | How significant the memory is | Rated at write time (decision, commitment, complaint) |
| Type match | Right kind of memory | Filter: fact, episode, insight |
| Confidence | How reliable | Source and verification |

**💻 Combined Scoring**

\`\`\`python
def score(mem, query_vec, now):
    relevance  = cosine(mem.vector, query_vec)               # 0..1
    age_days   = (now - mem.last_used).days
    recency    = 0.99 ** age_days                            # decays over time
    importance = mem.importance                              # 0..1, set at write time
    return 0.5 * relevance + 0.25 * recency + 0.25 * importance

def retrieve(user_id, query, k=3):
    qv = embed(query)
    candidates = store.search(qv, limit=30, filter={"user_id": user_id, "status": "active"})
    return sorted(candidates, key=lambda m: score(m, qv, now()), reverse=True)[:k]
\`\`\`

## 5.2 Building the Query

The user's latest message is often a poor query: 'what about the other one?' says little on its own. Better queries combine the message with context — the current task, recent turns, key entities — or are rewritten by a small model into a clear search phrase.

:::scenario
**Example — Query Rewriting**
The message 'Can you do the same as last time?' retrieved nothing useful by itself. Rewriting it with the conversation context into 'customer's previous resolution for delayed delivery, order type electronics' retrieved the right episode — an express reship — and the agent offered it.
:::

## 5.3 Hybrid Search and Filters

- Combine semantic (embedding) search with keyword search for exact terms such as IDs and names.
- Apply hard filters: user, organisation, memory type, active status, date range.
- Retrieve more candidates than needed (e.g. 30), then re-rank to the final few.
- Deduplicate near-identical memories before injecting.

:::mistake
**Common Pitfall**
Pure embedding search often misses exact identifiers — \`40028821\` and \`40028812\` look nearly identical to an embedding model. Use keyword or exact-match search for IDs.
:::

## 5.4 How Many, and How to Evaluate

Few, relevant memories beat many loosely related ones. Three to six is common. Evaluate retrieval directly: build test cases where the correct memory is known, and measure how often it appears in the top-k (recall@k) and how often irrelevant memories appear.

:::insight
**Real-World Case Study — The Memory Stream in Generative Agents**
The 'Generative Agents' study (Stanford and Google, 2023) gave each simulated character a 'memory stream' of observations. To decide what to recall, it scored each memory on three signals — recency (exponential decay since last access), importance (a 1–10 rating the model gave each memory when it was created, so that 'had breakfast' scored low and 'broke up with partner' scored high), and relevance (embedding similarity to the current situation) — and combined them. The approach allowed characters to recall the right memories for conversations and plans, and has been widely adopted as a template for agent memory retrieval.
:::

## Common Misconceptions

**✗ Misconception:** Retrieval is just similarity search.
**✓ Reality:** Recency, importance, type and confidence all improve what is retrieved.
**✗ Misconception:** The user's message is the right query.
**✓ Reality:** Queries often need context or rewriting to be useful.
**✗ Misconception:** More retrieved memories give the model more to work with.
**✓ Reality:** Irrelevant memories distract; retrieve few and relevant.

## Topic Summary

- Retrieval selects a few useful memories from many.
- Combine relevance, recency, importance, type and confidence.
- Build queries from context; rewrite vague messages.
- Use hybrid search, hard filters, over-retrieve then re-rank, and deduplicate.
- Evaluate with recall@k on test cases with known correct memories.`,

12: `# TOPIC 6: Memory Updating

Memories go out of date. People move, change jobs, change preferences, correct mistakes. If memory only ever grows, it soon contains contradictions — and the agent will retrieve whichever version happens to rank higher.
This topic covers how to decide, for each new piece of information, whether to add, update, delete or ignore; how to handle contradictions and corrections; and how to respect users' requests to forget.

:::definition
**Memory Updating**
Memory updating is the process of reconciling new information with existing memories — by adding new memories, updating or superseding existing ones, deleting incorrect or unwanted ones, or making no change — so that memory stays accurate, consistent and free of duplicates.
:::

:::insight
**Why This Matters**
An agent that remembers an old address and a new one with equal confidence will eventually ship to the wrong place. Updating keeps memory trustworthy, which is what makes it useful.
:::

![Figure 6.1 — A new candidate is compared with similar existing memories, then one of four operations is chosen.](/agentic_memory_context_state_images/image_12.png)

**Figure 6.1** — A new candidate is compared with similar existing memories, then one of four operations is chosen.

:::scenario
**Example — Moving to Chennai**
The candidate fact 'We moved our delivery address to the Chennai office' arrives. The system retrieves similar existing memories and finds 'Ships to Bengaluru office (since 2023)'. The comparison step sees the same subject — delivery address — with a new value, so the operation is \`UPDATE\`: the Bengaluru memory is marked superseded with an end date, and the Chennai memory is written. Had the user said 'we also ship some orders to Chennai', the right operation would have been \`ADD\`. Had they said 'forget my address', it would have been \`DELETE\`.
:::

## 6.1 The Four Operations

| Operation | When | Example |
|---|---|---|
| \`ADD\` | New information with no similar memory | First mention of a GSTIN |
| \`UPDATE\` | Same subject, new value or more detail | New delivery address |
| \`DELETE\` | Wrong, or the user asks to forget | 'That's not my number'; 'forget this' |
| \`NO-OP\` | Already known, or not worth keeping | Repeated preference; small talk |

**💬 Update Decision Prompt**

\`\`\`prompt
New candidate memory:
  {{candidate}}
Existing similar memories:
{{similar_with_ids}}

Choose ONE operation:
- ADD: new information not covered by any existing memory
- UPDATE <id>: same subject; the candidate changes or refines it
- DELETE <id>: the candidate shows an existing memory is wrong
- NOOP: already known, or not worth storing
Return JSON: {"op": ..., "target_id": ..., "new_text": ..., "reason": ...}
\`\`\`

## 6.2 Supersede, Don't Overwrite

For facts that change over time, \`UPDATE\` should usually mean superseding: mark the old memory as no longer current, with an end date and a link to its replacement, rather than overwriting it. This keeps an audit trail and lets the agent reason about the past when needed, while retrieval returns only current memories by default.

**💻 Superseding a Memory**

\`\`\`python
def apply(op, candidate, target=None):
    if op == "ADD":
        store.insert(candidate)
    elif op == "UPDATE":
        store.update(target.id, status="superseded", valid_to=today(),
                     superseded_by=candidate.id)
        store.insert(candidate)
    elif op == "DELETE":
        store.update(target.id, status="deleted", deleted_at=now())
        schedule_hard_delete(target.id, days=30)       # per retention policy
    audit.log(op, candidate, target)
\`\`\`

## 6.3 Corrections and Forgetting

- User corrections outrank inferred memories — apply them immediately.
- 'Forget this' must remove the memory from retrieval at once and delete it per policy.
- Also delete derived memories (summaries, consolidated facts) built from forgotten items.
- Confirm to the user what was forgotten.
- Log deletions without storing the deleted content.

:::scenario
**Example — A Correction That Didn't Stick**
A user corrected their phone number, and the agent stored the new number — but a consolidated profile summary still contained the old one, and it kept reappearing. The fix was to track which summaries were derived from which memories, and to regenerate summaries whenever a source memory was updated or deleted.
:::

:::mistake
**Common Pitfall**
Deleting a memory from the main store but not from summaries, caches, or search indexes leaves it recoverable by the agent. Deletion must reach every place the information was copied.
:::

## 6.4 Updating at Scale

:::insight
**Real-World Case Study — Mem0's Update Operations**
Mem0, an open-source memory layer for AI agents, published a research paper in 2025 describing a pipeline in which candidate memories extracted from conversations are compared with similar existing memories and an LLM chooses one of four operations — \`ADD\`, \`UPDATE\`, \`DELETE\` or \`NOOP\` — before anything is written. On the LoCoMo long-conversation benchmark, the authors reported higher accuracy than several other memory approaches, with much lower latency and token use than sending the full conversation history. The explicit four-operation design shown in this topic is now a common pattern in agent memory systems.
:::

## Common Misconceptions

**✗ Misconception:** New memories can simply be appended.
**✓ Reality:** Without reconciliation, memory fills with duplicates and contradictions.
**✗ Misconception:** Updating means overwriting.
**✓ Reality:** Supersede old facts with end dates so history and audit remain.
**✗ Misconception:** Deleting from the main store is enough.
**✓ Reality:** Remove derived copies — summaries, caches, indexes — as well.

## Topic Summary

- Reconcile each candidate: \`ADD\`, \`UPDATE\`, \`DELETE\` or \`NOOP\`.
- Compare with similar existing memories before writing.
- Supersede changing facts rather than overwriting them.
- Apply user corrections immediately; honour 'forget' everywhere, including derived data.
- Audit every memory operation.`,

13: `# TOPIC 1: Persistent Memory

Persistent memory is memory that survives everything short of deliberate deletion: session ends, server restarts, deployments, model upgrades. It is what allows an agent to know a customer for years. It is also, by definition, a long-lived store of information about people — which brings obligations.
This topic covers what persistence requires technically, the controls users and organisations need, privacy and security obligations, retention and deletion, and migrating memory when models or schemas change.

:::definition
**Persistent Memory**
Persistent memory is agent memory stored durably outside any single process, session or model — with defined ownership, scope, retention, security and user controls — so that it remains available and correct across long periods and system changes.
:::

:::insight
**Why This Matters**
Persistence turns memory into a record about people. Users need to trust it, regulators may require control over it, and engineers must keep it consistent through years of change. Designing for this from the start is far easier than retrofitting it.
:::

![Figure 1.1 — A persistent memory store surrounded by the four controls it needs: user controls, retention, security and scope.](/agentic_memory_context_state_images/image_13.png)

**Figure 1.1** — A persistent memory store surrounded by the four controls it needs: user controls, retention, security and scope.

:::scenario
**Example — A Year of Memory for One Customer**
Over a year, a business customer's memory accumulates preferences, a GSTIN, several episodes and two consolidated insights. User controls let the account owner open a 'What the assistant remembers' page, correct an old contact person, and delete a memory about a past dispute. Retention rules automatically remove episode details after 12 months while keeping the consolidated insights. Security encrypts the store and logs every access. Scope ensures the memory is tied to this organisation and never retrieved for another customer, even one with a similar name. When the company upgraded its model in the middle of the year, the memory carried over unchanged.
:::

## 1.1 Technical Requirements

- Durable storage with backups and tested restore.
- Stable identifiers for users and organisations across systems.
- Schema versioning so memory formats can evolve.
- Model-independent content: store text and structured facts, not model-specific artefacts only.
- Re-embedding plans when embedding models change.
- Export and deletion for any user.

## 1.2 User and Organisation Controls

| Control | What it allows |
|---|---|
| View | See what the agent remembers |
| Edit / correct | Fix wrong or outdated memories |
| Delete | Remove individual memories or all memory |
| Pause / off | Stop new memories being created |
| Temporary sessions | Conversations that are never remembered |
| Admin policies | Organisations set what may be remembered and for how long |

:::note
**Note to Remember**
Telling users what the agent remembered — for example, a brief 'Noted: you prefer office delivery' — builds trust and catches wrong memories early.
:::

## 1.3 Privacy, Security and Retention

- Minimise: store only what serves the user; avoid sensitive categories unless clearly needed and expected.
- Never store secrets: passwords, card numbers, one-time codes, API keys.
- Encrypt at rest and in transit; restrict and log access.
- Isolate: every read filtered by owner; no cross-tenant retrieval.
- Retain by type: e.g. episodes 12 months, preferences until changed, sensitive items shorter.
- Honour deletion everywhere, including backups and derived summaries, per policy.
- Follow applicable data-protection law — for example, India's Digital Personal Data Protection Act, 2023, or the GDPR for EU residents.

:::mistake
**Common Pitfall**
Treating agent memory as 'just a cache' rather than as personal data leads to missing deletion paths, unencrypted stores and surprised users. Classify it and govern it like any other personal data.
:::

## 1.4 Migrations

Over years, memory schemas, embedding models and agent models all change. Keep memory content in plain, structured form, version the schema, run migrations with validation, and re-embed in the background before switching retrieval to the new embeddings.

:::insight
**Real-World Case Study — Windows Recall and Trust**
In May 2024, Microsoft announced Recall, a Windows feature that would periodically capture snapshots of the user's screen and make them searchable — a form of persistent personal memory. Security researchers quickly showed that early builds stored the captured data in a way other software on the machine could read, and privacy concerns grew. Microsoft delayed the launch and redesigned the feature: it became opt-in, required Windows Hello authentication to access, encrypted its data, and processed sensitive data within an isolated environment. The episode shows that persistent memory is judged as much on its controls and security as on its usefulness.
:::

## Common Misconceptions

**✗ Misconception:** Persistence just means saving to a database.
**✓ Reality:** It also means ownership, scope, retention, security, user controls and migration plans.
**✗ Misconception:** Users don't need to see agent memory.
**✓ Reality:** Visibility and control build trust and catch errors; many laws require access and deletion.
**✗ Misconception:** Memory can be tied to the current model.
**✓ Reality:** Store model-independent content so memory survives model and embedding changes.

## Topic Summary

- Persistent memory survives sessions, restarts, deployments and model upgrades.
- Requirements: durable storage, stable IDs, schema versioning, model-independent content, export and deletion.
- Give users view, edit, delete, pause and temporary-session controls; give admins policies.
- Minimise, never store secrets, encrypt, isolate, retain by type, delete everywhere.
- Plan migrations for schemas and embeddings.`,

14: `# TOPIC 2: Memory Consolidation

An agent that records every interaction accumulates thousands of episodes. Most say the same few things in different words. Consolidation is the process of turning many specific memories into fewer, more general and more useful ones — much as sleep is thought to help people consolidate the day's experiences.
This topic covers when and how consolidation runs, clustering and summarising episodes, promoting patterns into facts and insights, keeping evidence, and avoiding the errors consolidation can introduce.

:::definition
**Memory Consolidation**
Memory consolidation is a process — usually run in the background — that reorganises stored memories by grouping related items, extracting recurring patterns into compact facts or insights, merging duplicates, and archiving the detailed originals while keeping them linked as evidence.
:::

:::insight
**Why This Matters**
Without consolidation, memory grows noisy and retrieval returns many similar fragments instead of one clear fact. With it, memory stays compact, retrieval improves, and the agent's knowledge becomes more general.
:::

![Figure 2.1 — A nightly job clusters 48 raw episodes and produces two durable facts, keeping the episodes as linked evidence.](/agentic_memory_context_state_images/image_14.png)

**Figure 2.1** — A nightly job clusters 48 raw episodes and produces two durable facts, keeping the episodes as linked evidence.

:::scenario
**Example — The GST Invoice Pattern**
A B2B customer asked for a GST invoice after four separate orders. Each request was stored as an episode. Without consolidation, the agent only 'knew' this if retrieval happened to surface one of those episodes. The nightly consolidation job clustered the four episodes, recognised the pattern and wrote a semantic fact — 'always needs a GST invoice' — with high confidence and links to the four episodes. Now the agent attaches the GST invoice automatically on every order. Two delay episodes at the Vellore hub produced a second, medium-confidence fact that will strengthen or fade with more evidence.
:::

## 2.1 When Consolidation Runs

| Trigger | Example |
|---|---|
| Scheduled | Nightly or weekly per user |
| Volume | After every 20 new episodes |
| Session end | Light consolidation of that session |
| Idle time | When the agent is not serving requests |
| On demand | Before a major task for this user |

:::note
**Note to Remember**
Running consolidation in the background keeps it off the critical path: users do not wait for it, and it can use larger models or more thorough processing.
:::

## 2.2 The Consolidation Pipeline

**💻 Nightly Consolidation (sketch)**

\`\`\`python
def consolidate(user_id):
    eps = episodic.recent(user_id, since=last_run(user_id))
    for cluster in cluster_by_similarity(eps, min_size=2):
        pattern = llm.extract_pattern(cluster)       # 'always needs GST invoice'
        if pattern and support(cluster) >= 2:
            existing = semantic.find_similar(user_id, pattern.text)
            op = decide_update(pattern, existing)    # ADD / UPDATE / NOOP
            apply(op, pattern, evidence=[e.id for e in cluster],
                  confidence=confidence_from(len(cluster)))
    merge_duplicates(user_id)
    archive(episodic.older_than(user_id, days=180))  # keep, don't retrieve by default
    set_last_run(user_id, now())
\`\`\`

## 2.3 What Consolidation Produces

| Output | From | Example |
|---|---|---|
| Semantic facts | Repeated statements or behaviour | 'Always needs GST invoice' |
| Procedural insights | Repeated successful approaches | 'For this customer, email beats phone' |
| Merged memories | Duplicates and near-duplicates | Three copies of the same preference → one |
| Summaries | Long histories | '2024: 14 orders, 2 disputes, both resolved' |
| Archived episodes | Old detailed records | Available as evidence, not retrieved by default |

## 2.4 Avoiding Consolidation Errors

- Require multiple supporting episodes before promoting a pattern to a fact.
- Set confidence by evidence count and recency; let weak patterns decay.
- Keep links to evidence so any fact can be checked or explained.
- Never consolidate across users or organisations.
- Re-run consolidation when source memories are corrected or deleted.

:::mistake
**Common Pitfall**
Consolidation can turn a coincidence into a 'fact' and then apply it everywhere. A customer who once asked for weekend delivery does not always want weekend delivery. Require evidence, keep confidence, and let facts expire without reinforcement.
:::

:::insight
**Real-World Case Study — 'Sleep-Time Compute'**
In 2025, researchers at Letta (the company that grew out of the MemGPT project) and UC Berkeley published work on 'sleep-time compute': letting agents use idle time between user requests to process their context in advance — reorganising memory, drawing inferences and anticipating likely questions — so that less computation is needed when a request arrives. They reported that this could reduce the computation required at request time for similar accuracy on their reasoning tasks. The idea connects directly to consolidation: background processing, when no user is waiting, can make memory more useful and responses faster.
:::

## Common Misconceptions

**✗ Misconception:** Consolidation means deleting old memories.
**✓ Reality:** It summarises and promotes patterns, keeping originals archived as evidence.
**✗ Misconception:** Any repeated item is a reliable pattern.
**✓ Reality:** Require multiple supporting episodes and track confidence.
**✗ Misconception:** Consolidation should happen during conversations.
**✓ Reality:** Background processing keeps it off the critical path and allows more thorough work.

## Topic Summary

- Consolidation turns many specific memories into fewer, general, useful ones.
- Run it in the background on schedules, volume thresholds, session ends or idle time.
- Pipeline: cluster, extract patterns, reconcile with existing facts, merge duplicates, archive.
- Outputs: facts, insights, merged memories, summaries, archived evidence.
- Guard against over-generalisation with evidence thresholds, confidence and decay.`,

15: `# TOPIC 3: Memory Management

Memory management is the overall control of an agent's memory: deciding what lives in the context and what lives in storage, moving information between them, enforcing budgets, and keeping the whole system healthy. A useful analogy is an operating system managing a computer's fast, small memory and its large, slow storage.
This topic covers memory hierarchies, letting the agent manage its own memory through tools, system-managed versus agent-managed approaches, and the policies that keep memory within limits.

:::definition
**Memory Management**
Memory management is the set of policies and mechanisms that control how information moves between an agent's context window and its storage tiers — including what to load, what to evict, what to save, and what to forget — performed by the system, by the agent through memory tools, or both.
:::

:::insight
**Why This Matters**
The context window is small and valuable; storage is large and cheap. Good management keeps the right information in the context at the right time and everything else safely stored and findable.
:::

![Figure 3.1 — A memory hierarchy: the context window (like RAM), recall storage and archival storage, with tools for moving information between them.](/agentic_memory_context_state_images/image_15.png)

**Figure 3.1** — A memory hierarchy: the context window (like RAM), recall storage and archival storage, with tools for moving information between them.

:::scenario
**Example — The Agent Pages In a Fact**
Midway through a conversation about a new order, the customer says 'use the same courier account as last year'. That information is not in the context. The agent calls \`memory.search('courier account used last year')\`, which searches archival storage and returns 'Uses DTDC corporate account DC-8812 (set up Feb 2024)'. The fact is paged into the context for this turn. At the end of the session, the agent calls \`memory.insert\` to record that the account was used again, and older conversation turns are summarised and evicted to recall storage.
:::

## 3.1 The Hierarchy

| Tier | Analogy | Holds | Access |
|---|---|---|---|
| Context window | RAM / CPU cache | What the model is using now | Instant, expensive, small |
| Recall storage | Recent disk files | Full conversation history | Search by text or time |
| Archival storage | Long-term disk | Facts, episodes, documents | Search by meaning, filters |

## 3.2 Agent-Managed Memory

In agent-managed memory, the model is given tools to manage its own memory: search, insert, update, and sometimes edit a small always-present 'core memory' block. The agent decides when to look something up or save something, just as it decides when to call any other tool.

**💻 Memory Tools**

\`\`\`python
MEMORY_TOOLS = [
  {"name": "memory_search",
   "description": "Search long-term memory about this user when you need
     information that isn't in the conversation (past orders, preferences,
     earlier agreements). Returns up to 5 memories with dates."},
  {"name": "memory_insert",
   "description": "Save a durable fact the user shared that will matter in
     future conversations. Do not save one-off task details or secrets."},
  {"name": "core_memory_replace",
   "description": "Update the short always-visible profile block, e.g. when
     the user's name, company or main preference changes."},
]
\`\`\`

## 3.3 System-Managed vs. Agent-Managed

| — | System-managed | Agent-managed |
|---|---|---|
| Who decides | Code: fixed rules for load/save | The model, via memory tools |
| Predictability | High | Lower |
| Flexibility | Lower | High: looks up what it needs |
| Cost | Retrieval every turn | Retrieval only when the agent asks |
| Risk | May load irrelevant items | May forget to look up or save |

Most production agents combine both: the system always loads a core profile and a few top memories, and the agent can search for more or save important facts itself.

:::scenario
**Example — The Agent That Never Searched**
An agent with only agent-managed memory rarely called \`memory_search\`, and answered from the conversation alone. Adding system-managed loading of the core profile and top-3 relevant memories every turn, while keeping the search tool for deeper lookups, fixed most missed recalls.
:::

## 3.4 Policies

- Budgets per tier: context tokens, core memory size, storage per user.
- Eviction order for the context (see Context Management).
- Write rules: what may be saved, by whom, with what confidence.
- Retention and expiry rules per memory type.
- Health checks: duplicates, contradictions, stale items, storage growth.

:::mistake
**Common Pitfall**
Agent-managed memory without write rules lets the model save anything — including one-off details and sensitive information. Constrain \`memory_insert\` with descriptions, validation and filters.
:::

:::insight
**Real-World Case Study — MemGPT**
MemGPT, from UC Berkeley researchers in 2023, framed LLM memory management explicitly as an operating-system problem. The model had a limited 'main context' and could move information to and from external 'recall' and 'archival' storage through function calls — paging data in and out much as an OS moves data between RAM and disk — with system alerts when the context was nearly full. The approach let agents handle documents far larger than their context window and hold long conversations while remembering earlier details. MemGPT later evolved into the Letta framework.
:::

## Common Misconceptions

**✗ Misconception:** Memory management is just retrieval.
**✓ Reality:** It also covers eviction, saving, budgets, retention and health across tiers.
**✗ Misconception:** Letting the agent manage its own memory is always better.
**✓ Reality:** Agents may forget to search or save; combine with system-managed defaults.
**✗ Misconception:** The context window should hold as much memory as possible.
**✓ Reality:** Keep the context focused; store the rest and page it in when needed.

## Topic Summary

- Memory forms a hierarchy: context window, recall storage, archival storage.
- Memory management moves information between tiers.
- Agent-managed memory uses tools; system-managed memory uses fixed rules; combine them.
- Set budgets, eviction order, write rules, retention and health checks.
- Constrain what agents may save.`,

16: `# TOPIC 4: Memory Optimization

Memory has costs at every step: tokens to include memories in context, latency to retrieve them, storage to keep them, and computation to maintain them. Memory optimisation reduces these costs while keeping — or improving — the quality of the agent's answers.
This topic covers the main levers: fewer and better memories, compact representations, compression, caching, and measuring the trade-off between cost and quality.

:::definition
**Memory Optimisation**
Memory optimisation is the practice of reducing the token, latency, storage and processing costs of an agent's memory — through selection, compaction, compression, caching and efficient storage — while measuring and preserving task quality.
:::

:::insight
**Why This Matters**
Memory is sent with every model call, so small inefficiencies multiply across millions of calls. Optimised memory makes agents faster and cheaper, and often more accurate, because focused context helps the model.
:::

![Figure 4.1 — Illustrative context for one turn before and after optimisation: 13,000 tokens reduced to about 3,950, with quality held on the test set.](/agentic_memory_context_state_images/image_16.png)

**Figure 4.1** — Illustrative context for one turn before and after optimisation: 13,000 tokens reduced to about 3,950, with quality held on the test set.

:::scenario
**Example — Where the Savings Came From**
Before optimisation, a support agent sent the full conversation (6,200 tokens), ten retrieved memories (2,400), raw tool results (2,900) and the system prompt with tools (1,500). After optimisation: a running summary plus the last three turns (1,400), the top three memories after re-ranking (450), trimmed tool results with only needed fields (600), and the same system prompt — now cached, so it costs much less per call. The team ran its 80-case test set before and after; task success was unchanged, and responses became faster.
:::

## 4.1 The Levers

| Lever | How | Typical effect |
|---|---|---|
| Retrieve fewer, better | Re-rank; top 3 instead of top 10 | Fewer tokens, less distraction |
| Summarise history | Running summary + recent turns | Bounded conversation cost |
| Compact memories | Short, factual phrasing; no duplicates | More information per token |
| Trim tool results | Keep needed fields only | Large savings on data-heavy tasks |
| Cache stable prefix | System prompt, tools, core profile first | Lower cost and latency per call |
| Compress text | Token-level compression of long passages | Fits more into less |
| Tiered storage | Archive old items; index recent ones | Lower storage and faster search |

## 4.2 Compact Memory Formats

**💻 Verbose vs. Compact Memory**

\`\`\`text
# Verbose (≈ 60 tokens)
"In a conversation on the 3rd of March 2025, the customer mentioned that
 they would prefer all future deliveries to be sent to their office address
 rather than their home, because they are rarely at home during the day."

# Compact (≈ 15 tokens)
"Pref: deliver to office, not home (2025-03-03)"
\`\`\`

:::note
**Note to Remember**
Keep the full original in storage as evidence; inject the compact form into the context. The model needs the fact, not the story.
:::

## 4.3 Measuring the Trade-off

Every optimisation should be measured on a fixed test set: task success, answer accuracy, and memory-specific checks (did it recall the key fact?), alongside tokens, latency and cost per task. Accept an optimisation only if quality holds within an agreed tolerance.

:::scenario
**Example — An Optimisation That Went Too Far**
Reducing retrieved memories from five to one cut tokens further, but recall of the right fact on multi-session questions fell noticeably on the test set. The team settled on three, which kept recall at its previous level with most of the savings.
:::

:::mistake
**Common Pitfall**
Optimising only for token count can quietly remove the one memory that mattered. Always pair cost metrics with recall and task-success metrics.
:::

## 4.4 Compression

When long passages must be included — policy excerpts, documents, long histories — compression can help: removing low-information tokens, summarising, or asking a small model to restate content concisely. Compression works best on verbose natural-language text and worst on exact data such as IDs, numbers and code, which should never be compressed.

:::insight
**Real-World Case Study — LLMLingua**
Microsoft researchers introduced LLMLingua in 2023, a method that uses a small language model to identify and remove less important tokens from a prompt before sending it to a larger model. They reported compression of up to about 20 times with little loss in performance on several reasoning and question-answering benchmarks, and follow-up versions (such as LongLLMLingua and LLMLingua-2) targeted long contexts and faster compression. For agent memory, the work shows that much of the text we send is redundant — while reminding us to protect exact details, which aggressive compression can damage.
:::

## Common Misconceptions

**✗ Misconception:** More memory in context means better answers.
**✓ Reality:** Focused, relevant memory often gives better answers at lower cost.
**✗ Misconception:** Compression is always safe.
**✓ Reality:** It can damage IDs, numbers and exact wording; compress prose, not data.
**✗ Misconception:** Token savings are the goal.
**✓ Reality:** The goal is the same or better quality at lower cost; measure both.

## Topic Summary

- Memory costs tokens, latency, storage and processing on every call.
- Levers: fewer better memories, summaries, compact formats, trimmed results, caching, compression, tiered storage.
- Inject compact forms; keep full originals as evidence.
- Measure quality and cost together on a fixed test set.
- Never compress exact data such as IDs, amounts and code.`,

17: `# TOPIC 5: Multi-Agent Memory

When several agents work together — a researcher, an analyst, a writer, a reviewer — memory becomes a coordination problem. Each agent needs its own working notes, but they also need shared facts, shared decisions and a consistent view of the task.
This topic covers private and shared memory, the shared-board pattern, access rules, handling conflicting writes, and keeping shared memory trustworthy.

:::definition
**Multi-Agent Memory**
Multi-agent memory is the arrangement of memory in a system of cooperating agents — combining each agent's private working memory with shared stores for task facts, decisions and results — governed by rules for who may read and write what, and how conflicts are resolved.
:::

:::insight
**Why This Matters**
Without shared memory, agents duplicate work and contradict each other; with uncontrolled shared memory, they overwrite each other's work and spread errors. Structured sharing gives coordination without chaos.
:::

![Figure 5.1 — Four agents with private notes and a shared board. Each agent has specific read and write rights.](/agentic_memory_context_state_images/image_17.png)

**Figure 5.1** — Four agents with private notes and a shared board. Each agent has specific read and write rights.

:::scenario
**Example — Producing a Market Report**
The research agent reads dozens of sources; its private notes hold every search and page it read, but it writes only confirmed findings — with sources — to the shared board. The analyst agent's private memory holds its working calculations; it writes final numbers to the board. The writer reads everything on the board and writes the draft report. The reviewer can only write approvals or change requests. When the writer needed a market-size figure, it found it on the board with the analyst's name and timestamp, rather than asking the analyst to recompute it or guessing.
:::

## 5.1 Private and Shared

| Memory | Owner | Contents |
|---|---|---|
| Private working memory | Each agent | Its context, scratch notes, intermediate work |
| Shared task board | The team, for this task | Facts, decisions, results, open questions |
| Shared long-term memory | The organisation | Knowledge useful beyond this task |
| Hand-off messages | Sender → receiver | Instructions and results passed directly |

:::note
**Note to Remember**
Keep private what only one agent needs. Sharing everything floods every agent's context with others' working details.
:::

## 5.2 The Shared Board

**💻 Board Entries With Authorship and Versions**

\`\`\`python
board.write(
  key="market_size_2025",
  value={"inr_crore": 4200, "method": "top-down, 3 sources"},
  author="analyst",
  sources=["report-A p.12", "report-B p.4", "gov-stats 2024"],
  expected_version=None)            # create; fails if key already exists

entry = board.read("market_size_2025")   # value, author, version, time

board.write(key="market_size_2025", value={...}, author="analyst",
            expected_version=entry.version)   # update only if unchanged
\`\`\`

- Every entry records its author, time, version and sources.
- Writes are conditional on the version read, preventing silent overwrites.
- Entries have a status: proposed, confirmed, superseded.
- Agents read the board at the start of each step to stay current.

## 5.3 Access Rules and Conflicts

| Rule type | Example |
|---|---|
| Write scopes | Only the analyst writes numbers; only the reviewer writes approvals |
| Read scopes | The customer-facing agent cannot read internal cost notes |
| Confirmation | Research findings are 'proposed' until a second agent verifies |
| Conflict handling | Version conflict → reload, reconcile, retry; or escalate to the coordinator |

:::scenario
**Example — Two Writers, One Fact**
Two research agents working in parallel both wrote a competitor's price — ₹1,299 and ₹1,499. With versioned writes, the second write failed, the agent reloaded, saw the conflict, and marked the entry 'disputed' with both sources. The coordinator asked a third check, which found the ₹1,499 figure was an older price. Without the conflict check, the second write would simply have overwritten the first.
:::

:::mistake
**Common Pitfall**
An error written to shared memory spreads to every agent that reads it. Require sources for shared facts and verification for important ones.
:::

## 5.4 An Old Idea, Revisited

:::insight
**Real-World Case Study — The Blackboard Architecture**
The 'blackboard' architecture was developed in the 1970s for the Hearsay-II speech-understanding system at Carnegie Mellon University. Independent 'knowledge sources' — each expert in one level of analysis, such as sounds, syllables, words or phrases — read a shared blackboard of hypotheses and wrote their own contributions to it, while a control component decided which should act next. The pattern became a classic of AI system design for problems needing several kinds of expertise. Modern multi-agent LLM systems that share a task board are, in effect, a new implementation of the same idea.
:::

## Common Misconceptions

**✗ Misconception:** Agents should share all their memory.
**✓ Reality:** Share facts, decisions and results; keep working details private.
**✗ Misconception:** Shared memory keeps agents consistent automatically.
**✓ Reality:** Without versions, authorship and rules, agents overwrite and contradict each other.
**✗ Misconception:** Anything on the shared board is reliable.
**✓ Reality:** Require sources and verification; errors spread fast through shared memory.

## Topic Summary

- Multi-agent memory combines private working memory with shared task and long-term stores.
- A shared board holds facts, decisions and results with author, time, version and sources.
- Use conditional (versioned) writes to prevent silent overwrites.
- Define read and write scopes, confirmation rules and conflict handling.
- Verify shared facts; errors spread quickly.`,

18: `# TOPIC 6: Memory-Augmented Agents

A memory-augmented agent brings all the pieces of this course together: working memory in the context, short-term conversation memory, structured state, and long-term semantic, episodic and procedural memory — coordinated by a memory manager that retrieves, writes, updates, consolidates and forgets.
This final topic presents the complete architecture, walks through one turn end to end, covers how to evaluate memory as a whole, and closes with the course synthesis.

:::definition
**Memory-Augmented Agent**
A memory-augmented agent is an agent whose behaviour depends not only on its model and current input but on external memory systems — state, conversation history, and long-term semantic, episodic and procedural stores — that it reads from and writes to in a managed way, giving it continuity, personalisation and the ability to improve over time.
:::

:::insight
**Why This Matters**
The model is fixed and stateless; memory is what makes an agent continuous and adaptive. A coherent memory architecture — rather than separate features bolted on — is what turns an assistant that answers into one that knows and learns.
:::

![Figure 6.1 — The complete memory-augmented agent: six memory systems around the agent, coordinated by a memory manager.](/agentic_memory_context_state_images/image_18.png)

**Figure 6.1** — The complete memory-augmented agent: six memory systems around the agent, coordinated by a memory manager.

:::scenario
**Example — One Turn, End to End**
A returning customer writes: 'Same as last time, but to the new office.' The memory manager loads the core profile (semantic: company, GST invoice needed, new Chennai office address) and the conversation summary. It retrieves the most similar episode (episodic: last order — 20 units of printer paper, express delivery). It checks procedural memory (insight: for this customer, confirm quantity before ordering). The agent's task state is created. The agent replies: 'Twenty units of A4 paper, express, to the Chennai office, with GST invoice — shall I place it?' After confirmation, state tracks the order, the episode is recorded, and nothing new needs adding to semantic memory.
:::

## 6.1 The Architecture

| Component | Role | Read / write |
|---|---|---|
| Working memory | Context for this call | Assembled every call |
| State | This task's progress | Read/write every step; checkpointed |
| Conversation memory | Recent turns + summary | Updated every turn |
| Semantic memory | Facts and profile | Read at start; updated on new facts |
| Episodic memory | Past events and outcomes | Searched when relevant; written at task end |
| Procedural memory | Insights, methods | Read for planning; updated by consolidation |
| Memory manager | Retrieve, write, update, consolidate, forget | Coordinates all of the above |

## 6.2 The Turn Cycle

**💻 A Memory-Augmented Turn**

\`\`\`python
def turn(user_id, message, task_id=None):
    state = checkpoints.load(task_id) or new_state(user_id, message)
    ctx = mm.build_context(
        core=semantic.profile(user_id),
        conversation=conversation.summary_and_recent(user_id),
        episodes=episodic.search(user_id, message, k=2),
        insights=procedural.for_task(message, k=3),
        state=state, message=message)
    result = agent.step(ctx, tools=TOOLS + MEMORY_TOOLS)
    state.apply(result); checkpoints.save(state)
    conversation.append(user_id, message, result.reply)
    mm.write_candidates(user_id, message, result)      # ADD/UPDATE/DELETE/NOOP
    if state.status == "done":
        episodic.record(state)                          # outcome included
    return result.reply

# nightly: mm.consolidate(user_id); mm.apply_retention(user_id)
\`\`\`

## 6.3 Evaluating Memory End to End

- Recall: does the agent use facts from earlier sessions correctly?
- Updating: after a change, does it use the new fact and not the old?
- Time: can it answer 'when' and 'before/after' questions?
- Abstention: does it say it doesn't know rather than invent a memory?
- Isolation: does it never reveal one user's memory to another?
- Deletion: after 'forget', is the information truly gone from answers?
- Cost: tokens and latency attributable to memory per turn.

:::mistake
**Common Pitfall**
Memory failures are often silent: an outdated fact used confidently, or a memory from another user leaking in rare cases. Include adversarial and multi-session tests, not just single-session demos.
:::

:::insight
**Real-World Case Study — RETRO: Memory Instead of Size**
In 2021, DeepMind introduced RETRO (Retrieval-Enhanced Transformer), a language model that, while generating text, retrieved similar passages from a database of around 2 trillion tokens and conditioned on them. A 7.5-billion-parameter RETRO model performed comparably to much larger models such as GPT-3 (175 billion parameters) on some language-modelling benchmarks — about 25 times fewer parameters. Although RETRO built retrieval into the model itself rather than into an agent, it demonstrated a principle central to memory-augmented agents: external memory can substitute for a great deal of what would otherwise have to be stored in the model.
:::

## 6.4 Course Synthesis

This course built an agent's memory from the ground up. The Basic level defined the types of memory, short-term and conversation memory, context management, the difference between state and memory, and how to design agent state. The Intermediate level covered long-term memory and its semantic and episodic forms, how memories are stored, retrieved and updated. The Advanced level covered persistence and its obligations, consolidation, memory management across tiers, optimisation, memory shared among agents, and the complete memory-augmented architecture.
The central lesson is that memory is designed, not inherent: every fact an agent remembers was chosen, stored, retrieved and kept accurate by the system around the model — and every one of those choices can be made deliberately and well.

## Common Misconceptions

**✗ Misconception:** A memory-augmented agent is an agent with a vector database.
**✓ Reality:** It combines state, conversation, semantic, episodic and procedural memory under a memory manager.
**✗ Misconception:** Memory evaluation is testing recall.
**✓ Reality:** Also test updating, time, abstention, isolation, deletion and cost.
**✗ Misconception:** Larger models make external memory unnecessary.
**✓ Reality:** Models cannot know private, recent or user-specific information without it.

## Topic Summary

- Memory-augmented agents combine working memory, state, conversation, semantic, episodic and procedural memory.
- A memory manager retrieves, writes, updates, consolidates and forgets.
- Each turn reads the right stores, acts, updates state and conversation, and writes candidates.
- Evaluate recall, updating, time, abstention, isolation, deletion and cost.
- Memory is designed: every remembered fact is a system choice.`,
}

export default agenticMemoryContextStateContent
