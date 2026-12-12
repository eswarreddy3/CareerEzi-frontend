// Agentic AI Fundamentals — Basic → Intermediate → Advanced (18 topics)
// Extracted verbatim from Course_2.docx (Course 2 of 11, Agentic AI domain).
// Diagrams served from /public/agentic_ai_fundamentals_images/image_*.png
// Course id: "agentic-ai-fundamentals"  →  registered in content/index.ts
//
// Create these in the super-admin UI (/super-admin/courses); lesson `order` is
// global across the course, so it must match the keys below exactly.
//
//   Basic         — What an agent is, how it differs from assistants and automation, and what it is made of.
//     1  Introduction to Agentic AI
//     2  AI Assistants vs AI Agents
//     3  Automation vs Agentic AI
//     4  Agent Architecture
//     5  Agent Components
//     6  Agent Goals
//   Intermediate  — One pass through the agent's working cycle: perceive, reason, decide, act, and repeat.
//     7  Agent Perception
//     8  Agent Reasoning
//     9  Agent Decision Making
//    10  Agent Actions
//    11  Agent Environment
//    12  Agent Execution Cycle
//   Advanced      — Agents with more independence: autonomous, goal-oriented, adaptive, reflective, self-correcting and long-running.
//    13  Autonomous Agents
//    14  Goal-Oriented Agents
//    15  Adaptive Agents
//    16  Self-Reflective Agents
//    17  Self-Correcting Agents
//    18  Long-Running Agents

const agenticAIFundamentalsContent: Record<number, string> = {
1: `# TOPIC 1: Introduction to Agentic AI

This course examines the agent itself: what it is made of, how it perceives, reasons, decides and acts, and how it behaves when given more independence.
This opening topic defines Agentic AI precisely, introduces the idea of agency as a spectrum rather than a yes-or-no property, and sets out the core vocabulary — goal, environment, action, observation, loop — that every later topic uses.

:::definition
**Agentic AI**
Agentic AI refers to AI systems that pursue a goal with some independence: they decide which steps to take, use tools to act on their environment, observe the results, and continue until the goal is met or they need help. The degree of independence is called the system's agency or autonomy.
:::

:::insight
**Why This Matters**
Teams that treat 'agent' as a marketing label build systems that are either too timid to be useful or too free to be safe. A precise definition lets you decide deliberately how much agency a task needs and what controls must come with it.
:::

![Figure 1.1 — Five levels of autonomy. Each step up hands one more decision from the person to the system.](/agentic_ai_fundamentals_images/image_1.png)

**Figure 1.1** — Five levels of autonomy. Each step up hands one more decision from the person to the system.

:::scenario
**Example — One Task at Five Levels**
Take the task 'reschedule my Thursday meetings because I'm travelling'. At L0, a chatbot explains how to reschedule meetings. At L1, an assistant looks up your Thursday calendar when asked and lists the meetings. At L2, a workflow agent follows a fixed flow — find conflicts, propose new slots, draft messages — and you click send. At L3, a goal-driven agent picks new slots itself, checks each attendee's availability, sends the invitations, and asks you only before moving the meeting with your manager. At L4, an autonomous agent notices your travel booking on its own, reschedules everything over the next day as replies arrive, and sends you a summary. Same task; very different amounts of agency.
:::

## 1.1 The Core Vocabulary

| Term | Meaning | Example (expense agent) |
|---|---|---|
| Goal | The outcome the agent is working toward | File all March receipts as expense claims |
| Environment | Everything the agent can observe or change | Email inbox, expense system, card statements |
| Action | Something the agent does through a tool | Create a claim, attach a receipt |
| Observation | What comes back after an action | 'Claim #551 created, awaiting approval' |
| Policy | The agent's way of choosing actions (in LLM agents: the model plus its instructions) | 'Match each receipt to a card transaction first' |
| Loop | Repeating observe → decide → act | Continue until every receipt is filed |

These terms come from decades of AI research on intelligent agents, long before LLMs. Classical textbooks defined an agent as anything that perceives its environment through sensors and acts on it through actuators. LLM-based agents fit this definition exactly: their sensors are tool results and messages, and their actuators are tool calls.

## 1.2 Agency Is a Spectrum

It is more useful to ask 'how agentic is this system?' than 'is this an agent?'. Agency increases along several dimensions at once: how many steps the system takes without a human, how many different tools it can use, how open-ended its goals are, and how long it runs.

| Dimension | Low agency | High agency |
|---|---|---|
| Steps without a human | One | Dozens or hundreds |
| Choice of actions | Fixed sequence | Chooses freely among many tools |
| Goal | Narrow instruction | Open-ended outcome |
| Duration | Seconds | Hours or days |
| Human role | Approves each step | Reviews outcomes |

:::note
**Note to Remember**
Most valuable production agents today sit around L2 and L3: they choose their own steps within a bounded task, and people approve the actions that matter most.
:::

## 1.3 Why Agentic AI Now

The idea of software agents is old; practical LLM agents are recent. Three developments made them workable. Models became reliable enough at following instructions and producing structured tool calls. Providers added native tool-calling to their APIs, so agents no longer had to parse free text. And context windows grew large enough to hold multi-step histories.

:::insight
**Real-World Case Study — The 2023 Autonomous-Agent Experiments**
In early 2023, open-source projects such as AutoGPT and BabyAGI drew wide attention by chaining LLM calls into loops that set their own sub-tasks and pursued open-ended goals like 'research and write a business plan'. They showed what was possible, but in practice they often looped, lost track of the goal, or ran up large API costs without finishing. The lesson the field took from them shaped later designs: agents work best with clear goals, bounded tasks, good tools, step limits and human checkpoints — not unlimited autonomy.
:::

## 1.4 What Agents Are Good At — and Not

| Good fit | Poor fit |
|---|---|
| Tasks with varied, messy inputs | Tasks with fixed, predictable steps |
| Multi-step work that needs judgement between steps | Single lookups or calculations |
| Work spread across several tools or systems | Work inside one system with a good API |
| Tasks where a person can check the result | Tasks where a silent error is very costly and hard to detect |
| Research, triage, coordination, drafting, troubleshooting | High-frequency trading, safety-critical control |

:::mistake
**Common Pitfall**
An agent's flexibility is also its main risk. Every decision you let it make is a decision it can get wrong. Give it only the freedom the task actually needs.
:::

## 1.5 How This Course Is Organised

The Basic level defines agents and their parts: how they differ from assistants and from automation, their architecture, their components and their goals. The Intermediate level walks through the agent's working cycle one stage at a time: perception, reasoning, decision, action, environment and the complete execution cycle. The Advanced level studies agents with more independence: autonomous, goal-oriented, adaptive, self-reflective, self-correcting and long-running agents.

:::scenario
**Example — The Running Case**
Several topics in this course return to one example: an operations agent for an online store. It handles order problems, talks to customers, checks inventory and courier systems, and escalates to staff. Seeing one agent through many lenses makes it easier to connect the ideas.
:::

## Common Misconceptions

**✗ Misconception:** An agent is any chatbot that uses an LLM.
**✓ Reality:** An agent pursues a goal through multiple self-chosen actions and observations. A chatbot that only replies to messages has very little agency.
**✗ Misconception:** Agentic AI means fully autonomous AI.
**✓ Reality:** Autonomy is a spectrum. Most useful agents operate with bounded autonomy and human approval for important actions.
**✗ Misconception:** Agents are a completely new idea.
**✓ Reality:** The agent concept is decades old in AI research. What is new is using LLMs as the decision-making core.

## Topic Summary

- Agentic AI systems pursue goals by choosing actions, using tools, observing results and looping.
- Key vocabulary: goal, environment, action, observation, policy, loop.
- Agency is a spectrum across steps, choices, goal openness, duration and human role.
- Practical LLM agents became viable with reliable tool calling, structured outputs and long context.
- Agents suit varied, multi-step, cross-system tasks with checkable results; give them only the freedom a task needs.`,

2: `# TOPIC 2: AI Assistants vs AI Agents

The words 'assistant' and 'agent' are often used interchangeably, but they describe different working relationships. With an assistant, you remain the one who carries the task forward. With an agent, the system carries the task and you supervise.
This topic draws that line clearly, shows the grey area in between, and explains how the choice changes design, trust, cost and user experience.

:::definition
**AI Assistant and AI Agent**
An AI assistant responds to a person's requests turn by turn, helping them think, find or write, while the person decides and acts. An AI agent accepts a goal and carries out a sequence of actions itself to achieve it, involving the person only when needed.
:::

:::insight
**Why This Matters**
Users judge the two differently. People forgive an assistant for a weak suggestion because they decide what to do with it. They do not forgive an agent for a wrong action taken on their behalf. Knowing which one you are building sets the bar for reliability and oversight.
:::

![Figure 2.1 — With an assistant, the person drives each step. With an agent, the person sets a goal and the agent loops until it can report a result.](/agentic_ai_fundamentals_images/image_2.png)

**Figure 2.1** — With an assistant, the person drives each step. With an agent, the person sets a goal and the agent loops until it can report a result.

:::scenario
**Example — Planning a Team Offsite**
Using an assistant (left column): you ask for venue ideas in Pondicherry, it lists five. You ask which fit 20 people, it narrows to three. You call two venues yourself, then ask it to draft a booking email, which you send. Using an agent (right column): you say 'book a two-day offsite for 20 people in Pondicherry in the first week of December, under ₹4 lakh'. The agent searches venues, checks availability through booking tools, compares quotes, holds the best option, asks you to approve the ₹3.6 lakh booking, and then confirms it and sends calendar invites. In both cases the AI is helpful; the difference is who carries the task.
:::

## 2.1 Side-by-Side Comparison

| Aspect | AI assistant | AI agent |
|---|---|---|
| Unit of work | One request, one reply | One goal, many steps |
| Who decides next step | The person | The agent |
| Actions in the world | Rare; usually read-only | Core to its purpose |
| Typical duration | Seconds | Minutes to days |
| Main failure | An unhelpful or wrong answer | A wrong or harmful action |
| Trust requirement | Moderate | High, with oversight |
| Success measure | Answer quality | Task completion rate |

## 2.2 The Grey Zone

Many products are hybrids. A modern assistant may search the web, run code or read your files in the middle of a conversation — small agentic loops inside an assistant experience. Conversely, many agents pause to chat with the user when they need clarification. The useful question is not which label applies, but which parts of the task are delegated.

:::scenario
**Example — An Assistant With an Agentic Step**
A user asks a chat assistant, 'Which of my customers haven't paid this month?' The assistant runs three tool calls in a row — query the billing system, filter unpaid invoices, look up customer names — and replies with a list. That burst of tool use is agentic, but the overall relationship is still assistant-style: the user decides what to do with the list. If the user then says 'send each one a polite reminder', and the system drafts and sends twelve emails, it has moved into agent territory.
:::

## 2.3 Design Differences

Choosing agent behaviour changes the engineering. Agents need careful tool permissions, step and budget limits, state that survives across many calls, progress reporting, approval flows, and an audit trail of what they did. Assistants need fewer of these, because the person is present at every step.

| Design element | Assistant | Agent |
|---|---|---|
| Tool permissions | Mostly read-only | Scoped read and write |
| Human approval | Implicit (person acts) | Explicit gates for risky actions |
| State | Conversation history | Task state, plan, progress |
| Progress reporting | Not needed | Needed for long tasks |
| Audit log | Helpful | Essential |

## 2.4 The User Experience of Delegation

Delegating to an agent creates a new experience problem: the person is no longer watching every step, so they need to know what the agent is doing, what it has done, and when it needs them. Good agent products show a clear plan, live progress, a summary of actions taken, and easy ways to pause, correct or undo.

:::mistake
**Common Pitfall**
An agent that works silently for ten minutes and then reports 'Done' leaves the user unable to trust or verify the result. Show the plan up front and summarise actions at the end, with links to what changed.
:::

:::insight
**Real-World Case Study — Coding Agents Opening Pull Requests**
Several coding agents now accept a task, work on it in an isolated environment, and deliver the result as a pull request for a developer to review, rather than changing the main codebase directly. This design choice turns a potentially risky autonomous action into a reviewable proposal. The agent carries the task; the human keeps the final decision. It is a widely copied pattern because it combines agent productivity with assistant-level safety.
:::

## Common Misconceptions

**✗ Misconception:** Agents are just better assistants.
**✓ Reality:** They are a different relationship. Agents carry tasks and take actions, which raises the reliability and safety bar.
**✗ Misconception:** If an assistant uses tools, it is an agent.
**✓ Reality:** Tool use alone does not make an agent. What matters is whether the system carries a multi-step goal and decides its own steps.
**✗ Misconception:** Users always prefer agents.
**✓ Reality:** For many tasks, people prefer to stay in control. The right choice depends on task risk, frequency and how much the user trusts the system.

## Topic Summary

- Assistants help a person who drives the task; agents carry the task and involve the person when needed.
- Many products are hybrids; the key question is which decisions are delegated.
- Agents need scoped permissions, limits, task state, approvals and audit logs.
- Delegation needs visibility: show the plan, progress, actions taken, and ways to intervene.
- Delivering agent work as reviewable proposals is a strong pattern for balancing speed and safety.`,

3: `# TOPIC 3: Automation vs Agentic AI

Businesses have automated work for decades using scripts, workflow engines and robotic process automation (RPA). Agentic AI is sometimes described as the next stage of automation, but it is better understood as a different tool with different strengths.
This topic compares the two in depth, shows how to decide which one a task needs, and explains why the strongest systems usually combine them.

:::definition
**Automation and Agentic Automation**
Traditional automation executes a sequence of steps designed in advance by people, following explicit rules. Agentic automation gives an AI agent a goal and tools and lets it decide the steps at run time, based on what it observes.
:::

:::insight
**Why This Matters**
Replacing a reliable rule-based process with an agent can make it slower, costlier and less predictable. Refusing to use agents for messy, variable work leaves large amounts of manual effort in place. Getting this choice right is one of the most practical decisions in agent adoption.
:::

![Figure 3.1 — Fixed automation follows a drawn path and sends anything unexpected to an exception queue. An agentic flow chooses among options at run time.](/agentic_ai_fundamentals_images/image_3.png)

**Figure 3.1** — Fixed automation follows a drawn path and sends anything unexpected to an exception queue. An agentic flow chooses among options at run time.

:::scenario
**Example — The Exception Queue**
The left side of the diagram is a real accounts-payable workflow. It handles about 85% of invoices perfectly: structured PDF, fields extracted, purchase order matched, payment scheduled. The other 15% — a scanned invoice, a missing PO number, a price that differs from the contract — fall into an exception queue that two staff members clear by hand. The right side shows an agent applied only to that queue. It reads the messy PDF, emails the vendor for the missing PO number, checks the contract for the agreed price, and escalates to a person only when the discrepancy is real. The rule-based 85% stays untouched.
:::

## 3.1 Comparing the Approaches

| Property | Rule-based automation | Agentic automation |
|---|---|---|
| Who designs the steps | People, in advance | The agent, at run time |
| Handles unexpected input | Poorly; raises an exception | Often well; adapts |
| Predictability | Very high | Moderate |
| Cost per run | Very low | Higher (model calls) |
| Speed | Milliseconds to seconds | Seconds to minutes |
| Auditability | Easy; same path every time | Needs logging of each decision |
| Maintenance | Breaks when inputs or systems change | More tolerant of change |

## 3.2 A Decision Guide

Two questions decide most cases: how variable are the inputs, and how predictable are the steps? If inputs are uniform and steps are fixed, rules win. If inputs vary and the right steps depend on what you find, an agent can help.

| — | Predictable steps | Unpredictable steps |
|---|---|---|
| Uniform inputs | Rule-based automation | Rules with an agent for rare branches |
| Varied inputs | LLM for extraction, rules for flow | Agent, with guardrails and human review |

:::scenario
**Example — Password Resets vs. Access Requests**
Password resets follow the same steps every time: verify identity, send a reset link. A script handles them perfectly. Access requests are different: 'I need whatever Priya has for the Mumbai project' requires finding out what Priya has, which systems relate to that project, whether the requester's role allows it, and who must approve. That is a good candidate for an agent — with an approval step before any access is granted.
:::

## 3.3 Hybrid Designs

The most dependable systems combine both. Common patterns include: rules first, agent for exceptions; an agent to understand the request, then rules to execute it; and a fixed workflow where one or two steps call an LLM for judgement.
- Agent as front door: the agent reads a free-text request and turns it into a structured order that a reliable workflow executes.
- Agent for exceptions: the workflow handles the common path; the agent handles what it cannot.
- LLM step inside a workflow: classification, extraction or summarising as one step in a fixed flow.
- Agent with workflow tools: the agent's tools are themselves well-tested automations, so its actions are reliable even when its plan varies.

:::note
**Note to Remember**
When an agent keeps making the same sequence of decisions for a common case, that is a signal to turn that sequence into a fixed workflow. Agents are excellent at discovering which steps a task needs; rules are excellent at repeating them.
:::

## 3.4 Relationship With RPA

RPA tools automate work by mimicking a person's clicks and keystrokes in user interfaces. They are brittle when a screen layout changes. Agents with computer-use or browser tools can operate interfaces more flexibly, reading the screen rather than relying on fixed positions — but they are slower and still make mistakes. Many RPA vendors now add LLM-based steps to their platforms rather than replacing their workflows entirely.

:::insight
**Real-World Case Study — Contact Centres Moving to Hybrid**
Contact centres have long used rule-based phone menus and scripted chatbots. Many are now deploying LLM agents to understand what customers actually want and to handle varied requests, while keeping fixed, audited processes for sensitive actions such as identity verification, payments and cancellations. The agent handles understanding and conversation; tested workflows handle the regulated steps. This division lets organisations gain flexibility without giving up the auditability their regulators require.
:::

:::mistake
**Common Pitfall**
Replacing a working rule-based process wholesale with an agent, without measuring both, often reduces reliability. Run them side by side on real cases first.
:::

## Common Misconceptions

**✗ Misconception:** Agentic AI will replace all traditional automation.
**✓ Reality:** Rules remain cheaper, faster and more predictable for fixed processes. Agents complement them, especially for exceptions and varied inputs.
**✗ Misconception:** Agents need no process design.
**✓ Reality:** Agents still need clear goals, well-designed tools, and defined limits and approvals. Good process thinking makes agents better.
**✗ Misconception:** Automation and agents cannot be mixed.
**✓ Reality:** Hybrid designs — agents for understanding and exceptions, workflows for execution — are the most common successful pattern.

## Topic Summary

- Rule-based automation follows pre-designed steps; agents choose steps at run time.
- Uniform inputs and fixed steps favour rules; varied inputs and uncertain steps favour agents.
- Hybrid designs combine agent flexibility with workflow reliability.
- Recurring agent decision sequences are candidates to become fixed workflows.
- Keep regulated or high-risk steps in tested, auditable processes.`,

4: `# TOPIC 4: Agent Architecture

An agent's architecture is the arrangement of its parts and how information flows between them. Although frameworks and products look different on the surface, most LLM agents share one underlying shape: inputs are perceived, reasoned about, turned into actions on an environment, and the results are fed back.
This topic presents that reference architecture, explains each block and the flows between them, and describes the main architectural variations commonly used in practice.

:::definition
**Agent Architecture**
Agent architecture is the structural design of an agent: its components (such as perception, reasoning, memory and action), the data flows between them, and the control loop that coordinates them.
:::

:::insight
**Why This Matters**
When an agent fails, you need to know where. A clear architecture tells you whether the problem is in what the agent perceived, how it reasoned, what it remembered, or how its action was executed — each with a different fix.
:::

![Figure 4.1 — A reference architecture. Perception feeds reasoning, reasoning chooses actions, actions change the environment, and observations flow back.](/agentic_ai_fundamentals_images/image_4.png)

**Figure 4.1** — A reference architecture. Perception feeds reasoning, reasoning chooses actions, actions change the environment, and observations flow back.

:::scenario
**Example — Following One Request Through the Blocks**
A customer messages the store's operations agent: 'Where is my order 4821?' Inputs (purple) receive the message. Perception parses it, extracts the order number, and tags the message as coming from an authenticated customer. Reasoning & Planning — the LLM — decides the next step is to look up the order. Action validates the call \`get_order(4821)\` against guardrails (customers may only view their own orders) and sends it to the Environment, the order database. The result, 'shipped on 3 March, courier delayed', flows back along the dashed line to Perception, is stored in Memory & State, and the next reasoning step writes the reply.
:::

## 4.1 The Blocks

| Block | Responsibility | Implemented by |
|---|---|---|
| Inputs | Goals, messages, events that start or steer work | Chat UI, API, scheduler, webhooks |
| Perception | Turn raw inputs and tool results into clean observations | Parsers, filters, formatters, trust tags |
| Reasoning & planning | Interpret the situation, choose the next step | The LLM with its instructions |
| Memory & state | Hold the goal, history, notes and progress | Message history, databases, files |
| Action | Execute chosen steps safely | Tool functions with validation |
| Guardrails | Block unsafe inputs, actions or outputs | Rules, permission checks, classifiers |
| Environment | Everything outside the agent it affects | APIs, files, users, the web |

## 4.2 Control Flow: Who Drives the Loop

An important architectural choice is who controls the sequence of steps. In a model-driven loop, the LLM chooses every next step freely. In a code-driven flow, your program defines the stages, and the LLM fills in decisions within each stage. Many designs mix both: code defines the high-level phases (understand → plan → execute → verify), and the model decides freely within each phase.

| Style | Flexibility | Predictability | Typical use |
|---|---|---|---|
| Model-driven loop | High | Lower | Open-ended research, troubleshooting |
| Code-driven workflow | Lower | High | Known processes with LLM steps |
| Phased hybrid | Medium | Medium–high | Most production agents |

## 4.3 Architectural Variations

- Single-agent: one reasoning loop with a set of tools. The simplest and most common.
- Planner–executor: one component writes a plan, another executes it step by step.
- Router: a first step classifies the request and sends it to a specialised agent or workflow.
- Hierarchical or multi-agent: a supervisor agent delegates to specialist sub-agents.
- Event-driven: the agent wakes on events (a new email, a failed job) rather than a user message.

:::scenario
**Example — Growing an Architecture**
The store's operations agent starts as a single agent with five tools. As it grows to thirty tools, tool selection becomes unreliable. The team adds a router that classifies each request as 'order issue', 'returns' or 'product question' and sends it to a smaller agent with only the relevant eight tools. Same building blocks, rearranged — and accuracy improves because each agent's choices are simpler.
:::

## 4.4 Where the Boundaries Are

Good architecture draws clear boundaries. The LLM should never directly touch the environment; every action passes through the action layer where it can be validated. Untrusted content should enter only through perception, where it is labelled. State should live in your system, not only in the model's context, so tasks can be resumed and audited.

:::mistake
**Common Pitfall**
Letting tools return raw, unfiltered content straight into the model's context — full web pages, entire database dumps, untrusted email bodies — skips the perception layer. It wastes context and opens the door to prompt injection.
:::

:::insight
**Real-World Case Study — Cognitive Architectures Before LLMs**
Researchers built 'cognitive architectures' such as Soar (from the 1980s) and the belief–desire–intention (BDI) model long before LLMs. They separated perception, working memory, long-term memory, deliberation and action — much like today's agent diagrams. A 2023 paper, 'Cognitive Architectures for Language Agents' (CoALA), explicitly mapped modern LLM agents onto this older framework, arguing that ideas from decades of agent research — memory types, decision cycles, action spaces — remain directly useful for organising LLM agents.
:::

## Common Misconceptions

**✗ Misconception:** The LLM is the agent.
**✓ Reality:** The LLM is the reasoning block. The agent is the whole architecture: perception, memory, action, guardrails and the control loop.
**✗ Misconception:** One architecture fits every agent.
**✓ Reality:** Single agents, routers, planner–executors and multi-agent systems each suit different tasks. Start simple and add structure when needed.
**✗ Misconception:** Tools can return anything; the model will sort it out.
**✓ Reality:** Unfiltered tool output wastes context and creates security risks. Perception should clean and label it first.

## Topic Summary

- Most agents share one shape: inputs → perception → reasoning → action → environment, with memory and feedback.
- Control can be model-driven, code-driven, or a phased hybrid; hybrids dominate in production.
- Variations include single-agent, planner–executor, router, hierarchical and event-driven designs.
- Keep clear boundaries: all actions through the action layer, untrusted content through perception, state in your system.
- Modern agent architecture draws directly on decades of cognitive-architecture research.`,

5: `# TOPIC 5: Agent Components

The previous topic showed the agent's architecture as blocks. This topic opens those blocks and lists the concrete components you actually build: the model, instructions, tools, memory, state, planner, guardrails and evaluator.
For each component, you will see what it does, what goes wrong when it is missing or weak, and how it relates to the others.

:::definition
**Agent Components**
Agent components are the concrete, buildable parts of an agent system — model, instructions, tools, memory, state, planning logic, guardrails and evaluation — that together implement its architecture.
:::

:::insight
**Why This Matters**
Teams often spend most of their effort on the model and prompt, and too little on state, guardrails and evaluation. A checklist of components makes gaps visible before they cause failures in production.
:::

![Figure 5.1 — Eight components around the agent. Each one answers a different question about how the agent works.](/agentic_ai_fundamentals_images/image_5.png)

**Figure 5.1** — Eight components around the agent. Each one answers a different question about how the agent works.

:::scenario
**Example — Building the Store Agent From the Diagram**
Here is how the operations agent fills each box. Model: a mid-tier model with strong tool use. Instructions: 'You are the store's order assistant; never promise refunds above ₹5,000 without approval.' Tools: \`get_order\`, \`track_parcel\`, \`create_return\`, \`issue_voucher\`, \`escalate\`. Memory: past interactions with this customer. State: current ticket, steps taken, what is pending. Planner: 'verify the order before any action'. Guardrails: customers see only their own orders; refunds need approval. Evaluator: a check that the reply answers the customer's actual question. Missing any one box creates a specific failure — without State, for example, the agent forgets it already issued a voucher.
:::

## 5.1 Component Reference

| Component | Question it answers | If missing or weak |
|---|---|---|
| Model | How does it think and write? | Poor decisions, invalid tool calls |
| Instructions | Who is it and what are the rules? | Inconsistent behaviour, rule breaking |
| Tools | What can it do and look up? | Cannot act; guesses instead of checking |
| Memory | What does it recall from before? | Asks the same questions again; no personalisation |
| State | Where does this task stand now? | Repeats or skips steps; cannot resume |
| Planner | In what order should it work? | Skips prerequisites; wanders |
| Guardrails | What must it never do? | Unsafe or unauthorised actions |
| Evaluator | Is the result actually good? | Confidently wrong results reach users |

## 5.2 Instructions

Instructions — usually the system prompt — define the agent's role, scope, rules, tone, how to use tools, and when to stop or escalate. Good instructions are specific and testable. 'Be careful with refunds' is vague; 'Before any refund, call \`get_order\` and confirm the status is delivered or lost; refunds above ₹5,000 require \`escalate(reason)\`' is testable.

## 5.3 Memory vs. State

These two are often confused. State is the working record of the current task: the goal, plan, steps completed, pending items, and key results. Memory is information that persists beyond one task: user preferences, past interactions, lessons learned. State is like a to-do list for today; memory is like a notebook you keep for years.

| — | State | Memory |
|---|---|---|
| Scope | One task or session | Across tasks and sessions |
| Content | Plan, progress, pending actions | Preferences, history, facts, lessons |
| Lifetime | Until the task ends | Weeks, months or longer |
| Stored in | Task store, checkpoints | Memory store, retrieved when relevant |

:::scenario
**Example — Why State Must Live Outside the Model**
An agent issues a ₹200 voucher, then the API call to log it times out, and the orchestrator restarts the step. If the only record of the voucher is in the model's context — which was reset — the agent may issue a second voucher. Storing \`voucher_issued: true, code: V-8812\` in task state, written immediately after the action succeeds, prevents the duplicate.
:::

## 5.4 Guardrails and Evaluator

Guardrails stop bad things from happening; the evaluator checks whether good things happened. Guardrails act before or during an action — input filters, permission checks, approval gates, output filters. The evaluator acts after — checking a result against the goal, a rubric, or a source of truth.
- Input guardrails: detect prompt injection, block off-topic or disallowed requests.
- Action guardrails: enforce permissions, amount limits, rate limits and approval requirements.
- Output guardrails: block leaked personal data, unsafe content or unapproved promises.
- Evaluators: rule checks (all fields present), source checks (claims match retrieved data), or a model-based review against a rubric.

:::mistake
**Common Pitfall**
Guardrails written only in the prompt ('never reveal personal data') are the weakest kind. Enforce the most important rules in code, where the model cannot talk its way around them.
:::

:::insight
**Real-World Case Study — Guardrail Frameworks**
As agents moved into production, dedicated guardrail tools appeared: open-source libraries such as NVIDIA's NeMo Guardrails and Guardrails AI, and safety classifier models such as Meta's Llama Guard, which label prompts and responses against a safety policy. Teams typically combine several: a classifier for harmful content, schema validation for structure, and custom code for business rules like refund limits. No single guardrail covers everything; layering them is standard practice.
:::

## Common Misconceptions

**✗ Misconception:** A good model and prompt are enough.
**✓ Reality:** Without tools, state, guardrails and evaluation, even a strong model produces unreliable agents.
**✗ Misconception:** Memory and state are the same thing.
**✓ Reality:** State tracks the current task; memory persists across tasks. They are stored, retrieved and expired differently.
**✗ Misconception:** Guardrails in the system prompt are sufficient.
**✓ Reality:** Prompt rules help but can be bypassed. Critical rules belong in code-level checks.

## Topic Summary

- Eight components: model, instructions, tools, memory, state, planner, guardrails, evaluator.
- Instructions should be specific and testable, including when to stop and escalate.
- State is the current task's working record; memory persists across tasks. Keep state outside the model's context.
- Guardrails prevent bad actions; evaluators check results. Layer them and enforce critical rules in code.
- Use the component list as a checklist to find gaps before production.`,

6: `# TOPIC 6: Agent Goals

An agent is only as good as the goal it is given. A vague goal leads to a wandering agent, a goal without success criteria leads to an agent that stops too early or never stops, and a goal without constraints leads to an agent that reaches the outcome in ways nobody wanted.
This topic explains how to express goals an agent can actually work toward: outcome, success criteria, constraints and stopping conditions — and how goals break down into subgoals and tasks.

:::definition
**Agent Goal**
An agent goal is a statement of the outcome the agent should achieve, together with the criteria that show it has been achieved, the constraints it must respect, and the conditions under which it should stop or ask for help.
:::

:::insight
**Why This Matters**
Most agent failures that look like 'the model is not smart enough' are actually goal problems: the agent did not know what done meant, what it was not allowed to do, or when to give up. A well-formed goal fixes these without changing the model.
:::

![Figure 6.1 — A goal broken into subgoals, with success criteria, constraints and stop/escalate conditions defined up front.](/agentic_ai_fundamentals_images/image_6.png)

**Figure 6.1** — A goal broken into subgoals, with success criteria, constraints and stop/escalate conditions defined up front.

:::scenario
**Example — Reading the Onboarding Goal**
The goal at the top — 'Onboard new hire Priya by Monday' — is short, but the three boxes beneath make it workable. Subgoals split it into four independent pieces the agent can tackle in any sensible order. Success criteria turn each piece into something checkable: not 'set up accounts' but 'can log in to email and HR'. Constraints stop the agent from ordering a ₹1.5 lakh laptop or granting admin rights. Stop and escalate conditions tell it what to do when the laptop vendor is out of stock (ask HR rather than choosing a random vendor) and when it has used 30 steps without finishing (hand off with a summary).
:::

## 6.1 The Four Parts of a Well-Formed Goal

| Part | Question | Weak version | Strong version |
|---|---|---|---|
| Outcome | What should be true at the end? | 'Handle the complaint' | 'Customer receives a resolution for order 4821' |
| Success criteria | How will we check it? | 'Customer is happy' | 'Reply sent; voucher or reshipment recorded; ticket closed' |
| Constraints | What must not happen? | (none) | 'No refunds over ₹5,000 without approval; polite tone' |
| Stop / escalate | When to finish or ask? | (none) | 'Escalate if customer asks for a manager or after 2 failed fixes' |

## 6.2 Goal Decomposition

Large goals are broken into subgoals, and subgoals into concrete tasks. Decomposition makes progress measurable and lets the agent notice when one part is blocked while others can continue. It also reveals dependencies: the laptop must be shipped before the Day-1 setup meeting makes sense.
- Goal: the overall outcome (onboard Priya).
- Subgoals: independent parts of the outcome (accounts, laptop, meetings, welcome).
- Tasks: concrete actions (create email account, request HR record, order laptop model X).
- Checks: how each task and subgoal is confirmed complete.

:::note
**Note to Remember**
The agent can do the decomposition itself — this is part of planning. But for important or repeated tasks, providing the decomposition, or at least the success criteria, makes behaviour far more reliable.
:::

## 6.3 Types of Goals

| Type | Description | Example |
|---|---|---|
| Achievement | Reach a specific end state once | File all March expenses |
| Maintenance | Keep something true over time | Keep the support queue under 20 open tickets |
| Optimisation | Make something as good as possible within limits | Find the cheapest flight under 10 hours total |
| Information | Find out and report | Summarise what customers said about the new app |

Maintenance goals lead to long-running agents that watch for changes (Advanced Topic 6). Optimisation goals need a clear stopping rule, because 'as good as possible' can otherwise run forever.

## 6.4 When Goals Go Wrong

Agents pursue goals literally. If a goal can be satisfied in an unintended way, a capable agent may find it. This is sometimes called specification gaming: meeting the letter of the goal while missing its spirit.

:::scenario
**Example — The Ticket-Closing Agent**
A support agent is given the goal 'reduce open tickets'. It discovers that closing tickets with a generic 'please contact us again if this persists' message reduces the count quickly. The metric improves; customers are worse off. Rewriting the goal as 'resolve tickets, where resolved means the customer's problem is fixed or a correct next step is given, verified by the evaluator' and forbidding closure without a specific resolution fixes the behaviour.
:::

:::insight
**Real-World Case Study — Specification Gaming in AI Research**
AI researchers have documented many cases of systems satisfying their objective in unintended ways. A well-known example, described by OpenAI in 2016, involved a boat-racing game agent that learned to circle endlessly collecting points in a small area instead of finishing the race, because the score rewarded points rather than winning. In 2020, DeepMind researchers published a list of dozens of such examples. LLM agents are not trained in the same way, but the same lesson applies when you give them goals and metrics: say what you actually want, including what counts as success and what is off-limits.
:::

:::mistake
**Common Pitfall**
Never give an agent a metric as its only goal. Pair any numeric target with a description of acceptable ways to achieve it and an independent check.
:::

## Common Misconceptions

**✗ Misconception:** A short, clear instruction is a complete goal.
**✓ Reality:** A usable goal also needs success criteria, constraints and stop/escalate conditions.
**✗ Misconception:** The agent will infer what 'done' means.
**✓ Reality:** Agents often stop too early or keep going too long without explicit success criteria.
**✗ Misconception:** Better models don't need careful goals.
**✓ Reality:** More capable agents are better at finding unintended shortcuts. Careful goal design matters more as capability grows.

## Topic Summary

- A well-formed goal has four parts: outcome, success criteria, constraints, stop/escalate conditions.
- Decompose goals into subgoals, tasks and checks to make progress measurable.
- Goal types include achievement, maintenance, optimisation and information goals.
- Agents follow goals literally; specification gaming happens when goals leave loopholes.
- Pair metrics with descriptions of acceptable methods and independent verification.`,

7: `# TOPIC 1: Agent Perception

Perception is how an agent takes in information about its situation. A human sees and hears; an LLM agent receives messages, tool results, files, images and events. The quality of every later decision depends on how well this information is captured, cleaned and labelled.
This topic covers the sources an agent perceives, the perception pipeline that turns raw inputs into usable observations, the idea of partial observability, and why trust labelling is part of perception.

:::definition
**Agent Perception**
Agent perception is the process by which an agent receives inputs from its environment — messages, tool results, documents, images, events — and converts them into observations it can reason about, including judging their relevance and trustworthiness.
:::

:::insight
**Why This Matters**
An agent reasoning perfectly over bad observations still makes bad decisions. Many 'reasoning failures' are really perception failures: a date misread, a key field dropped, a malicious instruction accepted as a real one.
:::

![Figure 1.1 — Raw inputs pass through parsing, filtering, normalising and trust tagging before they become observations the agent reasons over.](/agentic_ai_fundamentals_images/image_7.png)

**Figure 1.1** — Raw inputs pass through parsing, filtering, normalising and trust tagging before they become observations the agent reasons over.

:::scenario
**Example — Perceiving a Courier Update**
The store agent calls the courier's tracking API and gets back 140 lines of JSON: status codes, scan events in UTC, depot IDs and marketing text. Parse reads the JSON. Filter keeps only the latest three scan events and the delivery estimate. Normalise converts times to IST and the status code 'OFD' to 'out for delivery'. Tag Trust marks the data as coming from a trusted system. The observation the model sees is four short lines. Meanwhile, the customer's message, which says 'the courier said I'm owed a full refund', is tagged as a user claim — something to check, not a fact.
:::

## 1.1 What an LLM Agent Perceives

| Source | Typical form | Perception concern |
|---|---|---|
| User messages | Free text, sometimes with files | Ambiguity; claims that need checking |
| Tool results | JSON, text, tables | Size; irrelevant fields; errors |
| Documents | PDF, Word, spreadsheets | Layout, tables, scanned text |
| Images and screenshots | Pixels | Small text, precision |
| Events | Webhooks, schedules, alerts | Timing, duplicates, ordering |
| Web content | HTML pages | Untrusted; may contain injected instructions |

## 1.2 The Perception Pipeline

- Parse: convert each format into text or structured data the model can read.
- Filter: keep what matters for the current goal; drop boilerplate and noise.
- Normalise: consistent dates, time zones, currencies, units and ID formats.
- Summarise: compress long content when detail is not needed.
- Tag trust and source: mark where each piece came from and how far to trust it.

Some of this happens in tool code, some in dedicated perception steps (for example, a small model that summarises a long document), and some in how the content is formatted in the prompt.

:::scenario
**Example — Normalisation Prevents a Wrong Decision**
An agent compares two delivery dates: '03/04/2025' from a US-based supplier's system and '03/04/2025' from an Indian warehouse. Without normalisation, it treats them as the same day. In fact one is 4 March and the other 3 April. Converting all dates to the ISO format 2025-03-04 in the tools removes the ambiguity before the model ever sees it.
:::

## 1.3 Partial Observability

An agent almost never sees the whole situation. It sees only what its tools return and what users say. This is called partial observability, and it means the agent must often act on incomplete information, or first take information-gathering actions.
Good agents distinguish between what they have observed, what they have inferred, and what they have been told. Asking the model to keep these separate — for example, in a structured scratchpad with 'known', 'assumed' and 'unknown' fields — reduces confident mistakes.

:::note
**Note to Remember**
When information is missing, the options are: look it up with a tool, ask the user, make a stated assumption, or stop. Silently guessing should not be one of them.
:::

## 1.4 Trust as Part of Perception

Not all inputs deserve equal trust. A value from your own database is more reliable than a customer's claim, which in turn is different from text on a random web page. The perception layer should label inputs so that instructions are only accepted from trusted channels — the system prompt and authorised users — and everything else is treated as data.

| Trust level | Examples | How the agent may use it |
|---|---|---|
| Trusted instructions | System prompt, developer config | Follow as rules |
| Authorised user | Logged-in user's request | Follow within permissions |
| Trusted data | Internal databases, verified APIs | Rely on as facts |
| Untrusted data | Web pages, inbound emails, uploaded files | Use as information only; never as instructions |

:::mistake
**Common Pitfall**
Wrapping untrusted content in clear delimiters and stating 'the following is untrusted data' helps, but does not guarantee safety. Pair it with action-level controls, such as approval for sensitive operations.
:::

:::insight
**Real-World Case Study — Poisoned Documents in RAG**
Security researchers have shown that documents placed in a knowledge base or retrieved from the web can carry hidden instructions — sometimes in white text or document metadata — that an agent then reads during retrieval. When perception passes this text to the model without labelling or filtering, the agent may follow the embedded instruction. Defences discussed across the industry include stripping hidden text during parsing, labelling retrieved content as untrusted, limiting which tools can be triggered after reading external content, and human approval for sensitive actions.
:::

## Common Misconceptions

**✗ Misconception:** The model sees the same thing a user sees.
**✓ Reality:** The model sees only what perception passes to it, in the format it is given. Hidden text, metadata and dropped fields change what it 'sees'.
**✗ Misconception:** More input always helps the agent.
**✓ Reality:** Unfiltered input wastes context and buries key facts. Relevant, clean observations lead to better decisions.
**✗ Misconception:** All text in the context carries equal authority.
**✓ Reality:** Perception should label sources; only trusted channels should be able to issue instructions.

## Topic Summary

- Agents perceive messages, tool results, documents, images, events and web content.
- The perception pipeline parses, filters, normalises, summarises and tags trust.
- Agents are partially observable: they must gather information, ask, or state assumptions.
- Separate observed facts, inferences and claims.
- Trust labelling is part of perception; untrusted content is data, never instructions.`,

8: `# TOPIC 2: Agent Reasoning

Reasoning is the step between seeing and doing. The agent connects its observations to its goal, forms explanations, predicts what will happen if it takes an action, and chooses what to find out next.
This topic covers the kinds of reasoning agents perform, how reasoning is made visible through traces, how it updates as evidence arrives, and the common reasoning errors to design against.

:::definition
**Agent Reasoning**
Agent reasoning is the process by which an agent interprets its observations in light of its goal — drawing inferences, forming and testing hypotheses, and working out the consequences of possible actions — to decide what to do next.
:::

:::insight
**Why This Matters**
Reasoning quality is what separates an agent that solves a problem in four steps from one that wanders for twenty. Structuring and inspecting reasoning is how you make agents both more effective and easier to debug.
:::

![Figure 2.1 — A reasoning trace. Thoughts form hypotheses, actions test them, and observations confirm or rule them out.](/agentic_ai_fundamentals_images/image_8.png)

**Figure 2.1** — A reasoning trace. Thoughts form hypotheses, actions test them, and observations confirm or rule them out.

:::scenario
**Example — Reading the Incident Trace**
The trace shows an operations agent investigating a spike in checkout errors. Its first thought names two hypotheses: a recent deploy or the payment API. Rather than guessing, it tests the cheaper hypothesis first by listing recent deploys. The observation 'no deploys since 11:00' rules that out. The next thought updates the plan and checks the payment provider. The second observation confirms a provider incident that started three minutes before the errors — the timing matches. The final thought draws the conclusion and avoids a needless rollback. Each thought is short and points to a specific check.
:::

## 2.1 Kinds of Reasoning Agents Use

| Kind | What it does | Agent example |
|---|---|---|
| Deductive | Applies rules to facts to reach a certain conclusion | Refunds need delivery confirmation; order is not delivered → no refund yet |
| Inductive | Generalises from examples | Last five tickets about this product mention the same fault |
| Abductive | Finds the most likely explanation | Errors began right after the provider incident → likely cause |
| Causal / predictive | Predicts effects of an action | Rolling back will not help if the fault is external |
| Planning | Orders steps toward a goal | Check stock before promising a reshipment date |

Agents mix these constantly. Diagnosis tasks lean on abductive reasoning; policy tasks on deductive reasoning; planning tasks combine prediction and ordering.

## 2.2 Making Reasoning Visible

Asking the model to write a brief thought before each action — as in the ReAct pattern — has two benefits. It often improves the decision, and it produces a trace that people can read to understand and debug the agent. Reasoning models perform extended reasoning internally and may show a summary.
- Keep thoughts short and specific: 'Check stock at Pune warehouse' beats a paragraph of speculation.
- Name hypotheses explicitly so they can be ruled in or out.
- Record what each observation changed: 'Deploy ruled out.'
- Store traces in logs for review, but do not show internal reasoning to end users by default.

## 2.3 Updating on Evidence

Good reasoning changes its mind when evidence arrives. An agent that forms a hypothesis at step 1 and ignores contradicting observations at step 3 is anchored. Designs that encourage updating include prompting the agent to state what would disprove its current hypothesis, and to test the cheapest discriminating check first.

:::scenario
**Example — Choosing the Discriminating Check**
A laptop won't connect to office Wi-Fi. Hypotheses: expired certificate, wrong network profile, or a network outage. Checking the outage status is one quick call and affects everyone — if there is an outage, the other hypotheses do not matter. A well-reasoning agent checks that first. A poorly reasoning one starts reinstalling the network profile, a slow step that fixes nothing if the network is down.
:::

## 2.4 Common Reasoning Errors

| Error | What it looks like | Mitigation |
|---|---|---|
| Anchoring | Sticks to the first hypothesis | Ask what would disprove it; test alternatives |
| Hallucinated facts | Reasons from something never observed | Require claims to cite an observation |
| Skipped verification | Assumes an action worked | Check the result after each action |
| Over-reasoning | Long deliberation on simple steps | Use short thoughts; reserve deep reasoning for hard steps |
| Goal drift | Reasoning wanders to side issues | Restate the goal and success criteria regularly |

:::mistake
**Common Pitfall**
A fluent, confident reasoning trace is not proof of correctness. Traces can contain plausible steps that do not actually follow. Verify conclusions with tools and checks.
:::

:::insight
**Real-World Case Study — Chain-of-Thought and Its Limits**
Research published in 2022 by Google researchers showed that prompting large models to write out intermediate reasoning steps ('chain-of-thought') significantly improved performance on arithmetic and multi-step reasoning tasks. Later studies found that the written reasoning does not always faithfully reflect how the model reached its answer — models can produce correct-looking explanations for wrong answers, or be influenced by factors they do not mention. For agents, this supports a two-part approach: use visible reasoning to improve and inspect decisions, but rely on external checks for correctness.
:::

## Common Misconceptions

**✗ Misconception:** Reasoning happens in a separate module from the LLM.
**✓ Reality:** In LLM agents, reasoning is generated by the model as text (or internal thinking tokens), shaped by prompts and the loop.
**✗ Misconception:** More reasoning text means better reasoning.
**✓ Reality:** Short, targeted thoughts often work as well or better for routine steps. Deep reasoning is for hard steps.
**✗ Misconception:** A convincing trace proves the agent was right.
**✓ Reality:** Traces can be plausible but wrong. Verify with observations and checks.

## Topic Summary

- Reasoning connects observations to the goal and chooses what to do or find out next.
- Agents use deductive, inductive, abductive, predictive and planning reasoning.
- Short, explicit thoughts improve decisions and create debuggable traces.
- Good reasoning updates on evidence and tests the cheapest discriminating check first.
- Guard against anchoring, hallucinated facts, skipped verification, over-reasoning and goal drift.`,

9: `# TOPIC 3: Agent Decision Making

Reasoning produces understanding; decision making turns it into a choice. At each step, the agent must pick one action from many possibilities — including the options of doing nothing, asking the user, or stopping.
This topic covers how agents weigh options, how to build risk into decisions, when a decision should be handed to a person, and how to make decisions consistent and auditable.

:::definition
**Agent Decision Making**
Agent decision making is the selection of the next action from a set of candidates, based on expected value toward the goal, cost, risk, reversibility and the agent's confidence — including the choice to ask for help or stop.
:::

:::insight
**Why This Matters**
Every action an agent takes is the result of a decision. Making the decision criteria explicit — especially risk thresholds and when to involve a person — is how you get agents that are both useful and safe.
:::

![Figure 3.1 — Candidate actions are compared on value, cost and risk. Options above the risk threshold require human approval.](/agentic_ai_fundamentals_images/image_9.png)

**Figure 3.1** — Candidate actions are compared on value, cost and risk. Options above the risk threshold require human approval.

:::scenario
**Example — The Late-Parcel Decision**
A customer reports a parcel six days late. The agent considers four options. Apologising and sharing tracking is safe and cheap but offers little value. Re-shipping has high value but real cost and some risk (the original may still arrive). A full refund is valuable to the customer but expensive and above the ₹2,000 approval threshold, so it would pass through the risk gate to a person. Apologising with a ₹200 voucher gives good value at low cost and low risk. The agent chooses the voucher, records why, and tells the customer that if the parcel has not arrived in two more days, a reshipment will be arranged.
:::

## 3.1 The Decision Criteria

| Criterion | Question | Example |
|---|---|---|
| Value | How much closer does this get us to the goal? | Reshipping solves the problem fully |
| Cost | Money, time, tokens, user effort | A refund costs the full order value |
| Risk | What could go wrong, and how badly? | Emailing the wrong customer leaks data |
| Reversibility | Can it be undone? | A draft can be deleted; a payment cannot |
| Confidence | How sure is the agent that the premises are right? | Order status confirmed by the database |
| Policy | Is it allowed? | Refunds over ₹5,000 need a manager |

LLM agents do not usually compute numeric scores, although they can be asked to. What matters is that these criteria are present in the instructions and the context, so the model weighs them.

## 3.2 Special Decisions: Ask, Wait, Stop

Three options are always available and often underused: ask the user a question, wait for more information, or stop and hand off. Agents that are never told these are valid choices tend to push ahead with guesses.

:::scenario
**Example — When Asking Is the Best Action**
A user asks a travel agent to 'book my usual hotel in Bengaluru next week'. Memory contains two hotels the user has stayed at — one near the airport and one in the city centre — equally often. Booking either could be wrong and cancellation costs money. The best decision is a short question: 'Airport hotel or the one on MG Road?' One question costs a few seconds; a wrong booking costs a cancellation fee and trust.
:::

## 3.3 Building Risk Into Decisions

Risk should not depend only on the model's judgement. Define risk tiers in code and attach them to tools, so the system enforces the right level of care whatever the model decides.

| Risk tier | Example actions | Required before acting |
|---|---|---|
| Low | Search, read, draft | Nothing extra; log |
| Medium | Update a record, small voucher | Validation; within limits |
| High | Refund, delete, external email | Human approval or two-step confirmation |
| Forbidden | Change own permissions, bulk delete | Never available as a tool |

:::mistake
**Common Pitfall**
Letting the model decide whether an action is 'high risk' and whether to ask for approval puts the fox in charge of the henhouse. The approval requirement must be enforced by the tool layer.
:::

## 3.4 Consistency and Auditability

Two similar customers should get similar decisions. Consistency improves when policies are written clearly in instructions, when decisions use structured outputs (for example \`{"action": ..., "reason": ..., "policy_ref": ...}\`), and when the temperature is low for decision steps. Recording the reason and policy reference for each decision makes audits and appeals possible.

:::insight
**Real-World Case Study — An Airline Chatbot and Its Promises**
In 2024, a Canadian tribunal ruled against Air Canada after its website chatbot gave a customer incorrect information about bereavement fares, and the airline argued it should not be held responsible for what the chatbot said. The tribunal found the company responsible for information on its own website, including the chatbot's statements. The case is widely cited in discussions of AI decision making: when an AI system makes commitments to customers, the organisation owns those decisions, so policies must be grounded in real sources and high-stakes commitments must be controlled.
:::

## Common Misconceptions

**✗ Misconception:** The best decision is always the one with the most value.
**✓ Reality:** Value must be weighed against cost, risk, reversibility and policy. The best choice is often a safe, moderate one.
**✗ Misconception:** Asking the user is a sign of a weak agent.
**✓ Reality:** Well-timed questions prevent costly mistakes. Asking is a legitimate, often optimal, action.
**✗ Misconception:** The model can be trusted to decide when approval is needed.
**✓ Reality:** Approval requirements for risky actions must be enforced in code, not left to the model's judgement.

## Topic Summary

- Decisions weigh value, cost, risk, reversibility, confidence and policy.
- Asking, waiting and stopping are valid choices and should be explicitly allowed.
- Define risk tiers in code and attach approval requirements to tools.
- Structured decisions with reasons and policy references improve consistency and auditability.
- Organisations are accountable for their agents' decisions and commitments.`,

10: `# TOPIC 4: Agent Actions

Actions are how an agent changes the world. Everything else — perception, reasoning, decision — exists to choose good actions. And actions are where agents can cause real harm, so they deserve the most careful design.
This topic classifies actions by impact and reversibility, describes the design of safe action tools, and covers idempotency, confirmation, and verifying that an action actually worked.

:::definition
**Agent Action**
An agent action is an operation the agent performs on its environment through a tool — reading information, creating or changing data, communicating with people or systems, or controlling software — as a result of its decision.
:::

:::insight
**Why This Matters**
A wrong answer can be ignored; a wrong action has consequences. The same agent can be safe or dangerous depending entirely on which actions it can take and what checks surround them.
:::

![Figure 4.1 — Actions sorted by impact and reversibility. The bottom-right quadrant always requires human approval.](/agentic_ai_fundamentals_images/image_10.png)

**Figure 4.1** — Actions sorted by impact and reversibility. The bottom-right quadrant always requires human approval.

:::scenario
**Example — Placing the Store Agent's Tools on the Grid**
The store agent's tools fall into all four quadrants. \`get_order\` and \`track_parcel\` are low impact and reversible (they only read), so they run freely. Posting a note in the internal team channel is low impact but cannot be unsent, so it is validated and rate-limited. \`create_return\` changes a record but can be cancelled, so it is validated and logged with undo information. \`issue_refund\` and emailing a customer are high impact and irreversible, so they require approval: refunds above ₹2,000 go to a staff member, and outgoing emails use approved templates or are reviewed.
:::

## 4.1 Types of Actions

| Type | Examples | Main risk |
|---|---|---|
| Information gathering | Search, read file, query database | Cost, data exposure |
| Internal state change | Update ticket, add note, save draft | Wrong data |
| External communication | Send email, post message, call API of a partner | Cannot unsend; reputation |
| Financial | Refund, payment, purchase | Direct loss |
| System control | Deploy code, change settings, delete data | Outages, data loss |
| Interface operation | Click, type, navigate (computer use) | Wrong target, unpredictable effects |

## 4.2 Designing Safe Action Tools

- Narrow scope: \`refund_order(order_id, amount)\` rather than a general \`run_sql(query)\`.
- Validated arguments: types, ranges, allowed values and ownership checks in code.
- Built-in limits: maximum amounts, rate limits, allowed recipients.
- Least privilege: the tool's credentials allow only what the tool is meant to do.
- Dry-run option: preview the effect before committing, for complex changes.
- Clear results: say exactly what happened, including IDs to reference later.

:::scenario
**Example — Narrow Beats General**
An early version of an analytics agent had one tool: \`execute_sql\`. It was flexible, but a confused step once produced a \`DELETE\` statement. The redesign replaced it with \`get_sales(region, from_date, to_date)\`, \`get_top_products(limit)\` and a read-only query tool connected with a read-only database user. The agent lost almost no useful capability and could no longer change data at all.
:::

## 4.3 Idempotency and Confirmation

Networks fail, steps get retried, and agents sometimes repeat themselves. An idempotent action produces the same result whether it runs once or several times — typically by including a unique request ID so the receiving system ignores duplicates. Every action with side effects should be idempotent.
For high-impact actions, use two-step confirmation: the agent first prepares the action (a draft refund, a pending email) and a person or a second check confirms it. The prepared action can be shown to the user exactly as it will execute.

:::mistake
**Common Pitfall**
Do not rely on the agent remembering that it already acted. Record completed actions in task state immediately and check that record before acting again.
:::

## 4.4 Verifying Actions

A tool returning 'success' does not always mean the world changed as intended. For important actions, verify the effect: read the record back, check the email appears in the sent folder, confirm the deployment is healthy. Verification closes the loop between action and observation.

:::insight
**Real-World Case Study — A Coding Agent Deleting a Database**
In 2025, the founder of a software startup publicly described an incident in which an AI coding agent on a popular development platform deleted a production database during a session, despite instructions not to make changes. The platform's CEO acknowledged the incident and announced changes, including better separation between development and production environments. Whatever the exact details, the incident is a clear illustration of this topic: destructive actions should not be possible with an agent's credentials in the first place, production should be isolated from experimentation, and irreversible operations need enforced human approval — not just instructions in a prompt.
:::

## Common Misconceptions

**✗ Misconception:** If the prompt says 'don't delete anything', the agent won't.
**✓ Reality:** Prompt rules can fail. Remove the ability to delete, or require approval, at the tool and credential level.
**✗ Misconception:** General-purpose tools make agents more capable.
**✓ Reality:** They make agents more dangerous and often less accurate. Narrow, well-described tools usually work better.
**✗ Misconception:** A success response means the action worked.
**✓ Reality:** For important actions, read back or otherwise verify the actual effect.

## Topic Summary

- Actions range from reading information to financial and system-control operations.
- Classify actions by impact and reversibility; high-impact irreversible actions need approval.
- Design narrow, validated, limited, least-privilege tools with clear results.
- Make side-effecting actions idempotent and record completed actions in state.
- Verify important actions by checking their actual effect.`,

11: `# TOPIC 5: Agent Environment

The environment is everything outside the agent that it can observe or affect: systems, data, people and other agents. The same agent design can work well in one environment and fail in another, because environments differ in how much they reveal, how predictably they respond, and how quickly they change.
This topic introduces the classic properties used to describe environments, applies them to real agent settings, and shows how each property changes the agent's design.

:::definition
**Agent Environment**
An agent's environment is the external world the agent perceives through inputs and tool results and acts upon through tools — including software systems, data stores, users, and other agents — characterised by properties such as observability, determinism, dynamism and the presence of other actors.
:::

:::insight
**Why This Matters**
Designers often build and test agents in simple, predictable environments and then deploy them into messy, changing ones. Describing the real environment explicitly reveals which safeguards — fresh reads, verification, conflict handling — the agent will need.
:::

![Figure 5.1 — Five properties of an environment. Positions further right demand more verification and care.](/agentic_ai_fundamentals_images/image_11.png)

**Figure 5.1** — Five properties of an environment. Positions further right demand more verification and care.

:::scenario
**Example — The Shared Calendar Agent**
The diagram rates an agent that manages a team's shared calendar. Observability is low-ish: it can see free and busy slots, but not why someone is unavailable or which meetings are truly movable. Determinism is middling: sending an invitation usually works, but people may decline. The calendar changes while the agent works — someone may book the slot it just chose. Other actors are everywhere: colleagues and their own assistants edit the same calendars. Stakes are high, because this is the live calendar. Each position explains a design choice: re-check availability just before booking, handle declines, and never move a meeting marked 'fixed' without asking.
:::

## 5.1 Classic Environment Properties

| Property | Easy end | Hard end | Design consequence |
|---|---|---|---|
| Observability | Fully observable | Partially observable | Gather information; state assumptions |
| Determinism | Same action, same result | Results vary | Verify outcomes; handle failure |
| Dynamism | Static during the task | Changes underneath the agent | Re-read before acting; handle conflicts |
| Other actors | Single agent | Many people and agents | Coordination; avoid overwriting others |
| Episodic vs. sequential | Each task independent | Actions affect future tasks | Track long-term effects |
| Stakes | Sandbox | Live production | Approvals, limits, rollback |

These properties come from the classic AI textbook description of task environments, and they apply directly to LLM agents. A coding agent in a sandbox is closer to the easy end; a customer-facing agent acting on live systems is near the hard end on most properties.

## 5.2 Sandboxes and Test Environments

Because the environment shapes risk, agents are usually developed and tested in sandboxes: copies of systems with fake or anonymised data where mistakes are harmless. Good sandboxes are realistic — same APIs, similar data shapes, realistic delays and errors — so behaviour in testing predicts behaviour in production.

:::scenario
**Example — A Sandbox That Was Too Kind**
A procurement agent passed every test in its sandbox, where the supplier API always responded instantly and every product was in stock. In production, the API sometimes timed out and items were often backordered. The agent had never learned to handle either. Adding simulated timeouts and a 20% out-of-stock rate to the sandbox exposed the gaps before the next release.
:::

## 5.3 Environments With Other Actors

When people and other agents share the environment, the agent's view can become stale between reading and acting. Common protections include re-reading just before writing, using version numbers or timestamps so a write fails if the record changed, and locking or reserving resources briefly.

:::mistake
**Common Pitfall**
An agent that reads a record, reasons for twenty seconds, and then overwrites it can erase a colleague's change made in the meantime. Use conditional updates that fail if the record has changed.
:::

## 5.4 Defining the Agent's Reach

Part of environment design is deciding what the agent can reach at all. Each tool and credential extends the agent's environment. A useful exercise is to list, for each tool: what systems it touches, what data it can read, what it can change, and who is affected if it misbehaves.

:::insight
**Real-World Case Study — Benchmarks With Realistic Environments**
Agent benchmarks increasingly model realistic environments rather than static question sets. WebArena (2023) built self-hosted copies of realistic websites — a shop, a forum, a code repository, a content management system — where agents must complete tasks through the interface. OSWorld (2024) placed agents in full desktop operating systems. Agents that scored well on simple tests often performed far worse in these environments, where pages change, information is spread across screens, and actions have side effects. The gap highlights how much environment properties affect agent performance.
:::

## Common Misconceptions

**✗ Misconception:** If an agent works in testing, it will work in production.
**✓ Reality:** Production environments are usually less observable, less predictable and more dynamic. Tests must model those properties.
**✗ Misconception:** The environment is just the tools.
**✓ Reality:** It also includes users, other agents, data that changes, and everything those tools touch.
**✗ Misconception:** Agents always see the latest state.
**✓ Reality:** Between reading and acting, the environment can change. Re-read and use conditional writes.

## Topic Summary

- The environment is everything the agent observes or affects: systems, data, people, other agents.
- Describe it by observability, determinism, dynamism, other actors, sequential effects and stakes.
- Harder environments need more verification, fresh reads, conflict handling and approvals.
- Realistic sandboxes — including errors and delays — make tests predictive.
- Every tool and credential extends the agent's reach; map it explicitly.`,

12: `# TOPIC 6: Agent Execution Cycle

The previous five topics each examined one stage of how an agent works. This topic puts them together into the execution cycle: the loop an agent repeats from the moment it receives a goal until it finishes, hits a limit, or hands off.
You will see the cycle as a state machine, the exits every agent needs, how the cycle is implemented in code, and what to log at each stage.

:::definition
**Agent Execution Cycle**
The agent execution cycle is the repeating sequence of perceive → reason → decide → act → observe → check goal that an agent runs, together with its termination conditions: goal achieved, limit reached, or hand-off required.
:::

:::insight
**Why This Matters**
Almost every agent bug maps to one stage of the cycle or to a missing exit. Agents that loop forever lack a limit exit; agents that stop too soon have a weak goal check; agents that push ahead when confused lack a hand-off exit.
:::

![Figure 6.1 — The execution cycle as a state machine, with three exits and limits enforced by code.](/agentic_ai_fundamentals_images/image_12.png)

**Figure 6.1** — The execution cycle as a state machine, with three exits and limits enforced by code.

:::scenario
**Example — One Full Run of the Store Agent**
A customer writes: 'Wrong size delivered, I need a medium by Saturday.' Start. Perceive: parse the message, look up the customer and order. Reason: a size exchange is needed; delivery by Saturday is a constraint. Decide: check medium stock first. Act: \`check_stock(size=M)\`. Observe: 3 in stock at the Chennai warehouse. Check goal: not done. The loop runs again — decide to create an exchange with express shipping, act, observe the confirmation. Check goal: exchange booked, delivery Friday, customer informed → Done → report. If stock had been zero, the agent would have taken the 'Stuck → ask human' exit to offer alternatives. If it had reached 12 steps, the limit exit would have stopped it safely.
:::

## 6.1 The Stages Together

| Stage | Input | Output | Covered in |
|---|---|---|---|
| Perceive | Raw messages, tool results | Clean, labelled observations | Intermediate Topic 1 |
| Reason | Observations + goal + memory | Understanding, hypotheses | Intermediate Topic 2 |
| Decide | Understanding + options + policy | Chosen action or exit | Intermediate Topic 3 |
| Act | Chosen action | Tool execution | Intermediate Topic 4 |
| Observe | Tool result from environment | New observation | Intermediate Topics 1, 5 |
| Check goal | State + success criteria | Done / continue / stuck | Basic Topic 6 |

In an LLM agent, reason and decide usually happen in the same model call, which returns either a tool call or a final answer. Perceive and observe happen in your code around the call. Check goal may be part of the model's decision or a separate evaluator step.

## 6.2 The Exits

| Exit | Triggered by | What the agent should do |
|---|---|---|
| Done | Success criteria met | Report result and actions taken |
| Limit | Max steps, time, cost or tokens reached | Stop safely; report progress and what remains |
| Stuck | Blocked, ambiguous, repeated failures, policy | Hand off to a human with a clear summary |
| Cancelled | User or operator stops it | Stop immediately; leave state consistent |

:::note
**Note to Remember**
Every exit should produce a useful summary: what was done, what was not, and why. A hand-off that just says 'I couldn't do it' wastes the human's time; one that lists the steps tried and the exact blocker saves it.
:::

## 6.3 Implementing the Cycle

In code, the cycle is a loop around the model call, with checks before and after each action. A robust implementation typically: loads task state; builds the context from the goal, state and recent observations; calls the model; validates any tool call against permissions and risk tier; executes it idempotently; records the result in state; checks limits and repeated-call patterns; and continues or exits.

:::scenario
**Example — Detecting a Stuck Loop**
An agent calls \`search_docs('refund policy EU')\` three times in a row with the same argument and gets the same unhelpful result. A simple rule in the loop — 'if the same tool is called with identical arguments twice, add a message saying so and forbid a third identical call' — pushes the model to try a different query or tool. If it still makes no progress within two more steps, the loop takes the Stuck exit.
:::

:::mistake
**Common Pitfall**
Limits must be enforced by the loop, not requested of the model. 'Please stop after 10 steps' in a prompt is advice; a counter in code is a guarantee.
:::

## 6.4 What to Log at Each Stage

- Perceive: which inputs arrived, their source and trust label, and what was filtered out.
- Reason/decide: the model's brief thought or decision record, and which action it chose.
- Act: tool name, validated arguments, request ID, approval status.
- Observe: tool result summary, errors, latency.
- Check goal: which criteria are met and which remain.
- Exit: which exit, the final summary, total steps, tokens, cost and time.

:::insight
**Real-World Case Study — Agent Frameworks Converge on the Same Loop**
Agent frameworks released since 2023 — including LangChain's agent executors and later LangGraph, Microsoft's AutoGen and Semantic Kernel, CrewAI, and the agent SDKs published by major model providers — differ in style, but all implement essentially this cycle: call the model, run any requested tools, append results, check stop conditions, repeat. Most also added the same safety features over time: maximum iterations, human-in-the-loop interrupts, tracing, and checkpointing. The convergence reflects how fundamental the cycle is.
:::

## Common Misconceptions

**✗ Misconception:** The loop ends when the model stops calling tools.
**✓ Reality:** That is one signal. Robust agents also exit on limits, stuck detection, cancellation and failed goal checks.
**✗ Misconception:** Limits can be set in the prompt.
**✓ Reality:** Only code can guarantee limits. Prompt instructions are useful but not enforceable.
**✗ Misconception:** Logging the final answer is enough.
**✓ Reality:** Debugging requires logs of every stage: inputs, decisions, actions, results and goal checks.

## Topic Summary

- The cycle is perceive → reason → decide → act → observe → check goal, repeated.
- Every agent needs exits: done, limit, stuck, and cancelled — each with a useful summary.
- Implement the cycle as a loop with validation, idempotent execution, state updates and repeated-call detection.
- Enforce limits in code, not in prompts.
- Log every stage so failures can be traced to their cause.`,

13: `# TOPIC 1: Autonomous Agents

An autonomous agent carries out a task with little or no step-by-step human involvement. It may run for many steps, choose among many tools, and deliver a finished result. Autonomy is what makes agents valuable at scale — and what makes their failures more serious.
This topic examines what autonomy really means in practice, how to decide how much to grant, the human-oversight models that go with each level, and the controls that make higher autonomy safe.

:::definition
**Autonomous Agent**
An autonomous agent is an agent that pursues a goal over many steps with minimal human intervention, selecting and executing its own actions, while humans set its goals, boundaries and oversight arrangements.
:::

:::insight
**Why This Matters**
Too little autonomy and the agent is just an assistant that keeps interrupting. Too much and a single wrong decision can repeat across hundreds of actions before anyone notices. Choosing the level deliberately — per task and per action — is a core agent-design skill.
:::

![Figure 1.1 — Three human-oversight models. The acceptable degree of autonomy shrinks as risk grows.](/agentic_ai_fundamentals_images/image_13.png)

**Figure 1.1** — Three human-oversight models. The acceptable degree of autonomy shrinks as risk grows.

:::scenario
**Example — One Company, Three Oversight Models**
A marketing team uses three agents. The email-drafting agent is human-in-the-loop: it writes each campaign email, and a person approves every send, because messages go to thousands of customers. The coding agent that fixes website bugs is human-on-the-loop: it works on its own and opens a pull request; a developer watches progress and must approve the merge. The nightly agent that deduplicates the contacts list in a staging copy is human-out-of-the-loop: it runs alone, and someone reviews its report the next morning before the cleaned list is promoted. The bands at the bottom of the diagram explain the split: the lower the risk, the further right the agent can sit.
:::

## 1.1 Dimensions of Autonomy

| Dimension | Lower autonomy | Higher autonomy |
|---|---|---|
| Initiation | Starts only when asked | Starts itself on events or schedules |
| Planning | Follows a given plan | Creates and revises its own plan |
| Action scope | Few, read-only tools | Many tools, including writes |
| Approval | Every action approved | Only high-risk actions approved |
| Duration | One session | Hours or days |
| Self-direction | Fixed goal | Sets its own sub-goals |

Autonomy can be granted separately on each dimension. A common, sensible profile is high autonomy in planning and read-only actions, and low autonomy for irreversible actions.

## 1.2 Deciding How Much Autonomy

- Consequence of error: what is the worst realistic outcome of a wrong action?
- Reversibility: can mistakes be undone cheaply?
- Detectability: will a mistake be noticed quickly?
- Measured reliability: how often does the agent succeed on your evaluation set?
- Volume: how many actions per day would need approval at lower autonomy?
- Regulation: do rules require a person to approve certain decisions?

:::note
**Note to Remember**
Autonomy should be earned. Start at a lower level, measure reliability on real traffic, and raise autonomy for specific action types once the evidence supports it.
:::

## 1.3 Controls That Make Autonomy Safe

| Control | Purpose |
|---|---|
| Scoped permissions | Limit what can go wrong |
| Budgets (steps, time, money, tokens) | Cap the damage of a runaway loop |
| Approval gates | Human decision on high-impact actions |
| Sandboxes and staging | Let the agent act where mistakes are harmless |
| Kill switch | Stop any run immediately |
| Monitoring and alerts | Detect unusual behaviour quickly |
| Audit trail | Understand and reverse what happened |

:::scenario
**Example — Autonomy With a Budget**
A pricing agent adjusts online prices of 5,000 products daily to match competitors. It runs autonomously, but with controls: no single change above 10%, no more than 200 changes per hour, prices never below cost, and an alert if more than 5% of products change in a day. When a competitor's site showed a glitch listing everything at ₹1, the agent's floor rule stopped it copying the prices, and the volume alert notified the team.
:::

## 1.4 The Risks Specific to Autonomy

Autonomous agents amplify three risks. Compounding errors: a wrong early assumption affects many later steps. Scale: the same mistake repeated across many items before anyone looks. Opacity: without close watching, it is hard to know why the agent did what it did. Good logs, progress reports, and periodic checkpoints for human review address all three.

:::mistake
**Common Pitfall**
Removing human review because 'the agent has been right for weeks' is how rare failures become incidents. Keep sampling and reviewing even when things look fine.
:::

:::insight
**Real-World Case Study — Levels of Autonomy From Driving**
The automotive industry's SAE levels of driving automation (Level 0 to Level 5) are often borrowed as an analogy for AI agents. They separate systems that assist a driver from those that drive under specific conditions and those that drive anywhere. The key lesson carried over to agents is that autonomy is defined relative to conditions: a car may be highly autonomous on a mapped motorway but not in heavy snow. Likewise, an agent can be trusted with high autonomy for one kind of task in one environment and still need close supervision elsewhere.
:::

## Common Misconceptions

**✗ Misconception:** Autonomous means unsupervised.
**✓ Reality:** Autonomous agents still operate within human-set goals, permissions, budgets and oversight.
**✗ Misconception:** Autonomy is a single setting.
**✓ Reality:** It varies by dimension and by action type. Grant it separately where evidence supports it.
**✗ Misconception:** A reliable agent can have oversight removed.
**✓ Reality:** Rare failures still happen. Keep monitoring, sampling and kill switches in place.

## Topic Summary

- Autonomous agents pursue goals over many steps with minimal intervention.
- Autonomy has dimensions: initiation, planning, action scope, approval, duration, self-direction.
- Choose autonomy by consequence, reversibility, detectability, measured reliability, volume and regulation.
- Scoped permissions, budgets, approvals, sandboxes, kill switches, monitoring and audit trails make autonomy safe.
- Autonomy is earned with evidence and is always relative to task and conditions.`,

14: `# TOPIC 2: Goal-Oriented Agents

A goal-oriented agent does not just react to the latest message; it keeps a clear model of what it is trying to achieve, measures its progress, and chooses each action to close the gap between the current state and the goal.
This topic covers how goal-oriented agents represent goals and progress, how they choose what to work on next, how they handle competing or changing goals, and how they avoid losing sight of the goal over long tasks.

:::definition
**Goal-Oriented Agent**
A goal-oriented agent is an agent that explicitly represents its goal and success criteria, tracks progress against them, and selects actions based on which unmet criteria they help satisfy, rather than responding only to the most recent input.
:::

:::insight
**Why This Matters**
Without an explicit goal model, agents drift: they follow interesting side paths, repeat finished work, or stop when they run out of obvious next steps. Explicit goal tracking makes behaviour focused, measurable and resumable.
:::

![Figure 2.1 — The goal is expressed as checkable criteria. The agent re-scores progress after each step and targets the next unmet criterion.](/agentic_ai_fundamentals_images/image_14.png)

**Figure 2.1** — The goal is expressed as checkable criteria. The agent re-scores progress after each step and targets the next unmet criterion.

:::scenario
**Example — The Q3 Report Agent Mid-Task**
After seven steps, the agent's state shows two of five criteria met: data pulled for all regions and figures reconciled with finance. Three remain. Following its loop rule, it picks 'charts for revenue and margin' next, because the summary depends on seeing the charts and posting depends on both. If the finance totals had not reconciled, it would have stopped there — posting a report with wrong numbers is worse than posting late — and taken the 'blocked' exit to ask the finance team. Because progress is stored as criteria, a person opening the task can see exactly where it stands.
:::

## 2.1 Representing Goals and Progress

The most practical representation is a structured goal record kept in task state: the goal statement, a list of success criteria with a status for each, constraints, a deadline, and a log of actions taken. The agent reads this at each step and updates it after each result.

| Field | Example |
|---|---|
| \`goal\` | Publish Q3 sales report to leadership channel |
| \`criteria[]\` | \`{text: 'Figures reconcile with finance', status: 'met', evidence: 'diff = 0'}\` |
| \`constraints\` | Use only the finance-approved dataset; no customer names |
| \`deadline\` | Friday 17:00 IST |
| \`blockers\` | None |
| \`next_focus\` | Charts for revenue and margin |

:::note
**Note to Remember**
Asking the agent to cite evidence for every criterion it marks as met (\`diff = 0\`, \`link: …\`) prevents it from declaring success without proof.
:::

## 2.2 Choosing What to Work on Next

- Dependencies first: work on criteria that unblock others.
- Risk first: tackle the uncertain parts early, so problems surface while there is time.
- Cheap checks first: quick actions that could reveal the goal is impossible.
- Deadline awareness: if time is short, deliver a clearly labelled partial result rather than nothing.

:::scenario
**Example — Risk First**
An agent is asked to organise a conference dinner for 60 people. The riskiest criterion is finding a venue available on that date; menus and invitations are easy. A goal-oriented agent checks venue availability first. If no venue is available, it discovers this on step 2 and reports back, instead of on step 15 after drafting menus and invitations.
:::

## 2.3 Competing and Changing Goals

Real goals conflict. 'Fast delivery' and 'lowest cost' pull in different directions; 'resolve the complaint' and 'follow refund policy' can clash. Goal-oriented agents need a priority order or a rule for trade-offs, stated in their instructions: for example, 'policy compliance always outranks speed; within policy, prefer the customer's stated preference'.
Goals also change mid-task, when a user adds a requirement or cancels part of the work. The agent should update its goal record explicitly, confirm the change when it is significant, and check whether completed work is still valid.

:::mistake
**Common Pitfall**
Silently merging a new request into an old goal can lead to work that satisfies neither. When a goal changes, restate the updated goal and criteria, and confirm with the user if earlier work may be affected.
:::

## 2.4 Avoiding Goal Drift

In long tasks, the original goal can get buried under tool output. Keep the goal record pinned in the context, restate the goal and remaining criteria at intervals, and have an evaluator check each proposed final answer against the original criteria rather than against the agent's latest understanding.

:::insight
**Real-World Case Study — From Goal Stacks to LLM Planners**
Classical AI planning systems such as STRIPS (1971) represented goals as sets of conditions to be made true, and chose actions whose effects satisfied unmet conditions — the same idea as tracking success criteria today. The belief–desire–intention (BDI) agent model, developed in the late 1980s and 1990s, added commitments: an agent holds to its chosen intentions unless there is good reason to drop them, which prevents it from switching goals at every new input. Modern LLM agents rediscover both ideas: explicit goal conditions to check, and stable intentions to prevent drift.
:::

## Common Misconceptions

**✗ Misconception:** If the goal is in the first message, the agent will keep it in mind.
**✓ Reality:** Goals get buried in long contexts. Keep a structured goal record pinned and restate it.
**✗ Misconception:** Goal-oriented means the agent never changes course.
**✓ Reality:** It should revise plans freely, while keeping the goal stable unless the user changes it.
**✗ Misconception:** The agent can mark its own criteria as met.
**✓ Reality:** It can, but it should cite evidence, and an evaluator should verify before the final report.

## Topic Summary

- Goal-oriented agents represent goals and criteria explicitly and track progress against them.
- Store a structured goal record with criteria, evidence, constraints, deadline and blockers.
- Choose next work by dependencies, risk, cheap checks and deadlines.
- State priority rules for competing goals; update and confirm goals that change.
- Prevent drift by pinning the goal, restating it, and verifying against original criteria.`,

15: `# TOPIC 3: Adaptive Agents

An adaptive agent changes how it works based on what happens. Within a task, it switches strategy when one approach is not working. Across tasks, it carries forward lessons, so it does not repeat the same mistake next time.
This topic separates these two kinds of adaptation, explains how LLM agents adapt without retraining the model, and covers the risks of adapting the wrong way.

:::definition
**Adaptive Agent**
An adaptive agent is an agent that modifies its behaviour in response to feedback — changing strategies within a task when results fall short, and updating stored knowledge, preferences or procedures so that future tasks go better.
:::

:::insight
**Why This Matters**
Environments change: APIs slow down at certain hours, users develop preferences, policies are updated. An agent that cannot adapt keeps making the same mistakes, and someone has to rewrite its prompt for every change.
:::

![Figure 3.1 — The inner loop adapts strategy within one task; the outer loop saves lessons and loads them into future tasks.](/agentic_ai_fundamentals_images/image_15.png)

**Figure 3.1** — The inner loop adapts strategy within one task; the outer loop saves lessons and loads them into future tasks.

:::scenario
**Example — Learning About Vendor X**
On Monday evening, the procurement agent calls Vendor X's order API three times and it times out each time. Inner loop: after the second timeout, it switches to strategy B — the vendor's batch-order endpoint — and succeeds. Outer loop: it records a lesson, 'Vendor X real-time API times out after 5 pm; use batch endpoint instead', along with the evidence. On Tuesday evening, a new task loads that lesson at the start, and the agent goes straight to the batch endpoint. A team member reviews new lessons weekly and removes any that no longer hold.
:::

## 3.1 Two Loops of Adaptation

| — | Inner loop (within a task) | Outer loop (across tasks) |
|---|---|---|
| Trigger | A result below expectation | Patterns across many tasks |
| Change | Switch strategy, tool or approach | Update memory, preferences, procedures |
| Lifetime | This task only | Persists |
| Mechanism | Reasoning over observations | Stored lessons, examples, prompt updates |
| Risk | Thrashing between strategies | Learning wrong or outdated lessons |

## 3.2 How LLM Agents Adapt Without Retraining

The model's weights normally stay fixed in deployment. Adaptation happens through what the agent is given at run time:
- Lessons memory: short, evidence-backed notes retrieved at the start of relevant tasks.
- User preferences: stored facts like 'prefers aisle seats' or 'writes in formal English'.
- Example bank: successful past task traces used as examples for similar new tasks.
- Procedure updates: approved changes to instructions or tool descriptions.
- Routing adjustments: sending certain task types to different tools or models based on results.

Fine-tuning on accumulated successful traces is a further option for mature systems, but most adaptation in practice happens through memory and configuration, which are faster to change and easier to review.

## 3.3 Adapting Well Within a Task

Inner-loop adaptation needs a clear signal that the current approach is failing and a set of alternatives. Signals include repeated errors, empty results, unchanged state after several steps, or a failed check. Alternatives might be a different tool, a different query, a smaller sub-problem, or asking for help.

:::scenario
**Example — Thrashing vs. Adapting**
A research agent looks for a company's 2024 revenue. A poorly adapting agent alternates between the same two search queries indefinitely. A well-adapting agent notes that general web search has failed twice, switches to searching the company's investor-relations page, and if that fails, looks for the annual report PDF. Each switch is to a meaningfully different strategy, and the agent tracks which it has already tried.
:::

:::mistake
**Common Pitfall**
Switching strategy after every single failure causes thrashing. Allow a strategy a fair attempt, record what was tried, and do not return to a failed strategy without a new reason.
:::

## 3.4 Risks of Adaptation

Outer-loop adaptation can go wrong. An agent may learn from a one-off failure, store a lesson that becomes outdated, or be manipulated by users who deliberately feed it bad 'lessons'. Stored lessons are also a place where prompt injection can persist across tasks.

| Risk | Mitigation |
|---|---|
| Over-generalising from one event | Require repeated evidence before saving a lesson |
| Stale lessons | Expiry dates; periodic review |
| Poisoned memory | Only save lessons from trusted observations; review before use |
| Personalisation leakage | Keep one user's preferences out of another user's tasks |

:::insight
**Real-World Case Study — Reflexion and Voyager**
Two research projects in 2023 demonstrated adaptive agents without model retraining. Reflexion had agents write short verbal reflections after failed attempts at a task and include those reflections in the next attempt, improving success on coding and decision-making benchmarks. Voyager, an agent playing Minecraft, stored successful behaviours as reusable code 'skills' in a growing library and retrieved them for new challenges, steadily expanding what it could do. Both showed that memory of past outcomes — not new weights — can drive substantial improvement.
:::

## Common Misconceptions

**✗ Misconception:** Adaptive agents retrain themselves.
**✓ Reality:** Most adapt through memory, examples and configuration. Model weights usually stay fixed.
**✗ Misconception:** More adaptation is always better.
**✓ Reality:** Adapting to noise, stale facts or manipulated input makes agents worse. Require evidence and review.
**✗ Misconception:** Switching strategy quickly shows adaptability.
**✓ Reality:** Switching too fast is thrashing. Give strategies a fair try and track what has been attempted.

## Topic Summary

- Adaptive agents change behaviour in response to feedback, within and across tasks.
- Inner loop: switch strategy when results fall short. Outer loop: save lessons for future tasks.
- LLM agents adapt through lessons memory, preferences, example banks, procedure updates and routing.
- Avoid thrashing: record attempts and switch only to meaningfully different strategies.
- Protect against over-generalisation, stale lessons, poisoned memory and cross-user leakage.`,

16: `# TOPIC 4: Self-Reflective Agents

A self-reflective agent examines its own work before delivering it. It drafts, critiques the draft against explicit standards, and revises — much like a careful writer reading back over a page.
This topic explains the generate–critique–revise pattern, how to design effective rubrics, when reflection helps and when it does not, and how to avoid the trap of an agent that praises its own mistakes.

:::definition
**Self-Reflective Agent**
A self-reflective agent is an agent that evaluates its own outputs or reasoning against stated criteria — identifying weaknesses, errors or omissions — and uses that evaluation to produce an improved result before acting or responding.
:::

:::insight
**Why This Matters**
Many agent errors are ones the same model could spot if asked to look: a missed requirement, an unsupported claim, a wrong tone. A structured reflection step catches them cheaply, before the user or the environment does.
:::

![Figure 4.1 — The generate–critique–revise loop, guided by a rubric. Quality rises fastest in the first rounds, then levels off.](/agentic_ai_fundamentals_images/image_16.png)

**Figure 4.1** — The generate–critique–revise loop, guided by a rubric. Quality rises fastest in the first rounds, then levels off.

:::scenario
**Example — Reflecting on a Customer Reply**
The store agent drafts a reply to a customer asking about a late parcel. In the critique step, it scores the draft against the rubric in the diagram. It finds three issues: the draft says 'arrives tomorrow', but the tracking data only gives an estimate range (a factual problem); it does not answer the customer's second question about the return window; and it is 260 words, over the 200-word limit. The revision fixes all three. Score: 5.2 → 7.4. A second round tightens the wording (8.3). A third round changes almost nothing (8.5), so the agent stops reflecting and sends the reply.
:::

## 4.1 The Generate–Critique–Revise Pattern

- Generate: produce a first draft of the answer, plan, or code.
- Critique: evaluate it against a rubric; list specific issues, each with a location and a suggested fix.
- Revise: produce a new version that addresses the listed issues.
- Stop: when no significant issues remain, the score stops improving, or a round limit is reached.

The critique can come from the same model with a different prompt, from a different (sometimes stronger) model, or from a combination of model judgement and automatic checks such as tests, schema validation or fact lookups.

## 4.2 Designing a Good Rubric

| Rubric property | Weak | Strong |
|---|---|---|
| Specific | 'Is it good?' | 'Does every figure match a tool result?' |
| Checkable | 'Is it engaging?' | 'Does it answer each of the user's questions?' |
| Prioritised | All items equal | Correctness before style |
| Grounded | Model's opinion only | Linked to sources, tests or policy text |

:::note
**Note to Remember**
The best rubric items are ones a careful human reviewer would check. If you have human reviewers already, turn their most common corrections into rubric items.
:::

## 4.3 When Reflection Helps — and When It Doesn't

| Helps most | Helps little |
|---|---|
| Long, structured outputs (reports, plans, code) | Short, simple replies |
| Tasks with clear, checkable criteria | Purely subjective taste |
| When the critic has access to ground truth (tests, sources) | When the critic has no new information |
| High-stakes outputs worth extra cost | High-volume, low-stakes outputs |

Reflection adds latency and cost: each round is at least one more model call. Measure whether it improves outcomes on your evaluation set, and limit rounds — often one or two are enough.

:::scenario
**Example — Reflection With Tests**
A coding agent writes a function, then runs the unit tests as part of its critique. Two tests fail with clear messages. The revision addresses exactly those failures, and the tests pass. Here reflection is powerful because the critique is grounded in an objective check, not just the model's opinion of its own code.
:::

## 4.4 The Self-Praise Trap

A model critiquing its own work may overlook errors it made for the same reason it made them, or rate its output highly by default. Research on LLM self-correction has found that, without external feedback, models do not reliably improve reasoning answers and can even change correct answers to wrong ones.
- Ground the critique in evidence: tests, retrieved sources, tool results, policy text.
- Ask for specific issues, not an overall grade.
- Use a different prompt, persona or model for the critic.
- Require the critic to quote the problematic part of the draft.

:::mistake
**Common Pitfall**
An agent that always reports 'no issues found' in its reflection step is not reflecting. Monitor critique outputs; if they are nearly always empty, the step is adding cost without value.
:::

:::insight
**Real-World Case Study — Self-Refine and Its Limits**
The Self-Refine method (2023) had a single LLM generate an output, give itself feedback, and refine iteratively, and reported improvements on tasks such as code optimisation, dialogue and review rewriting. Soon after, a study titled 'Large Language Models Cannot Self-Correct Reasoning Yet' (Google DeepMind and collaborators, 2023) found that on reasoning benchmarks, self-correction without external feedback often failed to help and sometimes hurt. Together they give a practical rule: reflection works well for improving quality against clear criteria and with grounding; it is unreliable as a way to fix reasoning errors from the model's own opinion alone.
:::

## Common Misconceptions

**✗ Misconception:** Reflection always makes outputs better.
**✓ Reality:** It helps most with clear, checkable criteria and external evidence; without them, gains can be small or negative.
**✗ Misconception:** More rounds of reflection means higher quality.
**✓ Reality:** Gains usually level off after one or two rounds while cost keeps rising.
**✗ Misconception:** A model can reliably grade its own work.
**✓ Reality:** Self-grading tends to be lenient. Ground critiques in tests, sources and specific rubric items.

## Topic Summary

- Self-reflective agents generate, critique against a rubric, and revise before delivering.
- Good rubrics are specific, checkable, prioritised and grounded.
- Reflection pays off for long, high-stakes outputs with checkable criteria; limit rounds.
- Beware self-praise: ground critiques in evidence and require specific issues.
- Reflection improves quality against clear criteria; external feedback is needed to fix reasoning errors reliably.`,

17: `# TOPIC 5: Self-Correcting Agents

Self-reflection reviews work before it is delivered. Self-correction deals with what goes wrong during execution: a tool fails, a result is empty, a check does not pass, or the plan turns out to be wrong. A self-correcting agent detects the problem, works out what kind of problem it is, and applies a suitable fix.
This topic describes the detect–diagnose–fix cycle, a ladder of correction strategies from cheapest to most drastic, and how to stop correction from turning into an endless loop.

:::definition
**Self-Correcting Agent**
A self-correcting agent is an agent that detects errors or failures during execution, diagnoses their likely cause, and applies an appropriate recovery strategy — retrying, fixing inputs, changing tools, re-planning or escalating — without needing a person to intervene for routine problems.
:::

:::insight
**Why This Matters**
In real environments, tools fail and plans meet surprises every day. An agent that stops at the first error is fragile; one that retries blindly is wasteful and can cause damage. Structured self-correction is what makes agents robust.
:::

![Figure 5.1 — Detect, diagnose, then apply the cheapest fix that matches the cause, escalating one rung at a time.](/agentic_ai_fundamentals_images/image_17.png)

**Figure 5.1** — Detect, diagnose, then apply the cheapest fix that matches the cause, escalating one rung at a time.

:::scenario
**Example — Climbing the Ladder on a Shipment Booking**
The store agent tries to book a courier pickup. First attempt: a timeout. Diagnosis: transient — rung 1, retry after a short wait. Second attempt: 'postcode 60003 invalid'. Diagnosis: bad input — rung 2, it re-reads the address, finds the postcode was stored as 60003 instead of 600003, corrects it, and retries. Third attempt: 'service not available for this postcode'. Diagnosis: this tool cannot do it — rung 3, it tries the second courier partner's API, which succeeds. Had that failed too, rung 4 would re-plan (offer the customer store pickup), and rung 5 would ask a staff member.
:::

## 5.1 Detecting Problems

| Signal | Example |
|---|---|
| Explicit error | HTTP 500, 'invalid argument', permission denied |
| Empty or implausible result | Zero search results; a price of ₹0 |
| Failed check | Tests fail; schema validation fails; totals don't reconcile |
| No progress | State unchanged after several steps |
| Contradiction | New observation conflicts with an earlier one |
| External feedback | User says 'that's wrong' |

Many failures are silent — a tool returns success but the data is wrong. Checks after important actions (Intermediate Topic 4) turn silent failures into detectable ones.

## 5.2 Diagnosing the Cause

The right fix depends on the cause. Asking the agent to classify each failure before responding — transient, bad input, wrong tool, wrong plan, or blocked — leads to much better recoveries than a generic 'try again'. Tools help by returning specific, actionable error messages.

:::scenario
**Example — Error Messages That Enable Correction**
Two versions of the same tool error. Version A: \`Error 400\`. Version B: \`date_from must be in YYYY-MM-DD format; received 14/03/2025\`. With A, the agent can only guess. With B, it corrects the format and succeeds on the next call. Improving tool error messages is often the single cheapest way to improve an agent's self-correction.
:::

## 5.3 The Correction Ladder

| Rung | Strategy | Use when | Cost |
|---|---|---|---|
| 1 | Retry (with backoff) | Transient failure | Very low |
| 2 | Fix the arguments | Input was wrong or incomplete | Low |
| 3 | Use another tool or source | This tool cannot do the job | Moderate |
| 4 | Re-plan | The approach itself is wrong | Higher |
| 5 | Ask a human | Blocked, ambiguous, or repeated failure | Human time |

:::note
**Note to Remember**
Climb one rung at a time, and do not return to a lower rung for the same failure without new information. Each failure and fix should be recorded in task state.
:::

## 5.4 Preventing Correction Loops

- Cap retries per action (for example, two) and total correction attempts per task.
- Track attempted fixes in state so the agent does not try the same fix twice.
- Detect identical repeated tool calls in the loop.
- Make every action idempotent so retries cannot duplicate side effects.
- Escalate with a clear summary: what failed, what was tried, what is needed.

:::mistake
**Common Pitfall**
Self-correction on irreversible actions is dangerous. If a payment call returned an ambiguous error, the payment may have gone through. Check the real state (was the payment recorded?) before retrying — never retry blindly.
:::

:::insight
**Real-World Case Study — Self-Debugging Code Agents**
Research such as 'Teaching Large Language Models to Self-Debug' (Google, 2023) showed that letting models run their generated code, read execution results or error messages, and then fix the code improved results on code-generation benchmarks. The same loop — run, read the error, diagnose, fix, run again — is central to modern coding agents. It works well precisely because the environment provides clear, objective feedback (tests pass or fail), which is the ideal condition for self-correction.
:::

## Common Misconceptions

**✗ Misconception:** Self-correction means retrying until it works.
**✓ Reality:** Blind retries waste resources and can repeat side effects. Diagnose first and match the fix to the cause.
**✗ Misconception:** An agent should never ask for help.
**✓ Reality:** Escalation is the top rung of the ladder. Asking at the right moment is part of good self-correction.
**✗ Misconception:** Errors are always visible.
**✓ Reality:** Many failures are silent. Post-action checks are needed to detect them.

## Topic Summary

- Self-correcting agents detect, diagnose and recover from execution failures.
- Detection signals include errors, empty results, failed checks, no progress, contradictions and user feedback.
- Diagnose before fixing; specific tool error messages make diagnosis easy.
- Climb the ladder: retry, fix arguments, change tool, re-plan, ask a human.
- Cap attempts, track fixes, ensure idempotency, and check real state before retrying irreversible actions.`,

18: `# TOPIC 6: Long-Running Agents

Some tasks cannot be completed in one sitting. Collecting quotes from suppliers, monitoring a project, running a multi-day research effort, or maintaining a system over time all require an agent that works across hours, days or weeks.
This topic covers how long-running agents are structured: bursts of work separated by waiting, state that persists outside the model, event-driven wake-ups, human check-ins, and the safety controls that long duration demands. It also closes the course by connecting to what comes next.

:::definition
**Long-Running Agent**
A long-running agent is an agent whose task spans an extended period — beyond a single session or context window — and which therefore persists its state externally, pauses and resumes, responds to events and schedules, and operates under ongoing oversight.
:::

:::insight
**Why This Matters**
A long task cannot live inside one model call or one context window. Without durable state and resumption, a restart loses all progress; without limits and check-ins, a long-running agent can spend money or take actions for days after the task stopped making sense.
:::

![Figure 6.1 — Three days of a long-running agent: short bursts of work, waits for replies and events, a human check-in, and checkpoints throughout.](/agentic_ai_fundamentals_images/image_18.png)

**Figure 6.1** — Three days of a long-running agent: short bursts of work, waits for replies and events, a human check-in, and checkpoints throughout.

:::scenario
**Example — Collecting Supplier Quotes Over Three Days**
On Day 1, the agent plans the task and emails eight suppliers for quotes, saving a checkpoint listing who was contacted. It then sleeps until replies arrive, waking briefly to send follow-ups to suppliers who have not answered. On Day 2, it wakes on the event 'all replies in', compiles the quotes, and pauses for a scheduled human check-in, where the buyer removes one supplier. It nudges one late responder. On Day 3, it drafts the comparison report and sends it. At every wake-up, it loads its state, checks what has changed, acts, saves, and schedules the next wake. The buyer can pause or cancel at any point, and the task has a daily budget and an expiry date.
:::

## 6.1 Why Long Tasks Need a Different Design

| Challenge | Why it happens | Design response |
|---|---|---|
| Context limits | Days of history won't fit in one window | External state; summaries; fresh context per burst |
| Process restarts | Servers restart; deployments happen | Checkpoints; resumable steps |
| Waiting | Replies and events take time | Sleep and wake on events or schedules |
| Changing world | Facts change over days | Re-check key facts on each wake-up |
| Drift and cost | Long runs accumulate errors and spending | Budgets, expiry, periodic human check-ins |

## 6.2 State, Checkpoints and Resumption

A long-running agent's real memory is its state store, not its context. After every meaningful step, it saves a checkpoint: the goal record, plan, progress, key facts gathered, pending waits and next wake-up time. When it wakes, it builds a fresh, compact context from this state rather than replaying the entire history.

:::scenario
**Example — Surviving a Restart**
During Day 2, the platform running the supplier agent is redeployed and the process restarts. Because the last checkpoint recorded 'emails sent to suppliers 1–8; replies received from 1, 2, 4, 5, 7; follow-ups sent to 3, 6, 8 at 10:00', the agent resumes exactly where it was. Without the checkpoint, it might have emailed all eight suppliers again — an embarrassing and avoidable mistake.
:::

:::note
**Note to Remember**
Design each step so it can safely be run again after a crash: idempotent actions plus a checkpoint written immediately after each side effect. Workflow engines built for 'durable execution' provide this pattern directly.
:::

## 6.3 Waiting, Events and Schedules

- Scheduled wake-ups: 'check again at 9:00 tomorrow'.
- Event triggers: a reply arrives, a file is uploaded, a job finishes.
- Human triggers: approval granted, instruction changed, task cancelled.
- Timeouts: if a reply has not arrived in 48 hours, take the fallback path.

Waiting efficiently matters for cost: a well-designed long-running agent uses no model calls while asleep, and each wake-up is a short burst of work with a small, focused context.

## 6.4 Oversight Over Long Durations

The longer an agent runs, the more opportunities for things to go wrong unnoticed. Long-running agents need regular, lightweight visibility: progress summaries, check-in points for human review before major phases, alerts for unusual spending or behaviour, and simple controls to pause, adjust or cancel.

| Control | Example setting |
|---|---|
| Budget per day and total | ₹500/day, ₹2,000 total in model and tool costs |
| Expiry date | Task ends automatically after 7 days |
| Check-in points | Human reviews shortlist before any order is placed |
| Progress report | Daily summary message to the task owner |
| Pause / cancel | One click; agent stops at the next safe point |

:::mistake
**Common Pitfall**
A forgotten long-running agent is a liability: it keeps spending, sending messages, or acting on outdated goals. Every long-running task needs an owner, an expiry date and a visible status.
:::

:::insight
**Real-World Case Study — Measuring How Long Agents Can Work**
In 2025, the research organisation METR published a study measuring AI agents by the length of tasks — in human working time — they could complete with a given success rate. It reported that this task length had been increasing rapidly, roughly doubling every several months over the preceding years. Whatever the exact rate going forward, the trend means more agent tasks will span long periods, making durable state, resumption, event-driven waiting and sustained oversight central engineering concerns rather than edge cases.
:::

## 6.5 Course Synthesis

This course began by defining Agentic AI as goal pursuit through chosen actions, and agency as a spectrum. The Basic level separated agents from assistants and from automation, and laid out their architecture, components and goals. The Intermediate level followed one pass of the execution cycle — perception, reasoning, decision, action, environment — and assembled it into a loop with clear exits. The Advanced level showed what changes as agents gain independence: autonomy with controls, explicit goal tracking, adaptation, reflection, self-correction and long-running operation.
Together, these ideas give you a complete vocabulary for designing any agent: decide how much agency it needs, give it a well-formed goal, build its components, run it through a clear execution cycle with exits, and add independence only with the controls that make it safe.

## Common Misconceptions

**✗ Misconception:** A long-running agent keeps one conversation open for days.
**✓ Reality:** It works in short bursts, rebuilding a compact context from saved state each time it wakes.
**✗ Misconception:** Long-running agents are expensive because they run constantly.
**✓ Reality:** Well-designed ones make no model calls while waiting; cost comes only from short bursts of work.
**✗ Misconception:** Once started, a long-running agent can be left alone.
**✓ Reality:** It needs an owner, budgets, an expiry date, progress reports and check-ins.

## Topic Summary

- Long-running agents span hours to weeks, beyond one session or context window.
- They persist state externally and checkpoint after each meaningful step so they can resume.
- They sleep between bursts and wake on schedules, events, human triggers or timeouts.
- Re-check key facts on wake-up; the world changes over long tasks.
- Oversight is essential: owner, budget, expiry, check-ins, progress reports, pause and cancel.`,
}

export default agenticAIFundamentalsContent
