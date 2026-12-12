// Multi-Agent AI Systems — Basic → Intermediate → Advanced (23 topics)
// Extracted verbatim from Course_10.docx (Course 10 of 11, Agentic AI domain).
// Diagrams served from /public/agentic_multi_agent_systems_images/image_*.png
// Course id: "agentic-multi-agent-systems"  →  registered in content/index.ts
//
// Create these in the super-admin UI (/super-admin/courses); lesson `order` is
// global across the course, so it must match the keys below exactly.
//
//   Basic         — What multi-agent systems are, when to use them, and their building blocks: specialization, roles, communication and architecture.
//     1  Multi-Agent Fundamentals
//     2  Single Agent vs Multi-Agent
//     3  Agent Specialization
//     4  Agent Roles
//     5  Agent Communication
//     6  Multi-Agent Architecture
//   Intermediate  — Building working teams: supervisors, routers and specialists; delegating and collaborating; sharing state; sequential and parallel agent workflows.
//     7  Supervisor Architecture
//     8  Router Architecture
//     9  Specialized Agents
//    10  Task Delegation
//    11  Agent Collaboration
//    12  Shared State
//    13  Sequential Agent Workflows
//    14  Parallel Agent Workflows
//   Advanced      — Large and dynamic multi-agent systems: hierarchies, planning, routing, coordination, conflicts, cross-system communication, autonomy, memory and evaluation.
//    15  Hierarchical Multi-Agent Systems
//    16  Planner-Executor Architecture
//    17  Dynamic Agent Routing
//    18  Agent Coordination
//    19  Conflict Resolution
//    20  Complex Agent Communication
//    21  Autonomous Workflows
//    22  Multi-Agent Memory
//    23  Multi-Agent Evaluation

const agenticMultiAgentSystemsContent: Record<number, string> = {
1: `# TOPIC 1: Multi-Agent Fundamentals

A multi-agent system is a team of AI agents working on a shared goal. Each agent has its own job, its own instructions, its own tools and its own view of the conversation. They cooperate by sending each other messages or by reading and writing shared information, much as people in an office pass work between desks.
This topic introduces the essential ideas: what an agent is inside such a system, what the agents share, how they interact, and why teams of agents can do things a single agent cannot.

:::definition
**Multi-Agent System**
A multi-agent system (MAS) is a system in which two or more autonomous agents — each with its own role, context, tools and decision-making — operate in a shared environment and interact through communication or shared state to achieve individual or collective goals.
:::

:::insight
**Why This Matters**
Many real tasks are too large, too varied or too parallel for one agent. Multi-agent systems split such work into manageable pieces. But every additional agent adds coordination, cost and new ways to fail, so it is important to understand the fundamentals before building one.
:::

![Figure 1.1 — Four agents, each with its own role, context and tools, interact through a shared environment and direct messages.](/agentic_multi_agent_systems_images/image_1.png)

**Figure 1.1** — Four agents, each with its own role, context and tools, interact through a shared environment and direct messages.

:::scenario
**Example — A Travel Desk as a Team**
A Bengaluru corporate travel firm handles trip requests with four agents. The intake agent reads the employee's request and company policy. The research agent searches flights and hotels. The writer agent drafts the itinerary and approval note. The reviewer agent checks the draft against the travel policy. They share a trip record — the shared environment in the diagram — and message each other when they need something. No single agent needs to know everything; each is good at one part.
:::

## 1.1 The Core Elements

| Element | Meaning | Example |
|---|---|---|
| Agent | An autonomous unit with a role, instructions, tools and its own context | Research agent with search tools |
| Environment | What agents act on and observe | The trip record, booking systems |
| Interaction | How agents affect each other | Messages, shared state, hand-offs |
| Organisation | Who does what and who decides | Roles, a coordinator, rules |
| Goal | What the system as a whole must achieve | A policy-compliant itinerary within 30 minutes |

## 1.2 What Agents Share and What They Keep

Each agent has a private context — its instructions, its tools, the messages it has seen. This separation is a strength: each agent can focus on its own work without being distracted. But agents must also share enough to work together: the goal, the relevant facts, and the results of each other's work. Deciding what is shared and what stays private is one of the central design choices in any multi-agent system.

| Private to each agent | Shared across agents |
|---|---|
| Its system prompt and role | The overall goal |
| Its tools and credentials | Key facts and decisions |
| Its detailed working notes | Results and artefacts |
| Its own reasoning steps | Status: who is doing what |

## 1.3 How Agents Interact

- Direct messages: one agent sends another a request or a result.
- Hand-offs: one agent passes control of the task to another.
- Shared state: agents read and write a common record or board.
- Tool-like calls: one agent calls another as if it were a tool and waits for the answer.

**💻 The Minimal Pieces of a Multi-Agent System**

\`\`\`python
from dataclasses import dataclass, field

@dataclass
class Agent:
    name: str
    role: str                    # what it is responsible for
    tools: list = field(default_factory=list)
    context: list = field(default_factory=list)   # private message history

@dataclass
class Environment:
    goal: str
    shared: dict = field(default_factory=dict)    # facts, results, status

def step(agent: Agent, env: Environment, message: str) -> str:
    agent.context.append({"role": "user", "content": message})
    reply = run_llm(agent.role, agent.context, agent.tools, env.shared)
    agent.context.append({"role": "assistant", "content": reply})
    return reply
\`\`\`

:::note
**Note to Remember**
A multi-agent system is defined by separation, not by the number of model calls. A single agent calling a model many times is still one agent. Two agents begin to exist when there are two separate contexts, roles or decision-makers.
:::

## 1.4 Why Use Multiple Agents?

| Benefit | How it arises |
|---|---|
| Focus | Each agent has a short, specific prompt and a small tool set |
| Parallelism | Independent parts of the work run at the same time |
| Larger total context | Each agent has its own context window |
| Modularity | Agents can be built, tested and replaced separately |
| Diverse perspectives | Different agents can check and challenge each other |

:::mistake
**Common Pitfall**
Building a multi-agent system because it sounds advanced. If one agent with good tools can do the job, adding agents only adds cost, latency and coordination failures.
:::

:::insight
**Real-World Case Study — The Society of Mind**
In 1986, the MIT computer scientist Marvin Minsky published 'The Society of Mind', arguing that intelligence could emerge from many simple, specialised processes — which he called agents — interacting with each other, none of which was intelligent on its own. Minsky described how agents could be organised into agencies, how they could compete and cooperate, and how conflicts between them might be resolved. The book was not about software engineering, but it gave the field one of its founding metaphors: capability arising from the organisation of many focused parts rather than from a single all-knowing mind.
:::

## Common Misconceptions

**✗ Misconception:** More agents means more intelligence.
**✓ Reality:** Capability comes from good organisation; badly organised agents perform worse than one.
**✗ Misconception:** Agents in a system should share everything.
**✓ Reality:** Private context keeps agents focused; share only what others need.
**✗ Misconception:** A multi-agent system needs special frameworks.
**✓ Reality:** The essentials are separate roles, contexts and a way to interact.

## Topic Summary

- A multi-agent system is several autonomous agents working in a shared environment.
- Each agent has its own role, instructions, tools and private context.
- Agents interact through messages, hand-offs, shared state or tool-like calls.
- Benefits include focus, parallelism, larger total context and modularity.
- Every agent added brings coordination cost; add agents only for a clear reason.`,

2: `# TOPIC 2: Single Agent vs Multi-Agent

Should a task be handled by one capable agent or a team of agents? The answer depends on the shape of the task. A single agent keeps everything in one place and makes consistent decisions. A team can work in parallel and specialise, but must share information and coordinate — and can make conflicting decisions if it does not.
This topic compares the two approaches and gives practical tests for choosing between them.

:::definition
**Single-Agent vs. Multi-Agent Design**
The single-agent versus multi-agent choice is the architectural decision between one agent with a single continuous context handling all parts of a task, and multiple agents with separate contexts dividing the task, trading simplicity and decision consistency against parallelism, specialisation and scale.
:::

:::insight
**Why This Matters**
This is often the first architectural decision in an agent project, and it is easy to get wrong in both directions. Too few agents and the context overflows or quality drops; too many and the system becomes slow, expensive and inconsistent.
:::

![Figure 2.1 — One agent with one context and all tools, compared with an orchestrator and several focused agents.](/agentic_multi_agent_systems_images/image_2.png)

**Figure 2.1** — One agent with one context and all tools, compared with an orchestrator and several focused agents.

:::scenario
**Example — Two Designs for Contract Review**
A Mumbai law firm tried both designs for reviewing supplier contracts. A single agent read the whole contract and flagged risky clauses; it was consistent but slow on 80-page agreements and sometimes missed clauses late in the document. A multi-agent version split the contract into sections for parallel reviewers and had an orchestrator merge the findings. It was three times faster, but at first two reviewers contradicted each other about the same defined term. Adding a shared glossary of defined terms, created before the split, fixed the contradictions. The firm now uses a single agent for contracts under 20 pages and the team for longer ones.
:::

## 2.1 Side by Side

| Aspect | Single agent | Multi-agent |
|---|---|---|
| Context | One continuous context | Split across agents |
| Decision consistency | High — one decision-maker | Needs coordination |
| Parallelism | None | Independent parts run together |
| Token cost | Lower | Often several times higher |
| Debugging | One trace | Many interacting traces |
| Scale of task | Limited by one context window | Larger in total |

## 2.2 Tests for Choosing

- Can the work be split into parts that do not depend on each other's decisions? Favours multi-agent.
- Does each part need very different instructions, tools or expertise? Favours multi-agent.
- Does the work exceed one context window even after summarising? Favours multi-agent.
- Do the parts make many small decisions that must stay consistent (style, naming, assumptions)? Favours a single agent.
- Is the budget tight or latency critical? Favours a single agent.

:::note
**Note to Remember**
A common middle ground is a single main agent that makes all the decisions and changes, supported by helper agents that only gather information or answer narrow questions. The helpers add focus and parallel reading without splitting decision-making.
:::

## 2.3 Sharing Context Well

The biggest risk in multi-agent designs is that agents act on different assumptions. When a task is split, each agent should receive not just its piece but the decisions that constrain it: the overall goal, agreed definitions, style rules and relevant earlier results. Where parts must fit together, decide the shared interfaces first and split second.

**💻 Giving Sub-Agents the Shared Decisions**

\`\`\`python
def brief_for(section: str, shared: dict) -> str:
    return (
        f"Overall goal: {shared['goal']}\\n"
        f"Defined terms (use exactly): {shared['glossary']}\\n"
        f"Risk levels: {shared['risk_scale']}\\n"
        f"Output format: {shared['output_schema']}\\n\\n"
        f"Your section to review:\\n{section}"
    )

shared = build_shared_decisions(contract)        # made once, before splitting
briefs = [brief_for(s, shared) for s in split_sections(contract)]
\`\`\`

## 2.4 Costs to Budget For

| Cost | Why it grows with more agents |
|---|---|
| Tokens | Each agent reads its own instructions and context |
| Latency of coordination | Hand-offs and merges add steps |
| Engineering effort | More components, interfaces and tests |
| Failure modes | Lost context, conflicts, duplicated work |

:::mistake
**Common Pitfall**
Splitting work that is tightly coupled. If one part's choices constrain another's, separate agents will make incompatible choices. Keep coupled work in one agent or fix the shared decisions before splitting.
:::

:::insight
**Real-World Case Study — A Public Debate on Multi-Agent Design**
In June 2025, within the same week, two companies published opposing views. Cognition, maker of the Devin coding agent, published 'Don't Build Multi-Agents', arguing that splitting a task among agents that do not share full context leads them to make conflicting implicit decisions, and recommending single-threaded agents as the default. Anthropic described its multi-agent research system, in which a lead agent directs parallel subagents and which outperformed a single agent on broad research tasks. In April 2026, Cognition reported it had begun deploying multi-agent setups that worked, in a narrower pattern where several agents contribute intelligence while changes stay single-threaded. Together, the posts illustrate the central trade-off: parallel reading helps, while divided decision-making hurts.
:::

## Common Misconceptions

**✗ Misconception:** Multi-agent systems are always more capable.
**✓ Reality:** They help for parallel, separable work and hurt for tightly coupled work.
**✗ Misconception:** A single agent cannot handle complex tasks.
**✓ Reality:** With good tools and context management, one agent handles many complex tasks well.
**✗ Misconception:** Splitting a task is the hard part.
**✓ Reality:** Keeping the pieces consistent is harder; share decisions before splitting.

## Topic Summary

- Single agents are simpler, cheaper and consistent; teams are parallel and specialised.
- Choose multi-agent designs for separable, diverse or very large work.
- Keep tightly coupled work, with many small shared decisions, in one agent.
- Share goals, definitions and interfaces with every sub-agent.
- A single decision-maker with helper agents is a strong middle ground.`,

3: `# TOPIC 3: Agent Specialization

Specialization means giving each agent a narrow job it can do very well, instead of asking one agent to do everything. A specialist has a short, focused prompt, only the tools it needs and knowledge about its own area. Together, a set of specialists can cover a broad service more reliably than one overloaded generalist.
This topic explains why specialization works, how to decide the boundaries between specialists, and the costs that come with it.

:::definition
**Agent Specialization**
Agent specialization is the design practice of dividing a system's responsibilities among agents that each have a narrowly defined domain or task, with instructions, tools, knowledge and evaluation tailored to that scope, so that each agent performs its part more accurately and can be developed and tested independently.
:::

:::insight
**Why This Matters**
As a single agent's responsibilities grow, its prompt becomes long, its tool list crowded and its behaviour harder to predict. Specialization restores focus — but only if the boundaries are drawn well and something routes work to the right specialist.
:::

![Figure 3.1 — One overloaded generalist split into focused specialists, each with a short prompt, few tools and its own test set.](/agentic_multi_agent_systems_images/image_3.png)

**Figure 3.1** — One overloaded generalist split into focused specialists, each with a short prompt, few tools and its own test set.

:::scenario
**Example — Splitting a Telecom Support Agent**
A Hyderabad broadband provider's support agent had 22 tools and a 6,000-word prompt covering billing, plan changes, outages, router setup, relocation and complaints. It often called billing tools for technical questions. The team split it into three specialists — billing, returns and relocation, and technical support — each with four to six tools and a short prompt, plus a router in front. Wrong tool calls fell by about 70%, and each specialist could now be improved by the team that knew its area best.
:::

## 3.1 Why Specialization Works

| Effect | Reason |
|---|---|
| Better tool choice | Fewer, clearly different tools to choose from |
| Better instruction following | Short prompts with no competing rules |
| Easier evaluation | A focused test set for each specialist |
| Independent improvement | Changing one specialist does not risk the others |
| Right-sized models | Simple specialists can use smaller, cheaper models |

## 3.2 Drawing the Boundaries

- Split along real differences: different tools, data, rules or expertise.
- Keep each specialist's job describable in one sentence.
- Avoid overlaps — two specialists able to answer the same question invites inconsistency.
- Name an owner for every kind of request, including 'none of the above'.
- Start with two or three specialists and split further only when evidence shows a need.

**💻 Specialists Defined as Data**

\`\`\`python
SPECIALISTS = {
    "billing": {
        "description": "Bills, payments, refunds of charges, plan prices.",
        "tools": [get_bill, get_payments, raise_refund_request],
        "prompt": "prompts/billing.md",
    },
    "technical": {
        "description": "Slow internet, outages, router and Wi-Fi setup.",
        "tools": [line_test, outage_lookup, reset_router, book_technician],
        "prompt": "prompts/technical.md",
    },
    "moves": {
        "description": "Relocation, new connections, plan changes, cancellations.",
        "tools": [check_feasibility, schedule_move, change_plan],
        "prompt": "prompts/moves.md",
    },
}
\`\`\`

:::note
**Note to Remember**
The description of each specialist is what routers and coordinators use to choose between them. Write descriptions that make the boundary obvious, including examples of what belongs elsewhere.
:::

## 3.3 The Costs of Specialization

| Cost | Mitigation |
|---|---|
| Something must route requests | A router or coordinator with a fallback |
| Questions that span specialists | A coordinator that can involve several specialists |
| More components to maintain | Shared libraries for common tools and prompts |
| Inconsistent tone or policy | Shared style and policy instructions for all specialists |

:::mistake
**Common Pitfall**
Splitting too finely. Twenty tiny specialists make routing hard and conversations bounce between agents. Each split should solve a measured problem.
:::

:::insight
**Real-World Case Study — The Pin Factory**
In 'The Wealth of Nations' (1776), Adam Smith described a small pin factory where making a pin was divided into about eighteen distinct operations — drawing the wire, straightening it, cutting it, pointing it and so on — each done by a specialised worker. He reported that ten workers organised this way could make about 48,000 pins a day, whereas each working alone might make perhaps twenty. Smith attributed the gain to increased skill, time saved in switching between tasks, and the use of specialised tools. The same three effects — focus, less switching and purpose-built tools — explain why specialised agents outperform an overloaded generalist, and why the division must be organised well to work.
:::

## Common Misconceptions

**✗ Misconception:** Each specialist should be a different model.
**✓ Reality:** Specialization mostly comes from prompts, tools and knowledge.
**✗ Misconception:** More specialists always improve accuracy.
**✓ Reality:** Excessive splitting makes routing and coordination the new bottleneck.
**✗ Misconception:** Specialists can work without any coordination.
**✓ Reality:** Something must route requests and handle cross-specialist questions.

## Topic Summary

- Specialists have narrow scopes, short prompts, few tools and their own tests.
- Specialization improves tool choice, instruction following and evaluation.
- Split along real differences in tools, data, rules or expertise.
- Clear descriptions let routers and coordinators choose the right specialist.
- Budget for routing and coordination, and avoid splitting too finely.`,

4: `# TOPIC 4: Agent Roles

In a team of agents, a role says what an agent is responsible for, what it is allowed to do and what it must hand back. Roles make a multi-agent system understandable: anyone reading the design can see who plans, who executes, who checks and who decides.
This topic describes the common roles in multi-agent systems, how to define a role precisely, and how roles combine into standard team shapes.

:::definition
**Agent Role**
An agent role is a defined position within a multi-agent system that specifies an agent's responsibilities, authority (the actions and decisions it may take), inputs, required outputs and relationships to other roles, independent of which particular agent or model fills it.
:::

:::insight
**Why This Matters**
Without clear roles, agents duplicate work, overstep their authority or leave gaps — two agents both decide what to do next, or no one checks the output. Explicit roles prevent these failures and make the system easier to change.
:::

![Figure 4.1 — Six common roles: orchestrator, planner, worker, critic, router and human proxy.](/agentic_multi_agent_systems_images/image_4.png)

**Figure 4.1** — Six common roles: orchestrator, planner, worker, critic, router and human proxy.

:::scenario
**Example — Roles in a Content Team**
A Kolkata publishing company produces product guides with four roles. The orchestrator owns the deadline and decides when a guide is finished. The planner turns each brief into a chapter outline. Worker agents write the chapters. The critic checks each chapter against a style and accuracy checklist and returns it with specific fixes. A human editor acts as the final approver. When the company later swapped the model behind the critic, nothing else changed — the role's inputs and outputs stayed the same.
:::

## 4.1 Common Roles

| Role | Responsible for | Typically may |
|---|---|---|
| Orchestrator | The overall goal and completion | Assign work; decide next steps; finish |
| Planner | Breaking goals into steps | Propose plans; not execute them |
| Worker | Executing one kind of task | Use its own tools; report results |
| Critic / reviewer | Checking quality against criteria | Approve or return work with fixes |
| Router | Directing requests to the right agent | Classify and hand off |
| Human proxy | Bringing a person into the loop | Request approval or input |

## 4.2 Defining a Role Precisely

**💻 A Role Specification**

\`\`\`python
CRITIC_ROLE = {
    "name": "critic",
    "responsibility": "Check each chapter against the style guide and fact sheet.",
    "inputs": ["chapter_text", "style_guide", "fact_sheet"],
    "outputs": {"verdict": "approve | revise", "fixes": "list of specific changes"},
    "may": ["read chapters", "return chapters with fixes"],
    "may_not": ["rewrite chapters", "publish", "change the outline"],
    "escalate_when": "the same chapter fails three times",
}
\`\`\`

:::note
**Note to Remember**
The 'may not' list matters as much as the 'may' list. Most role confusion comes from agents doing reasonable-sounding things outside their role, such as a critic quietly rewriting the text it was asked to review.
:::

## 4.3 Standard Team Shapes

| Team shape | Roles | Good for |
|---|---|---|
| Orchestrator + workers | One orchestrator, several workers | Varied tasks with a clear owner |
| Planner + executors | Planner, executors, optional monitor | Multi-step tasks with dependencies |
| Maker + checker | Worker and critic | Quality-sensitive outputs |
| Router + specialists | Router, specialist agents | Many request types |
| Assembly line | A worker per stage | Fixed, repeatable processes |

## 4.4 Roles and Authority

- Give exactly one role the authority to declare the task finished.
- Separate the role that does work from the role that approves it.
- Keep irreversible actions with roles that include human approval.
- Record which role made each decision, for audit.

:::mistake
**Common Pitfall**
Letting roles blur over time. As prompts are edited, workers start planning and critics start rewriting. Review role specifications regularly and test that agents stay within them.
:::

:::insight
**Real-World Case Study — MetaGPT**
In August 2023, researchers published MetaGPT (Hong et al.), later presented at ICLR 2024, a multi-agent framework modelled on a software company's standard operating procedures. Agents took defined roles — product manager, architect, project manager, engineer and QA engineer — and each role produced a specific structured document, such as requirements, a system design or test results, rather than simply chatting. The authors reported that encoding roles and their required outputs reduced the errors that arise when loosely defined agents talk freely, and improved results on code-generation benchmarks compared with earlier chat-based multi-agent approaches.
:::

## Common Misconceptions

**✗ Misconception:** Roles are just names in the prompt.
**✓ Reality:** A role defines responsibilities, authority, inputs and outputs.
**✗ Misconception:** One agent cannot hold more than one role.
**✓ Reality:** It can, but separating doing from checking is usually worth it.
**✗ Misconception:** Roles are fixed forever.
**✓ Reality:** Roles can be refined, but changes should be deliberate and tested.

## Topic Summary

- Roles define responsibilities, authority, inputs and outputs.
- Common roles: orchestrator, planner, worker, critic, router and human proxy.
- 'May not' lists prevent agents from drifting outside their roles.
- Standard team shapes combine roles for different kinds of work.
- Separate doing from approving, and give one role authority to finish.`,

5: `# TOPIC 5: Agent Communication

Agents in a team need to tell each other things: 'please do this', 'here is the result', 'I could not finish because…'. How they communicate — the format of messages, what each message means and who receives it — decides whether the team works smoothly or loses information in transit.
This topic covers message structure, message intents, communication channels, and practices that keep communication clear and efficient.

:::definition
**Agent Communication**
Agent communication is the exchange of information between agents through defined channels and message formats that specify the sender, recipient, intent (such as request, inform or propose), content and conversational context, enabling agents to coordinate actions and share results reliably.
:::

:::insight
**Why This Matters**
Loose, free-text communication between agents causes the same problems as vague emails between colleagues: misunderstood requests, missing details and unclear follow-ups. Structured communication makes intent explicit, keeps conversations traceable and lets code check messages before acting on them.
:::

![Figure 5.1 — A structured agent message and the common intents it can carry.](/agentic_multi_agent_systems_images/image_5.png)

**Figure 5.1** — A structured agent message and the common intents it can carry.

:::scenario
**Example — Fixing a Silent Failure**
In a Jaipur jewellery exporter's order system, the pricing agent sometimes could not fetch the day's gold rate. It replied to the quote agent with a friendly sentence explaining the problem, which the quote agent treated as the price and passed on. Introducing structured messages with an explicit intent field — \`inform\` for results, \`failure\` for problems — fixed the issue: the quote agent now checks the intent and, on \`failure\`, waits and retries instead of quoting.
:::

## 5.1 Message Structure

**💻 A Structured Message**

\`\`\`python
from dataclasses import dataclass, field
from datetime import datetime
from typing import Literal, Any
import uuid

Intent = Literal["request", "inform", "propose", "accept", "reject", "query", "failure"]

@dataclass
class AgentMessage:
    sender: str
    receiver: str                     # an agent name, or "broadcast"
    intent: Intent
    content: Any                      # structured where possible
    conversation_id: str
    reply_to: str | None = None
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    sent_at: str = field(default_factory=lambda: datetime.utcnow().isoformat())
\`\`\`

## 5.2 Intents

| Intent | Meaning | Expected response |
|---|---|---|
| \`request\` | Please perform an action | \`inform\` (result) or \`failure\` |
| \`inform\` | Here is a result or fact | None required |
| \`propose\` | I suggest this plan or value | \`accept\` or \`reject\` |
| \`query\` | Please tell me something | \`inform\` |
| \`failure\` | I could not do what was asked, and why | Retry, re-plan or escalate |

## 5.3 Channels

| Channel | How it works | Use for |
|---|---|---|
| Direct message | One agent to one agent | Requests and results |
| Broadcast | One agent to all | Announcements, status changes |
| Shared board | Agents write to a common store | Facts and results many agents need |
| Hand-off | Control passes to another agent with context | Changing who owns the task |

:::note
**Note to Remember**
Send structured content — JSON with defined fields — whenever the receiver is an agent rather than a person. Free text is for the parts that need language, such as explanations; the fields the receiver acts on should be machine-readable.
:::

## 5.4 Practices for Clear Communication

- Every request states what is wanted, in what format, and by when.
- Every reply references the message it answers.
- Failures are reported explicitly with a reason, never disguised as results.
- Messages carry references to large artefacts rather than the artefacts themselves.
- All messages are logged with their conversation ID for tracing.

:::mistake
**Common Pitfall**
Passing long free-text summaries between agents as the only record. Each summary loses details, and after a few hand-offs important facts disappear. Pass structured results and references to the full data.
:::

:::insight
**Real-World Case Study — FIPA Agent Communication Language**
In 1996, the Foundation for Intelligent Physical Agents (FIPA) was formed to create standards for software agents. Its Agent Communication Language, standardised by 2002, defined messages as 'communicative acts' — around twenty performatives such as inform, request, propose, accept-proposal and refuse — each with precise meaning, together with standard fields for sender, receiver, content, conversation identifier and reply-by time. FIPA became an IEEE standards committee in 2005. Although designed long before language models, its central idea — that agents communicate best with explicit intents and structured envelopes around the content — reappears in today's agent protocols.
:::

## Common Misconceptions

**✗ Misconception:** Agents can simply chat in natural language.
**✓ Reality:** Free text works for content but intents and key fields should be structured.
**✗ Misconception:** A failure message is unnecessary if the agent explains in text.
**✓ Reality:** Explicit failure intents stop problems being mistaken for results.
**✗ Misconception:** More communication means better coordination.
**✓ Reality:** Excess messages add cost and noise; send what the receiver needs.

## Topic Summary

- Agents communicate through messages with a sender, receiver, intent and content.
- Explicit intents — request, inform, propose, query, failure — remove guesswork.
- Channels include direct messages, broadcasts, shared boards and hand-offs.
- Keep acted-on fields structured and pass references to large data.
- Report failures explicitly and log every message for tracing.`,

6: `# TOPIC 6: Multi-Agent Architecture

The architecture of a multi-agent system is the overall shape of the team: who talks to whom, who decides, and how work flows. A few basic shapes cover most systems — a central coordinator, layers of coordinators, peers that talk directly, or a fixed pipeline — and real systems combine them.
This topic describes the four basic architectures, their strengths and weaknesses, how to combine them, and how to choose.

:::definition
**Multi-Agent Architecture**
A multi-agent architecture is the structural organisation of a multi-agent system — the topology of communication between agents, the distribution of control and decision-making authority, and the patterns of task flow — commonly centralised, hierarchical, decentralised or pipeline, or combinations of these.
:::

:::insight
**Why This Matters**
The architecture determines how the system scales, where it fails and how hard it is to debug. Choosing it early and deliberately avoids redesigns later, when many agents and integrations already depend on it.
:::

![Figure 6.1 — The four basic multi-agent architectures: centralised, hierarchical, decentralised and pipeline.](/agentic_multi_agent_systems_images/image_6.png)

**Figure 6.1** — The four basic multi-agent architectures: centralised, hierarchical, decentralised and pipeline.

:::scenario
**Example — One Company, Three Architectures**
A Chennai logistics company uses different shapes for different jobs. Customer queries go to a centralised design: one coordinator calls tracking, billing and claims agents. Month-end reconciliation uses a hierarchy: a manager with finance and operations teams. Shipment documentation uses a pipeline: extract, validate, generate, file. The company tried a decentralised design for route planning, with regional agents negotiating directly, but moved back to a coordinator because the negotiations were hard to predict and explain to managers.
:::

## 6.1 The Four Basic Shapes

| Architecture | Control | Strengths | Weaknesses |
|---|---|---|---|
| Centralised | One coordinator | Simple to reason about and control | Coordinator is a bottleneck and single point of failure |
| Hierarchical | Layers of coordinators | Scales to many agents | More latency; information lost between layers |
| Decentralised | Peers negotiate | Flexible, no single bottleneck | Hard to predict, debug and explain |
| Pipeline | Fixed sequence | Easy to test and monitor | Cannot adapt the order of work |

## 6.2 Hand-offs Between Agents

In many modern frameworks, agents transfer control to each other with hand-offs: an agent decides that another agent is better placed to continue, and passes the conversation to it. Hand-offs allow decentralised flows without a coordinator, but they need rules — which agent may hand off to which, and what context goes with the hand-off.

**💻 Hand-offs with Command**

\`\`\`python
from typing import Literal
from langgraph.graph import MessagesState
from langgraph.types import Command

def triage_agent(state: MessagesState) -> Command[
        Literal["billing_agent", "tech_agent", "__end__"]]:
    decision = triage_llm.with_structured_output(Triage).invoke(state["messages"])
    if decision.target == "none":
        return Command(goto="__end__", update={"messages": [decision.reply]})
    return Command(
        goto=decision.target,                         # hand control over
        update={"messages": [{"role": "assistant",
                              "content": f"Handing off: {decision.reason}"}]},
    )
\`\`\`

:::note
**Note to Remember**
Keep a table of allowed hand-offs. If any agent can hand off to any other, conversations can bounce between agents without progress. Allowed paths, plus a limit on the number of hand-offs, keep flows predictable.
:::

## 6.3 Combining Architectures

- A router at the front, with centralised teams behind it.
- A pipeline whose stages are themselves small centralised teams.
- A hierarchy whose leaf teams are pipelines.
- Peer hand-offs within a team, under a coordinator's overall control.

## 6.4 Choosing an Architecture

| If the work is… | Start with |
|---|---|
| Varied, with one clear owner | Centralised |
| Large, with natural sub-teams | Hierarchical |
| A fixed sequence of stages | Pipeline |
| Many request types, each handled end to end | Router with hand-offs |
| Exploratory, needing negotiation between equals | Decentralised — with strong limits |

:::mistake
**Common Pitfall**
Choosing a decentralised design for a process that needs to be explained. Regulators, managers and auditors need to know who decided what. Prefer designs with clear decision points for business processes.
:::

:::insight
**Real-World Case Study — From Swarm to the Agents SDK**
In October 2024, OpenAI released Swarm, an experimental, educational open-source framework built around two ideas: agents, each with instructions and tools, and hand-offs, in which one agent passes the conversation to another. Its simplicity made the hand-off pattern widely known. In March 2025, OpenAI replaced Swarm with the production-oriented Agents SDK, which kept agents and hand-offs and added guardrails for validating inputs and outputs and tracing for following every step. The progression reflects a common path: a simple architectural idea is adopted quickly, then surrounded with controls and observability for production use.
:::

## Common Misconceptions

**✗ Misconception:** There is one best multi-agent architecture.
**✓ Reality:** Different jobs suit different shapes; real systems combine them.
**✗ Misconception:** Decentralised systems are more advanced and therefore better.
**✓ Reality:** They are flexible but harder to predict, debug and explain.
**✗ Misconception:** Architecture can be decided later.
**✓ Reality:** Changing shape after integrations are built is costly; decide early.

## Topic Summary

- The basic shapes are centralised, hierarchical, decentralised and pipeline.
- Each trades control and predictability against flexibility and scale.
- Hand-offs transfer control between agents and need allowed paths and limits.
- Real systems combine shapes, such as a router in front of centralised teams.
- Choose by the shape of the work and the need to explain decisions.`,

7: `# TOPIC 1: Supervisor Architecture

In a supervisor architecture, one agent stays in charge of the whole task. It decides which worker agent should do what, sends it the job, reads the result and decides the next step. Workers never talk to each other and never talk to the user; every result comes back to the supervisor.
This topic covers the two main ways to build a supervisor, how the supervisor keeps track of the task, and how to stop the supervisor becoming a bottleneck.

:::definition
**Supervisor Architecture**
A supervisor architecture is a centralised multi-agent design in which a supervisor agent retains control of a task, delegates sub-tasks to worker agents — either by calling them as tools or by routing control to them and receiving it back — integrates their results, and determines the next action and the final response.
:::

:::insight
**Why This Matters**
The supervisor pattern is the most widely used multi-agent design because it is easy to understand, control and debug: one agent owns the task and every decision can be traced to it. Knowing how to build it well is a core skill.
:::

![Figure 1.1 — The supervisor plans, calls each worker like a tool, reads the results and decides when to give the final answer.](/agentic_multi_agent_systems_images/image_7.png)

**Figure 1.1** — The supervisor plans, calls each worker like a tool, reads the results and decides when to give the final answer.

:::scenario
**Example — A Corporate Trip Planner**
A Gurugram consulting firm's travel assistant uses a supervisor with four workers: flight search, hotel search, visa rules and budget checking. For a request to send three consultants to Singapore for a workshop, the supervisor asks the visa agent about requirements, then asks the flight and hotel agents for options, and finally asks the budget checker whether the combination fits the policy. When the budget checker reports that the hotel is ₹4,000 a night over the limit, the supervisor sends the hotel agent back with the limit before assembling the final plan.
:::

## 1.1 Two Ways to Build a Supervisor

| Style | How it works | Best when |
|---|---|---|
| Agents as tools | Each worker is wrapped as a tool the supervisor calls and waits for | Workers do bounded jobs and return a result |
| Routed control | The supervisor routes control to a worker node, which returns control when done | Workers need several steps or their own state |

**💻 Workers as Tools for a Supervisor**

\`\`\`python
from langchain.agents import create_agent
from langchain_core.tools import tool

flight_agent = create_agent(model="provider:small-model", tools=[search_flights],
                            system_prompt="Find flights. Return 3 options as JSON.")
hotel_agent = create_agent(model="provider:small-model", tools=[search_hotels],
                           system_prompt="Find hotels near the venue. Return 3 options.")

@tool
def ask_flight_agent(request: str) -> str:
    """Find flight options. Include cities, dates, travellers and class."""
    out = flight_agent.invoke({"messages": [{"role": "user", "content": request}]})
    return out["messages"][-1].content

@tool
def ask_hotel_agent(request: str) -> str:
    """Find hotels. Include city, dates, venue address and nightly budget."""
    out = hotel_agent.invoke({"messages": [{"role": "user", "content": request}]})
    return out["messages"][-1].content

supervisor = create_agent(
    model="provider:large-model",
    tools=[ask_flight_agent, ask_hotel_agent, ask_visa_agent, check_budget],
    system_prompt=SUPERVISOR_PROMPT,
)
\`\`\`

:::note
**Note to Remember**
With agents as tools, each worker starts with a fresh context containing only the supervisor's request. This keeps workers focused and cheap, but it means the supervisor must put everything the worker needs into that request.
:::

## 1.2 What the Supervisor Tracks

- The goal and the success criteria.
- The plan: what has been asked of whom, and what remains.
- Results received, and whether each was accepted.
- Constraints discovered along the way (budget limits, policy rules).
- A count of rounds, to detect when the team is going in circles.

## 1.3 Avoiding the Bottleneck

| Problem | Mitigation |
|---|---|
| Supervisor waits for each worker in turn | Call independent workers in parallel |
| Supervisor context grows with every result | Ask workers for compact results; summarise |
| Supervisor model is expensive | Use it only for decisions; workers use cheaper models |
| Too many workers to choose from | Group workers into teams under sub-supervisors |

## 1.4 Quality Controls

- Tell the supervisor what makes a worker result acceptable.
- Let the supervisor return work with a specific reason, a limited number of times.
- Stop after a maximum number of rounds and report what was achieved.
- Log every delegation and result for tracing.

:::mistake
**Common Pitfall**
Supervisors that pass the entire conversation to every worker. Costs multiply and workers get distracted by irrelevant history. Send each worker a focused request with only the context it needs.
:::

:::insight
**Real-World Case Study — AutoGen**
In August 2023, Microsoft Research published AutoGen (Wu et al.), an open-source framework for building applications from multiple conversable agents. One of its patterns was the group chat with a manager: several agents with different roles joined a conversation, and a manager agent selected which agent should speak next based on the conversation so far, gathering each contribution before moving on. AutoGen was widely adopted in research and industry and showed how a coordinating agent could turn a set of specialised agents into a working team, while also exposing the costs of long shared conversations that the supervisor must read at every step.
:::

## Common Misconceptions

**✗ Misconception:** The supervisor should do some of the work itself.
**✓ Reality:** Supervisors plan and decide; workers do the work.
**✗ Misconception:** Workers need the whole conversation.
**✓ Reality:** Focused requests make workers better and cheaper.
**✗ Misconception:** A supervisor can coordinate any number of workers.
**✓ Reality:** Beyond a handful, decisions degrade; add sub-supervisors.

## Topic Summary

- A supervisor keeps control, delegates to workers and integrates results.
- Build it with agents as tools, or with routed control that returns to the supervisor.
- The supervisor tracks goal, plan, results, constraints and rounds.
- Avoid bottlenecks with parallel calls, compact results and cheaper worker models.
- Send focused requests, set acceptance criteria and cap the rounds.`,

8: `# TOPIC 2: Router Architecture

In a router architecture, the first agent looks at a request, decides which agent should handle it, and hands it over completely. Unlike a supervisor, the router does not stay in charge: the chosen agent owns the conversation from then on and replies to the user directly.
This topic explains how router architectures work, how they differ from supervisors, how to handle requests that change topic, and how to route safely.

:::definition
**Router Architecture**
A router architecture is a multi-agent design in which a routing component classifies each incoming request and transfers ownership of it to a single downstream agent or team, which then handles the interaction to completion, with the router not involved in subsequent steps unless the request is handed back.
:::

:::insight
**Why This Matters**
Many services receive requests of distinct types that can each be handled end to end by one specialist. Routing is cheaper and faster than supervision because only one agent works on each request after the handover — but routing mistakes send users to the wrong specialist.
:::

![Figure 2.1 — The router classifies a message once and hands it to one agent, which then talks with the customer directly.](/agentic_multi_agent_systems_images/image_8.png)

**Figure 2.1** — The router classifies a message once and hands it to one agent, which then talks with the customer directly.

:::scenario
**Example — Routing a Retail Bank's Chat**
A Kochi co-operative bank's chat assistant routes each new conversation to one of four destinations: an orders agent for chequebook and card delivery, a returns-and-refunds agent for charge reversals, a payments agent for UPI and transfer problems, and a human team for complaints or anything unclear. Once routed, the specialist handles the whole conversation. If the customer changes topic — from a failed UPI payment to a chequebook request — the payments agent hands the conversation back to the router rather than trying to answer outside its area.
:::

## 2.1 Router vs. Supervisor

| Aspect | Router | Supervisor |
|---|---|---|
| After delegation | Hands over completely | Gets results back and decides next |
| Who replies to the user | The chosen agent | The supervisor |
| Agents involved per request | Usually one | Several |
| Cost and latency | Lower | Higher |
| Best for | Distinct, self-contained request types | Tasks needing several specialists |

## 2.2 Building the Hand-off

**💻 A Router That Hands Off**

\`\`\`python
from typing import Literal
from pydantic import BaseModel
from langgraph.graph import StateGraph, MessagesState, START
from langgraph.types import Command

class Route(BaseModel):
    target: Literal["orders", "refunds", "payments", "human"]
    confidence: float

def router(state: MessagesState) -> Command[
        Literal["orders", "refunds", "payments", "human"]]:
    r = router_llm.with_structured_output(Route).invoke(state["messages"][-3:])
    target = r.target if r.confidence >= 0.75 else "human"
    return Command(goto=target)

builder = StateGraph(MessagesState)
builder.add_node("router", router)
for name, agent in {"orders": orders_agent, "refunds": refunds_agent,
                    "payments": payments_agent, "human": human_queue}.items():
    builder.add_node(name, agent)        # each agent answers the user itself
builder.add_edge(START, "router")
graph = builder.compile(checkpointer=checkpointer)
\`\`\`

:::note
**Note to Remember**
With a checkpointer, later messages in the same conversation can go straight to the agent that already owns it, instead of being routed again. Store the current owner in state and route only new conversations or hand-backs.
:::

## 2.3 Handling Topic Changes

- Let each specialist recognise out-of-scope requests and hand back to the router.
- Pass a short summary of the conversation with every hand-off, so the next agent does not ask the customer to repeat themselves.
- Limit hand-backs per conversation; after the limit, route to a person.
- Log every hand-off with its reason.

## 2.4 Routing Safely

| Risk | Safeguard |
|---|---|
| Low-confidence classification | Confidence threshold with a safe default |
| Sensitive topics sent to automated agents | Rules that force human routing for complaints or fraud |
| Bouncing between agents | Maximum hand-offs per conversation |
| Specialists answering outside scope | Scope checks and hand-back instructions |

:::mistake
**Common Pitfall**
Treating the router as a one-time decision. Customers change topics mid-conversation. Without hand-back, a specialist either answers badly outside its area or leaves the customer stuck.
:::

:::insight
**Real-World Case Study — Mixture of Experts**
In 2017, Google researchers led by Noam Shazeer published 'Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer'. Inside a single neural network, a small gating network looked at each input and routed it to a few of thousands of 'expert' sub-networks, leaving the rest idle. This let the model grow to 137 billion parameters while using only a small fraction of them for each input. Although it operates inside one model rather than between agents, the idea is the same as a router architecture: a cheap routing decision sends each input to a small number of specialists, so capacity grows without every request paying for all of it.
:::

## Common Misconceptions

**✗ Misconception:** A router is just a small supervisor.
**✓ Reality:** A router hands over and steps away; a supervisor keeps control.
**✗ Misconception:** Once routed, a conversation stays with that agent.
**✓ Reality:** Topic changes need hand-backs to the router.
**✗ Misconception:** Routing accuracy is all that matters.
**✓ Reality:** Safe defaults for uncertain and sensitive cases matter as much.

## Topic Summary

- A router classifies a request and hands it to one agent completely.
- It is cheaper and faster than supervision for self-contained request types.
- Store the conversation's owner so follow-up messages go straight to it.
- Specialists hand back out-of-scope requests with a short summary.
- Use confidence thresholds, sensitive-topic rules and hand-off limits.`,

9: `# TOPIC 3: Specialized Agents

Some decisions benefit from several expert views at once. Instead of one agent considering every angle, a team of specialised agents each examines the same case from its own perspective — income, fraud, policy, risk — and an aggregator combines their findings into a decision. This is how many organisations make important decisions with people, and the same pattern works with agents.
This topic covers the specialist-panel pattern, how to define each specialist's lens, how to aggregate findings, and how to keep the panel efficient.

:::definition
**Specialized Agent Panel**
A specialized agent panel is a multi-agent design in which several agents, each configured for a distinct domain or evaluative perspective, examine the same case or artefact in parallel or in sequence, producing structured findings that an aggregator combines — using rules, weighting or judgement — into a single decision or output.
:::

:::insight
**Why This Matters**
A single agent asked to consider many perspectives tends to focus on some and neglect others. Separate specialists guarantee that each perspective is examined thoroughly, and their structured findings make the final decision explainable.
:::

![Figure 3.1 — Four specialists examine the same loan application; an aggregator weighs their findings and sends any red flag to a person.](/agentic_multi_agent_systems_images/image_9.png)

**Figure 3.1** — Four specialists examine the same loan application; an aggregator weighs their findings and sends any red flag to a person.

:::scenario
**Example — Small-Business Loans at a Pune NBFC**
A lender runs each small-business loan application past four specialist agents. The income verifier compares bank statements with declared turnover. The fraud checker looks for tampered documents and linked accounts. The policy checker tests the application against lending rules. The risk scorer computes a score from bureau and financial data. Each returns a structured finding with evidence. The aggregator approves clean applications under ₹10 lakh and refers everything else — including any application with even one red flag — to an underwriter, with the four findings attached.
:::

## 3.1 Defining Each Lens

| Specialist | Examines | Returns |
|---|---|---|
| Income verifier | Declared vs. actual income | Match level, discrepancies, evidence |
| Fraud checker | Document integrity, identity links | Flags with confidence and evidence |
| Policy checker | Eligibility rules | Rules passed or failed, with references |
| Risk scorer | Repayment likelihood | Score, main factors |

## 3.2 Running the Panel

**💻 A Parallel Panel with an Aggregator**

\`\`\`python
import operator
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END

class Case(TypedDict):
    application: dict
    findings: Annotated[list, operator.add]
    decision: str

def make_specialist(name, agent):
    def run(state: Case):
        f = agent.invoke(state["application"])            # structured Finding
        return {"findings": [{"specialist": name, **f.model_dump()}]}
    return run

def aggregate(state: Case):
    flags = [f for f in state["findings"] if f["red_flag"]]
    amount = state["application"]["amount_inr"]
    return {"decision": "approve" if not flags and amount <= 1_000_000 else "refer"}

g = StateGraph(Case)
for name, agent in SPECIALISTS.items():
    g.add_node(name, make_specialist(name, agent))
    g.add_edge(START, name)                                # all run in parallel
g.add_node("aggregate", aggregate)
g.add_edge(list(SPECIALISTS), "aggregate")                 # wait for all
g.add_edge("aggregate", END)
panel = g.compile()
\`\`\`

## 3.3 Aggregation Methods

| Method | How it works | Use when |
|---|---|---|
| Rules | Any red flag refers; all clear approves | Safety and compliance matter most |
| Weighted score | Combine specialist scores with weights | Findings are comparable and calibrated |
| Judge agent | An agent weighs the findings and explains | Findings need interpretation |
| Human decision | A person decides with the findings attached | High value or ambiguous cases |

:::note
**Note to Remember**
Keep aggregation as simple and explainable as possible. A rule such as 'any red flag goes to a person' is easy to audit; a model that weighs findings in unexplained ways is not.
:::

## 3.4 Keeping the Panel Efficient

- Run specialists in parallel when they do not depend on each other.
- Stop early when a decisive red flag appears, if later checks cannot change the outcome.
- Use cheaper models for specialists whose checks are simple.
- Measure each specialist's contribution; remove ones that never change decisions.

:::mistake
**Common Pitfall**
Specialists with overlapping lenses. If two agents both judge 'risk' in different ways, their findings conflict and the aggregator cannot tell which to trust. Give each specialist a distinct question.
:::

:::insight
**Real-World Case Study — A Virtual Diagnostic Panel**
In June 2025, Microsoft AI published research on the MAI Diagnostic Orchestrator (MAI-DxO), which turned language models into a virtual panel of clinicians with distinct roles — one maintaining a list of likely diagnoses, one choosing tests, one challenging the prevailing hypothesis, one watching costs and one checking for errors. On 304 complex case records from the New England Journal of Medicine, presented step by step, the best configuration correctly diagnosed 85.5% of cases, while 21 practising physicians working without colleagues or references averaged 20% on the same cases. Microsoft stressed that the system was a research result needing further validation before clinical use; the design shows how distinct specialist roles can improve a joint decision.
:::

## Common Misconceptions

**✗ Misconception:** One strong agent can consider all perspectives equally well.
**✓ Reality:** Separate specialists examine each perspective more thoroughly.
**✗ Misconception:** More specialists always improve decisions.
**✓ Reality:** Overlapping or low-value specialists add cost and confusion.
**✗ Misconception:** The aggregator should be the most complex part.
**✓ Reality:** Simple, explainable aggregation is usually best.

## Topic Summary

- A specialist panel examines one case from several distinct perspectives.
- Each specialist has a clear lens and returns structured findings with evidence.
- Specialists can run in parallel, with an aggregator waiting for all.
- Aggregate by rules, weights, a judge agent or a person — prefer explainable methods.
- Keep lenses distinct and remove specialists that never change decisions.`,

10: `# TOPIC 4: Task Delegation

Delegation is how one agent gets another to do part of the work. Good delegation, between agents as between people, is a small contract: what exactly needs doing, with what inputs, in what form the result should come back, by when, and how everyone will know it was done right.
This topic covers how to write a delegation brief, how to choose whom to delegate to, how to check delegated work, and how to handle refusals and failures.

:::definition
**Task Delegation**
Task delegation is the assignment of a well-defined sub-task by one agent (the delegator) to another (the delegatee), specified by a brief that includes the objective, inputs, expected output format, constraints, deadline or budget, and acceptance criteria, followed by verification of the returned result against those criteria.
:::

:::insight
**Why This Matters**
Vague delegation is the most common cause of poor multi-agent results. The delegatee does not see what the delegator knows, so anything not written in the brief is missing. Clear briefs and acceptance checks turn delegation from a gamble into a reliable step.
:::

![Figure 4.1 — A delegation brief works like a contract; the result is checked against the acceptance criteria and returned with the specific gap if it falls short.](/agentic_multi_agent_systems_images/image_10.png)

**Figure 4.1** — A delegation brief works like a contract; the result is checked against the acceptance criteria and returned with the specific gap if it falls short.

:::scenario
**Example — Tender Comparison at a Construction Firm**
A Chennai construction company's procurement agent delegates bid summaries to a document agent. Its first briefs said only 'summarise the bids', and it got back paragraphs of text in different formats. The revised brief specifies the three bid IDs, a JSON table with vendor, price in INR including GST, delivery weeks and exceptions, a ten-minute limit, and an acceptance rule that all three rows must be present with prices in rupees. When a bid quoted in US dollars came back unconverted, the check caught it and returned it with the specific instruction to convert.
:::

## 4.1 Writing a Delegation Brief

| Part | Example |
|---|---|
| Objective | Summarise the commercial terms of three bids |
| Inputs | \`bid_ids\`: B-114, B-117, B-121 |
| Output format | JSON table: \`vendor\`, \`price_inr_incl_gst\`, \`delivery_weeks\`, \`exceptions\` |
| Constraints | Use only the bid documents; do not contact vendors |
| Deadline or budget | 10 minutes; 20,000 tokens |
| Acceptance criteria | Three rows; all prices in INR; exceptions listed or 'none' |

**💻 Delegation as a Checked Contract**

\`\`\`python
from pydantic import BaseModel, field_validator

class BidRow(BaseModel):
    vendor: str
    price_inr_incl_gst: float
    delivery_weeks: int
    exceptions: str

class BidTable(BaseModel):
    rows: list[BidRow]

    @field_validator("rows")
    @classmethod
    def three_rows(cls, v):
        if len(v) != 3:
            raise ValueError(f"expected 3 rows, got {len(v)}")
        return v

def delegate(brief: str, delegatee, schema=BidTable, attempts=2):
    feedback = ""
    for _ in range(attempts):
        raw = delegatee.invoke(brief + feedback)
        try:
            return schema.model_validate_json(raw)
        except Exception as e:
            feedback = f"\\n\\nYour last result was rejected: {e}. Fix only that."
    raise DelegationFailed(brief)
\`\`\`

## 4.2 Choosing the Delegatee

- Match the task to the agent's declared capabilities and tools.
- Prefer the cheapest agent that meets the quality bar for this kind of task.
- Consider availability and load when several agents could do it.
- Keep a record of past success rates by agent and task type.

## 4.3 Refusals and Failures

| Delegatee response | Delegator action |
|---|---|
| Accepts and succeeds | Check against acceptance criteria; use the result |
| Result fails the check | Return once with the specific gap; then try another route |
| Refuses (outside scope) | Choose another agent or re-plan |
| Reports failure with a reason | Fix the cause, re-plan or escalate |
| No response by the deadline | Cancel, then retry elsewhere or escalate |

:::note
**Note to Remember**
Allow and encourage delegatees to refuse or report failure early. An agent that says 'I cannot read scanned PDFs' in ten seconds is far more useful than one that returns a confident but empty result after ten minutes.
:::

## 4.4 Delegating Across Many Agents

When several agents could take a task, the delegator can announce it and let agents respond with their suitability — their confidence, expected time or cost — and then award it to the best offer. This is useful in large systems where agents' availability and abilities change, and avoids the delegator needing detailed knowledge of every agent.

:::mistake
**Common Pitfall**
Briefs that rely on shared memory the delegatee does not have. 'Summarise the bids we discussed' means nothing to an agent that was not in the discussion. Write every brief as if to a capable stranger.
:::

:::insight
**Real-World Case Study — The Contract Net Protocol**
In 1980, Reid G. Smith published 'The Contract Net Protocol: High-Level Communication and Control in a Distributed Problem Solver' in IEEE Transactions on Computers. In his design, a node with a task acted as a manager: it announced the task to other nodes, which evaluated it against their own abilities and submitted bids; the manager then awarded a contract to the most suitable bidder, which carried out the task and reported the result. Contracts could be further subdivided, forming a dynamic hierarchy. The protocol became one of the most influential ideas in multi-agent systems, and its pattern — announce, bid, award, report — still underlies delegation in agent marketplaces and orchestration systems.
:::

## Common Misconceptions

**✗ Misconception:** A short instruction is enough for another agent.
**✓ Reality:** The delegatee lacks the delegator's context; the brief must be complete.
**✗ Misconception:** Delegated work can be trusted as returned.
**✓ Reality:** Check it against explicit acceptance criteria.
**✗ Misconception:** A refusal is a failure.
**✓ Reality:** Early refusal is valuable information that saves time and cost.

## Topic Summary

- Delegation is a contract: objective, inputs, format, constraints, deadline and acceptance criteria.
- Check every result against the criteria and return it with the specific gap if needed.
- Choose delegatees by capability, cost, availability and track record.
- Encourage early refusals and explicit failure reports.
- Announce-and-bid delegation suits large, changing systems.`,

11: `# TOPIC 5: Agent Collaboration

Collaboration is agents working together on the same piece of work, rather than simply passing separate pieces around. Two agents might refine a design through conversation, or a writer and a reviewer might go back and forth until a document is right. Done well, collaboration produces better work than either agent alone.
This topic covers collaboration protocols, phase-based collaboration, keeping conversations productive, and measuring whether collaboration helps.

:::definition
**Agent Collaboration**
Agent collaboration is the joint production of an output by two or more agents through structured interaction — such as proposal and critique, instructor–assistant dialogue or iterative co-editing — governed by a protocol that defines turns, roles, termination conditions and the artefact each collaboration must produce.
:::

:::insight
**Why This Matters**
Some outputs improve most when different perspectives meet during creation: a design questioned by a reviewer, code tested by a tester, a draft challenged by an editor. But unstructured agent conversations drift, repeat and agree too quickly, so collaboration needs a protocol.
:::

![Figure 5.1 — Agents collaborate in pairs through fixed phases, each phase ending in an artefact that the next phase builds on.](/agentic_multi_agent_systems_images/image_11.png)

**Figure 5.1** — Agents collaborate in pairs through fixed phases, each phase ending in an artefact that the next phase builds on.

:::scenario
**Example — Building an Internal App in Phases**
An Indore FMCG distributor used collaborating agents to build a small stock-reorder app. In the design phase, a product agent and a designer agent agreed on a specification. In the build phase, the designer and a coder agent turned it into code. In the test phase, the coder and a tester agent went back and forth until the tests passed. In the document phase, the coder and a writer produced a user guide. Each pair was limited to ten turns and had to finish with an agreed artefact, so no phase could drift on indefinitely.
:::

## 5.1 Collaboration Protocols

| Protocol | How it works | Output |
|---|---|---|
| Propose–critique | One agent proposes; the other critiques; repeat | A refined proposal |
| Instructor–assistant | One agent directs; the other carries out and reports | A completed step |
| Co-editing | Agents take turns editing a shared draft | A jointly edited document |
| Debate | Agents argue positions; a judge decides | A decision with reasons |

## 5.2 A Two-Agent Collaboration Loop

**💻 Instructor and Assistant with a Turn Limit**

\`\`\`python
def collaborate(task: str, instructor, assistant, max_turns: int = 10) -> str:
    transcript = [f"TASK: {task}"]
    for turn in range(max_turns):
        prompt = "\\n".join(transcript) + "\\nGive the next instruction, or say DONE: <artefact>."
        instruction = instructor.invoke(prompt)
        if instruction.startswith("DONE:"):
            return instruction.removeprefix("DONE:").strip()
        transcript.append(f"INSTRUCTOR: {instruction}")
        recent = "\\n".join(transcript[-6:])
        result = assistant.invoke(recent + "\\nCarry out the instruction.")
        transcript.append(f"ASSISTANT: {result}")
    return finalise_or_escalate(transcript)
\`\`\`

:::note
**Note to Remember**
Give the assistant only the recent turns rather than the whole transcript, and have the instructor maintain the overall direction. This keeps costs under control in long collaborations without losing the thread.
:::

## 5.3 Keeping Collaboration Productive

- Define the artefact each collaboration must produce before it starts.
- Set a turn limit and a clear 'done' signal.
- Give agents different roles or information so their views genuinely differ.
- Require critiques to be specific and actionable.
- Detect repetition and stop conversations that are going in circles.

## 5.4 Does Collaboration Help?

| Measure | Compare against |
|---|---|
| Output quality | The same task done by a single agent |
| Cost in tokens | The single-agent baseline |
| Time to completion | The single-agent baseline |
| Error types caught | Errors a single agent missed |

:::mistake
**Common Pitfall**
Collaboration that ends in polite agreement. Agents built on similar models often accept each other's proposals too readily. Assign a critic role with explicit instructions to find problems, and require evidence for agreement.
:::

:::insight
**Real-World Case Study — ChatDev**
In July 2023, researchers from Tsinghua University and other institutions published ChatDev (Qian et al.), a virtual software company in which agents in roles such as CEO, CTO, programmer, reviewer and tester built software through a 'chat chain'. Development was split into phases — design, coding, testing and documentation — and within each phase two agents in instructor and assistant roles conversed until they reached a solution, which became the input to the next phase. The researchers reported that structuring collaboration into phases and pairs reduced the problems of long, unfocused multi-agent conversations, and introduced a technique in which an agent asks for specific details before answering, to reduce made-up code.
:::

## Common Misconceptions

**✗ Misconception:** Collaboration means letting agents chat freely.
**✓ Reality:** Productive collaboration follows a protocol with roles, turns and an artefact.
**✗ Misconception:** Collaborating agents always catch each other's errors.
**✓ Reality:** Similar agents share blind spots; give them different roles or information.
**✗ Misconception:** Longer collaboration yields better results.
**✓ Reality:** Quality plateaus; turn limits and done signals are essential.

## Topic Summary

- Collaboration is agents jointly producing one output through structured interaction.
- Protocols include propose–critique, instructor–assistant, co-editing and debate.
- Phase-based collaboration ends each phase with an agreed artefact.
- Turn limits, done signals, distinct roles and specific critiques keep it productive.
- Measure quality, cost and time against a single-agent baseline.`,

12: `# TOPIC 6: Shared State

Instead of sending messages back and forth, agents can coordinate through a shared record that all of them can read and update — like a whiteboard in a meeting room. Each agent looks at the board, adds what it knows or has done, and picks up work that others have left.
This topic covers shared-state designs, how to structure the shared record, rules for safe writing, and when shared state works better than messaging.

:::definition
**Shared State**
Shared state in a multi-agent system is a common, structured data store — such as a graph state, database record or blackboard — that multiple agents read from and write to, allowing them to coordinate indirectly through the information it contains, governed by rules on structure, ownership, merging and versioning.
:::

:::insight
**Why This Matters**
When many agents each need the same facts and results, passing messages between every pair becomes a tangle. A well-structured shared record gives every agent the current picture in one place — but without write rules, agents overwrite each other's work.
:::

![Figure 6.1 — Agents coordinate by reading and writing a shared board; write rules prevent them from overwriting each other.](/agentic_multi_agent_systems_images/image_12.png)

**Figure 6.1** — Agents coordinate by reading and writing a shared board; write rules prevent them from overwriting each other.

:::scenario
**Example — A Lost-Parcel Investigation**
When a ShopKart customer in Chennai reports a missing ₹12,400 order, four agents work on a shared case record. The tracking agent writes the order facts. The courier agent adds a hypothesis that the parcel was lost, with a confidence, and later the courier's response that it was marked delivered. The policy agent adds the applicable rule for disputed deliveries. The reply agent reads the whole record and drafts the customer message. No agent needs to message another; each reads the board and contributes its part.
:::

## 6.1 Structuring the Shared Record

| Section | Contains | Write rule |
|---|---|---|
| Facts | Verified information | Append; each fact with source |
| Hypotheses | Possible explanations with confidence | Append; update confidence by owner only |
| Open tasks | Work to be done | Claim before working |
| Results | Outputs of completed tasks | Written by the task owner |
| Decisions | Choices made and by whom | Written only by the decision role |

## 6.2 Shared State in a Graph

**💻 Shared Case State with Merge Rules**

\`\`\`python
import operator
from typing import Annotated, TypedDict

def merge_by_key(old: dict, new: dict) -> dict:
    return {**old, **new}                       # newer value per key wins

class CaseState(TypedDict):
    facts: Annotated[list[dict], operator.add]          # append-only
    hypotheses: Annotated[dict, merge_by_key]           # keyed by hypothesis id
    results: Annotated[dict, merge_by_key]              # keyed by agent name
    decision: str                                       # single writer

def courier_agent(state: CaseState):
    reply = courier_api.status(state["facts"][0]["awb"])
    return {
        "facts": [{"text": f"Courier status: {reply.status}", "source": "courier_api"}],
        "hypotheses": {"H1": {"text": "parcel lost", "confidence": 0.3}},
        "results": {"courier_agent": reply.summary},
    }
\`\`\`

:::note
**Note to Remember**
Reducers are the write rules of shared state. Append-only lists preserve everything each agent contributed; keyed merges let agents update only their own entries; plain keys with a single writer keep decisions unambiguous.
:::

## 6.3 Rules for Safe Writing

- Give every key or section an owner, or an explicit merge rule.
- Prefer appending new entries over editing existing ones.
- Record who wrote each entry and when.
- Keep large content (documents, files) outside the state and store references.
- Version the state so earlier contents can be inspected.

## 6.4 Shared State or Messages?

| Prefer shared state when | Prefer messages when |
|---|---|
| Many agents need the same facts | Information is relevant to one recipient |
| Work is picked up opportunistically | Work is assigned to a specific agent |
| The full picture matters for decisions | Requests need explicit replies |
| You want one inspectable record | Agents run in different systems or organisations |

:::mistake
**Common Pitfall**
A shared state that grows without limit. As agents keep adding, every agent reads an ever larger record and costs climb. Summarise or archive old entries and give each agent a view with only what it needs.
:::

:::insight
**Real-World Case Study — The Hearsay-II Blackboard**
Between 1971 and 1976, researchers at Carnegie Mellon University built Hearsay-II, a speech-understanding system that recognised spoken queries from a vocabulary of about a thousand words. It was organised around a 'blackboard': a shared, structured data store holding hypotheses at several levels, from sound segments to syllables, words and phrases. Independent 'knowledge sources' each watched the blackboard, contributed or revised hypotheses when they could, and a scheduler decided which knowledge source should act next. The blackboard architecture it popularised became a lasting pattern for coordinating specialised components through shared state rather than direct messaging.
:::

## Common Misconceptions

**✗ Misconception:** Shared state removes the need for coordination.
**✓ Reality:** It changes how agents coordinate; write rules and ownership are still essential.
**✗ Misconception:** Agents should see the whole shared record.
**✓ Reality:** Give each agent the view it needs to keep context small.
**✗ Misconception:** Anything can go into shared state.
**✓ Reality:** Store references to large content, not the content itself.

## Topic Summary

- Shared state lets agents coordinate through a common, structured record.
- Structure it into sections such as facts, hypotheses, tasks, results and decisions.
- Reducers and ownership rules stop agents overwriting each other.
- Store references to large content and keep each agent's view focused.
- Choose shared state for common facts; messages for targeted requests.`,

13: `# TOPIC 7: Sequential Agent Workflows

In a sequential agent workflow, agents work like stations on an assembly line. Each agent performs one stage and passes a structured result to the next. The order is fixed, every stage is easy to test, and problems can be traced to the stage where they began.
This topic covers designing stages, the artefacts passed between them, quality gates, and handling failures along the line.

:::definition
**Sequential Agent Workflow**
A sequential agent workflow is a multi-agent workflow in which agents are arranged in a fixed order of stages, each agent receiving the structured output of the previous stage, performing its specialised transformation or check, and passing its output to the next stage, with gates between stages that stop or return defective work.
:::

:::insight
**Why This Matters**
Many business processes are naturally staged: receive, extract, check, draft, review. Assigning each stage to a focused agent makes each one simple and testable, while gates stop an early error from quietly spreading to every later stage.
:::

![Figure 7.1 — Each agent performs one stage and passes a structured artefact on; gates stop bad work travelling downstream.](/agentic_multi_agent_systems_images/image_13.png)

**Figure 7.1** — Each agent performs one stage and passes a structured artefact on; gates stop bad work travelling downstream.

:::scenario
**Example — Insurance Claim Intake**
A Pune insurer processes motor claims through five agents. The intake agent collects the claim form and photos. The extraction agent pulls out policy number, vehicle, date and damage description. The validation agent checks the policy is active and the dates are consistent. The drafting agent prepares an assessment request for the surveyor. The review agent checks the request before it is sent. When a claim fails validation because the accident date is after the policy lapsed, it goes back to the extraction agent once to confirm the date, and then to a claims officer.
:::

## 7.1 Designing Stages

- Each stage has one purpose and one owner agent.
- Each stage's input and output are defined as schemas.
- Stages that must not be skipped (validation, review) are explicit.
- The number of stages is kept small — every stage adds latency and cost.

## 7.2 Artefacts Between Stages

**💻 Typed Hand-offs Between Agents**

\`\`\`python
from pydantic import BaseModel

class ClaimFields(BaseModel):
    policy_no: str
    vehicle_reg: str
    accident_date: str
    damage: str

class ValidatedClaim(ClaimFields):
    policy_active: bool
    issues: list[str]

def extraction_agent(intake: dict) -> ClaimFields:
    return extractor.with_structured_output(ClaimFields).invoke(intake["documents"])

def validation_agent(fields: ClaimFields) -> ValidatedClaim:
    policy = policy_db.get(fields.policy_no)
    issues = check_dates(fields, policy)
    return ValidatedClaim(**fields.model_dump(),
                          policy_active=policy.active, issues=issues)
\`\`\`

:::note
**Note to Remember**
Typed artefacts are the contracts between agents. When a stage's output fails its schema, the problem is caught at the boundary, not three stages later.
:::

## 7.3 Quality Gates

| Gate after | Checks | On failure |
|---|---|---|
| Extraction | All required fields present and well-formed | Re-extract once, then a person |
| Validation | Policy active, dates consistent | Return to extraction once, then a person |
| Review | Request complete and accurate | Return to drafting with specific fixes |

## 7.4 Handling Failures Along the Line

- Record the stage and reason for every failure.
- Allow one return to the previous stage, not endless loops.
- Send persistent failures to a person with the full history.
- Track failure rates per stage; a rising rate shows where to improve.

:::mistake
**Common Pitfall**
Letting later agents repair earlier agents' mistakes silently. If the drafting agent 'fixes' a wrong date, the root cause in extraction is never found. Fail at the gate and fix the stage that caused the problem.
:::

:::insight
**Real-World Case Study — The Moving Assembly Line**
In 1913, the Ford Motor Company introduced a moving assembly line at its Highland Park plant in Michigan. Instead of workers moving around a stationary car, the chassis moved past a sequence of stations, each performing one set of operations with specialised tools. The time to assemble a Model T chassis fell from about twelve and a half hours to about an hour and a half. The design depended on standardised parts and clearly defined stations, so that each station received exactly what it expected. Sequential agent workflows rely on the same conditions: standardised artefacts between stages and a clearly defined job at each station.
:::

## Common Misconceptions

**✗ Misconception:** Sequential workflows are too rigid for agents.
**✓ Reality:** For staged processes, fixed order is a strength that makes testing and tracing easy.
**✗ Misconception:** Later stages can compensate for earlier ones.
**✓ Reality:** Silent repairs hide root causes; gates should stop and return work.
**✗ Misconception:** More stages mean higher quality.
**✓ Reality:** Each stage adds cost and latency; keep only those that add value.

## Topic Summary

- Sequential agent workflows arrange agents as fixed stages.
- Each stage has one purpose and typed input and output artefacts.
- Gates between stages stop defective work from spreading.
- Allow limited returns, then escalate to a person.
- Track failures by stage to find where to improve.`,

14: `# TOPIC 8: Parallel Agent Workflows

When parts of a task do not depend on each other, several agents can work on them at the same time. There are two main reasons to do this: to divide a large job so it finishes sooner, and to have several agents attempt the same task so their answers can be compared or combined.
This topic covers divide-style and diversify-style parallelism, combining results, and the costs and limits of running agents in parallel.

:::definition
**Parallel Agent Workflow**
A parallel agent workflow is a multi-agent workflow in which multiple agents execute concurrently — either on different parts of a task (division) or on the same task from different models, prompts or perspectives (diversification) — with their outputs merged, compared or aggregated at a synchronisation point.
:::

:::insight
**Why This Matters**
Parallelism can turn an hour of sequential agent work into minutes, and diversity can raise quality beyond what any single agent achieves. Both come at a price in tokens and in the effort of combining results well.
:::

![Figure 8.1 — Divide splits the work across agents; diversify gives the same task to several agents and aggregates their answers.](/agentic_multi_agent_systems_images/image_14.png)

**Figure 8.1** — Divide splits the work across agents; diversify gives the same task to several agents and aggregates their answers.

:::scenario
**Example — A National Sales Review**
A consumer-appliance company's monthly sales review used to be written by one agent working through all four regions in turn, taking about 40 minutes. Now four regional agents analyse north, south, east and west at the same time, each with its region's data, and a merge agent combines their sections into one report in about 12 minutes. For the executive summary, three agents built on different models each write a draft, and an aggregator combines the strongest points — an approach reviewers rated clearer than any single draft.
:::

## 8.1 Divide and Diversify

| Style | What runs in parallel | Gain | Combine by |
|---|---|---|---|
| Divide | Different parts of the task | Speed | Merging sections |
| Diversify | The same task, different agents | Quality and robustness | Voting, selection or synthesis |

## 8.2 Diversify with an Aggregator

**💻 Several Proposers and One Aggregator**

\`\`\`python
import asyncio

PROPOSERS = [model_a, model_b, model_c]            # different models or prompts

async def propose(model, question):
    out = await model.ainvoke(question)
    return out.content

async def diversify(question: str) -> str:
    drafts = await asyncio.gather(*[propose(m, question) for m in PROPOSERS])
    numbered = "\\n\\n".join(f"Draft {i+1}:\\n{d}" for i, d in enumerate(drafts))
    final = await aggregator.ainvoke(
        f"Question: {question}\\n\\n{numbered}\\n\\n"
        "Write the best possible answer. Keep what is correct in any draft; "
        "resolve disagreements using the evidence given.")
    return final.content
\`\`\`

:::note
**Note to Remember**
Diversity is what makes the diversify style work. Several copies of the same model with the same prompt often make the same mistakes. Vary the models, the prompts or the information each agent sees.
:::

## 8.3 Combining Results

- Merge divided work into a fixed structure so sections fit together.
- Give every parallel agent the same format and shared definitions.
- For diversified answers, decide in advance: vote, select the best, or synthesise.
- Keep track of which agent contributed what, for tracing.
- Decide what to do if some agents fail or time out: wait, retry or continue without them.

## 8.4 Costs and Limits

| Concern | Mitigation |
|---|---|
| Token cost multiplies | Parallelise only where time or quality gains are worth it |
| Rate limits | Cap concurrency; spread across providers where allowed |
| Slowest agent sets the pace | Timeouts; continue with partial results when acceptable |
| Inconsistent parts | Shared definitions and format for all agents |

:::mistake
**Common Pitfall**
Dividing work that shares hidden dependencies. If the east region's analysis depends on a company-wide price change that the north agent discovered, running them separately misses it. Gather shared facts first, then divide.
:::

:::insight
**Real-World Case Study — Mixture-of-Agents**
In June 2024, researchers from Together AI, Duke University and other institutions published 'Mixture-of-Agents Enhances Large Language Model Capabilities', later presented at ICLR 2025. Several open-source language models answered each prompt in parallel as 'proposers'; in later layers, models read all the previous answers and refined them, and a final aggregator produced one response. Using only open-source models, the approach scored 65.1% on the AlpacaEval 2.0 benchmark, compared with 57.5% for GPT-4o at the time. The authors observed that models tend to write better answers when shown other models' answers — even weaker ones — which is the principle behind diversify-style parallel workflows.
:::

## Common Misconceptions

**✗ Misconception:** Parallel agents are always faster.
**✓ Reality:** Rate limits, slow agents and merging can erase the gain.
**✗ Misconception:** Running the same agent several times gives diversity.
**✓ Reality:** Real diversity needs different models, prompts or information.
**✗ Misconception:** Parallel parts can be combined afterwards however is convenient.
**✓ Reality:** Decide the format and combination method before running them.

## Topic Summary

- Parallel agent workflows divide work for speed or diversify it for quality.
- Divided agents need shared definitions and a fixed output structure.
- Diversified agents need genuinely different models, prompts or information.
- Decide in advance how to merge, vote, select or synthesise results.
- Watch token costs, rate limits, slow agents and hidden dependencies.`,

15: `# TOPIC 1: Hierarchical Multi-Agent Systems

When a system has dozens of agents, a single coordinator cannot manage them all. Hierarchical multi-agent systems organise agents into layers: a top-level orchestrator sets direction, team supervisors coordinate groups of agents, and worker agents do the detailed work. Decisions flow down; results and problems flow up.
This topic covers the layers of a hierarchy, how authority and information move between them, how to handle escalation, and how to keep large hierarchies reliable.

:::definition
**Hierarchical Multi-Agent System**
A hierarchical multi-agent system is a multi-agent system organised into levels of authority — typically strategic, tactical and operational — in which higher-level agents decompose goals and delegate to lower-level supervisors and workers, lower levels report results and escalate exceptions upward, and each level operates within the scope and constraints set by the level above.
:::

:::insight
**Why This Matters**
Hierarchy is how large systems stay manageable: each coordinator handles a small number of direct reports, teams work in parallel, and problems are handled at the lowest level able to resolve them. Poorly designed hierarchies, however, are slow and lose information at every level.
:::

![Figure 1.1 — Strategic, tactical and operational levels; delegation flows down and escalations flow up.](/agentic_multi_agent_systems_images/image_15.png)

**Figure 1.1** — Strategic, tactical and operational levels; delegation flows down and escalations flow up.

:::scenario
**Example — Claims Processing at a General Insurer**
A Mumbai general insurer runs its claims operation as a three-level agent hierarchy. The chief orchestrator receives each claim and decides which teams are needed. The claims team lead coordinates intake, assessment and payout agents; the fraud team lead coordinates pattern-scanning, document-checking and network-lookup agents. When the network-lookup agent finds that a claimant's phone number appears on three other recent claims, it escalates to the fraud lead, which pauses the payout and escalates to the orchestrator, which routes the claim to a human investigator.
:::

## 1.1 The Levels

| Level | Responsibility | Decides | Example agent |
|---|---|---|---|
| Strategic | Overall goal, priorities, cross-team decisions | Which teams to involve; when to stop | Chief orchestrator |
| Tactical | Coordinating a team toward its sub-goal | Which worker does what, in what order | Team leads |
| Operational | Executing specific tasks | How to do its own task | Intake, assessor, payout agents |

## 1.2 Building Levels from Teams

**💻 Teams as Subgraphs under an Orchestrator**

\`\`\`python
from langgraph.graph import StateGraph, START, END

claims_team = build_supervised_team("claims_lead", ["intake", "assessor", "payout"])
fraud_team = build_supervised_team("fraud_lead",
                                   ["pattern_scan", "doc_check", "network_lookup"])

def run_team(team, name):
    def node(state: ClaimState):
        out = team.invoke({"brief": state["briefs"][name], "claim_id": state["claim_id"]})
        return {"team_reports": {name: out["report"]},
                "escalations": out.get("escalations", [])}
    return node

top = StateGraph(ClaimState)
top.add_node("orchestrator", orchestrate)          # writes briefs; reads reports
top.add_node("claims", run_team(claims_team, "claims"))
top.add_node("fraud", run_team(fraud_team, "fraud"))
top.add_edge(START, "orchestrator")
top.add_conditional_edges("orchestrator", pick_teams, ["claims", "fraud", END])
top.add_edge("claims", "orchestrator")
top.add_edge("fraud", "orchestrator")
graph = top.compile(checkpointer=checkpointer)
\`\`\`

:::note
**Note to Remember**
Each team returns a structured report and a list of escalations, not its full conversation. The orchestrator decides on reports and escalations; the details stay inside the team, where they can still be inspected if needed.
:::

## 1.3 Escalation

| Escalate when | To |
|---|---|
| The issue is outside the agent's authority | The next level up |
| Two teams' work conflicts | The lowest level that oversees both |
| A risk threshold is crossed | The level that can pause or stop the work |
| No level can resolve it | A person |

- Every escalation carries the evidence and the decision needed.
- Levels resolve what they can before escalating further.
- Escalations are logged and counted; frequent escalations of one type suggest a rule to add.

## 1.4 Keeping Hierarchies Reliable

- Keep spans small: a handful of direct reports per coordinator.
- Keep depth shallow: two or three levels are usually enough.
- Standardise report formats between levels so nothing important is dropped.
- Trace requests across all levels with a shared ID.
- Give lower levels clear authority so they do not escalate routine decisions.

:::mistake
**Common Pitfall**
Routing everything through the top. If workers escalate routine questions, the orchestrator becomes a bottleneck and the hierarchy loses its purpose. Define what each level may decide on its own.
:::

:::insight
**Real-World Case Study — NASA's Remote Agent**
In May 1999, NASA's Deep Space 1 spacecraft ran the Remote Agent experiment, the first time an artificial-intelligence system took control of a spacecraft in flight. Remote Agent had a layered design: a planner and scheduler that generated plans from high-level goals, a smart executive that carried out the plans and handled events, and a mode identification and recovery system that diagnosed faults and proposed fixes. During the experiment, it detected and responded to simulated failures, including re-planning when a fault made the original plan impossible. The project, which won NASA's Software of the Year award, showed how layers of planning, execution and diagnosis — each with its own authority — can run a complex system autonomously and safely.
:::

## Common Misconceptions

**✗ Misconception:** More levels give more control.
**✓ Reality:** Extra levels add latency and lose information; keep hierarchies shallow.
**✗ Misconception:** The top level should see everything.
**✓ Reality:** It should see reports and escalations; details stay with the teams.
**✗ Misconception:** Hierarchies cannot react quickly.
**✓ Reality:** With clear authority at lower levels, most events are handled without escalation.

## Topic Summary

- Hierarchies organise agents into strategic, tactical and operational levels.
- Teams can be built as subgraphs that return structured reports.
- Escalation carries evidence upward to the lowest level able to decide.
- Keep spans small, depth shallow and report formats standard.
- Give each level clear authority so routine decisions stay low.`,

16: `# TOPIC 2: Planner-Executor Architecture

In a multi-agent planner-executor architecture, a planner agent writes a plan in which every step has an owner — a specific executor agent — and dependencies on other steps. Executor agents carry out their steps, and a monitor watches progress, asking the planner to re-plan when steps fail or circumstances change.
This topic covers assigning plan steps to agents, tracking execution, monitoring and re-planning, and keeping plans valid.

:::definition
**Multi-Agent Planner-Executor Architecture**
A multi-agent planner-executor architecture is a design in which a planning agent produces an explicit plan of steps with dependencies and assigned executor agents, executor agents carry out their assigned steps and report outcomes, and a monitoring component tracks progress against the plan and triggers re-planning when steps fail, stall or produce unexpected results.
:::

:::insight
**Why This Matters**
For long, multi-step processes involving many agents, an explicit plan with owners makes the work visible and controllable: everyone can see what should happen, who is responsible and what is blocked. Without it, agents duplicate or skip steps.
:::

![Figure 2.1 — The planner writes steps with owners; executor agents carry them out; a monitor tracks progress and asks for re-plans.](/agentic_multi_agent_systems_images/image_16.png)

**Figure 2.1** — The planner writes steps with owners; executor agents carry them out; a monitor tracks progress and asks for re-plans.

:::scenario
**Example — Onboarding a Business Customer**
A Bengaluru fintech opens current accounts for small businesses with a planner and four executor agents. For each application, the planner writes a plan: collect KYC documents (documents agent), verify PAN and GSTIN (verification agent), pull the credit bureau report (bureau agent), write the credit memo (writer agent, after the first three). When the bureau pull failed because the director's name was spelt differently in two documents, the monitor reported it and the planner inserted a step for the documents agent to request a corrected document, rather than restarting the application.
:::

## 2.1 Plans with Owners

**💻 A Plan Where Each Step Has an Owner**

\`\`\`python
from pydantic import BaseModel

class PlanStep(BaseModel):
    id: str
    action: str
    owner: str                     # executor agent responsible
    depends_on: list[str] = []
    status: str = "waiting"        # waiting | ready | running | done | failed

class Plan(BaseModel):
    goal: str
    steps: list[PlanStep]

def validate_plan(plan: Plan, agents: dict):
    ids = {s.id for s in plan.steps}
    for s in plan.steps:
        assert s.owner in agents, f"unknown owner {s.owner}"
        assert s.action in agents[s.owner].capabilities, f"{s.owner} cannot {s.action}"
        assert set(s.depends_on) <= ids, f"step {s.id} has unknown dependency"
    assert not has_cycle(plan), "plan has a dependency cycle"
\`\`\`

:::note
**Note to Remember**
Validate every plan against the real capabilities of the executor agents before running it. Planners sometimes assign steps to agents that do not exist or cannot perform them.
:::

## 2.2 Execution

| Step status | Meaning | Who changes it |
|---|---|---|
| waiting | Dependencies not yet done | Monitor |
| ready | All dependencies done | Monitor |
| running | Owner has started | Owner agent |
| done | Owner reported success, checks passed | Owner agent + monitor |
| failed | Owner reported failure or timed out | Owner agent or monitor |

## 2.3 Monitoring and Re-planning

- The monitor checks step statuses, deadlines and results.
- A failed or stalled step triggers a re-plan request with the reason.
- The planner revises only the remaining steps; completed work is kept.
- Re-plans are limited in number; beyond that, a person steps in.
- Every plan version is saved for audit.

## 2.4 When to Use It

| Use when | Avoid when |
|---|---|
| Many steps across several agents | A single agent can do the task in a few steps |
| Steps have dependencies | The next step depends entirely on the last result |
| Progress must be visible to people | Speed matters more than visibility |
| Work spans hours or days | The task takes seconds |

:::mistake
**Common Pitfall**
Plans that assign too much to one executor. A step like 'do the verification and write the memo' hides several actions and makes failures hard to locate. Keep one action per step.
:::

:::insight
**Real-World Case Study — HuggingGPT**
In March 2023, researchers from Zhejiang University and Microsoft Research Asia published 'HuggingGPT: Solving AI Tasks with ChatGPT and its Friends in Hugging Face' (Shen et al.). A language model acted as the planner and controller: it parsed a user's request into a list of tasks with dependencies, selected a suitable specialised model from the Hugging Face hub to execute each task based on the models' descriptions, ran the tasks, and composed the results into a final answer. The system could combine models for images, speech and text in a single plan. It demonstrated the planner-executor pattern at the scale of hundreds of available executors, and highlighted the importance of accurate executor descriptions for good assignment.
:::

## Common Misconceptions

**✗ Misconception:** The planner should also execute.
**✓ Reality:** Separating planning from execution keeps both simpler and easier to monitor.
**✗ Misconception:** A valid-looking plan can be run as is.
**✓ Reality:** Check owners, capabilities and dependencies in code first.
**✗ Misconception:** A failed step means starting over.
**✓ Reality:** Re-plan the remaining steps and keep completed work.

## Topic Summary

- The planner assigns each step an owner and dependencies.
- Validate plans against real executor capabilities before running.
- Step statuses track execution; a monitor watches for failures and stalls.
- Re-plan only the remaining steps, within a limit.
- Use the pattern for many-step, multi-agent work that must be visible.`,

17: `# TOPIC 3: Dynamic Agent Routing

A basic router sends each request to a fixed destination based on its category. Dynamic routing goes further: it chooses among available agents at the moment of the request, considering which agents are capable, how well they have performed on similar requests, how busy they are, and what they cost — and it learns from the outcomes.
This topic covers the signals used in dynamic routing, scoring and selection, learning from outcomes, and safeguards.

:::definition
**Dynamic Agent Routing**
Dynamic agent routing is the run-time selection of an agent or model to handle a request based on multiple changing signals — capability match, historical success on similar requests, current load, cost, latency and policy constraints — with routing decisions updated over time from observed outcomes.
:::

:::insight
**Why This Matters**
In large systems, the best agent for a request changes: a new specialist is added, one agent is overloaded, another's quality drops after a change. Static routing cannot adapt; dynamic routing keeps quality and cost balanced as the system evolves.
:::

![Figure 3.1 — The router scores each available agent for the request, picks the best, and updates its scores from the outcome.](/agentic_multi_agent_systems_images/image_17.png)

**Figure 3.1** — The router scores each available agent for the request, picks the best, and updates its scores from the outcome.

:::scenario
**Example — Routing Support Across Languages**
A Bengaluru e-commerce company's support system has several agents for returns, including one tuned for Hindi, one for Tamil and a general one. The dynamic router scores each for every conversation: language match, success rate on similar returns, current queue length and cost. During a festival sale, the Tamil agent's queue grew long, and the router began sending simpler Tamil conversations to the general agent, which handled them adequately, while keeping complex ones with the specialist. When a new Kannada agent was added, the router gave it a small share of Kannada traffic at first and increased it as its success rate proved high.
:::

## 3.1 Routing Signals

| Signal | Question it answers |
|---|---|
| Capability match | Can this agent handle this kind of request at all? |
| Historical success | How well has it handled similar requests? |
| Current load | Is it free now, or queued? |
| Cost and latency | How expensive and how fast is it? |
| Policy fit | Is it allowed to handle this customer, data or region? |

## 3.2 Scoring and Selection

**💻 A Scoring Router with Controlled Exploration**

\`\`\`python
import random

WEIGHTS = {"capability": 0.4, "success": 0.35, "load": 0.15, "cost": 0.10}

def score(agent, request) -> float:
    if not agent.allowed_for(request):                 # policy is a hard filter
        return -1.0
    return (WEIGHTS["capability"] * agent.capability_match(request)
            + WEIGHTS["success"] * stats.success_rate(agent.name, request.kind)
            + WEIGHTS["load"] * (1 - agent.load())
            + WEIGHTS["cost"] * (1 - agent.relative_cost))

def route(request, agents, explore=0.05):
    ranked = sorted(agents, key=lambda a: score(a, request), reverse=True)
    eligible = [a for a in ranked if score(a, request) >= 0]
    if len(eligible) > 1 and random.random() < explore:
        return eligible[1]                              # occasionally try the runner-up
    return eligible[0] if eligible else HUMAN_QUEUE
\`\`\`

:::note
**Note to Remember**
A little exploration — occasionally sending a request to the second-best agent — keeps success estimates up to date and gives new agents a chance to prove themselves. Keep exploration small, and never explore on high-risk requests.
:::

## 3.3 Learning from Outcomes

- Record the outcome of every routed request: resolved, escalated, customer rating, cost.
- Update success statistics per agent and request type.
- Detect sudden drops in an agent's success and reduce its share automatically.
- Review routing weights periodically against business goals.

## 3.4 Safeguards

| Risk | Safeguard |
|---|---|
| Routing on noisy early data | Minimum sample size before trusting success rates |
| Overloading the best agent | Load in the score; capacity limits |
| Policy violations | Hard filters applied before scoring |
| Hidden quality drops | Monitoring and alerts per agent |
| Unexplainable choices | Log the scores behind every decision |

:::mistake
**Common Pitfall**
Optimising routing only for cost. The router will drift toward the cheapest agents until quality suffers. Include success and customer outcomes in the score, not just price.
:::

:::insight
**Real-World Case Study — GPT-5's Real-Time Router**
In August 2025, OpenAI described GPT-5 in ChatGPT as a unified system containing a fast model for most questions, a deeper reasoning model for harder problems, and a real-time router that decides which to use for each request. According to OpenAI's system card, the router considers the conversation type, its complexity, the tools needed and explicit intent — such as a user asking it to think hard — and is continuously trained on real signals, including when users switch models, preference rates for responses and measured correctness. Deploying such a router to a very large user base made dynamic routing between agents of different capability and cost a mainstream design.
:::

## Common Misconceptions

**✗ Misconception:** Dynamic routing is just a better classifier.
**✓ Reality:** It combines capability with performance, load, cost and policy, and learns over time.
**✗ Misconception:** Always send requests to the best-scoring agent.
**✓ Reality:** Controlled exploration keeps estimates accurate and lets new agents prove themselves.
**✗ Misconception:** The cheapest adequate agent is always the right choice.
**✓ Reality:** Routing must balance cost with quality and customer outcomes.

## Topic Summary

- Dynamic routing selects agents at run time using several changing signals.
- Signals include capability, past success, load, cost, latency and policy.
- Score agents with policy as a hard filter and explore a little.
- Learn from outcomes, with minimum samples and quality monitoring.
- Log scores so every routing decision can be explained.`,

18: `# TOPIC 4: Agent Coordination

When many agents work on the same body of work, they must coordinate: avoid doing the same task twice, do things in the right order, share scarce resources and keep their actions consistent with what they have told each other. Coordination is what turns a crowd of agents into a working system.
This topic covers coordination problems, task boards with claims and leases, ordering and dependencies, and keeping agents' words and actions consistent.

:::definition
**Agent Coordination**
Agent coordination is the set of mechanisms — such as task claiming, leases, dependency tracking, scheduling, resource allocation and commitment tracking — that manage interdependencies among agents so that they avoid duplicated and conflicting work, respect ordering constraints and act consistently with their commitments.
:::

:::insight
**Why This Matters**
Without coordination, agents duplicate expensive work, act out of order, compete for the same resources, or promise things they never do. These failures multiply as the number of agents grows, and they are among the most common reasons large multi-agent systems break down.
:::

![Figure 4.1 — A task board with claims, leases and dependencies lets many agents work without duplicating or disordering work.](/agentic_multi_agent_systems_images/image_18.png)

**Figure 4.1** — A task board with claims, leases and dependencies lets many agents work without duplicating or disordering work.

:::scenario
**Example — Warehouse Order Agents**
A Bhiwandi fulfilment centre runs a pool of agents that handle order tasks: picking lists, packing instructions, label printing and courier booking. Early on, two agents occasionally booked couriers for the same order. The team introduced a task board: an agent must claim a task before working on it, the claim is a five-minute lease renewed by a heartbeat, and a label cannot be printed until packing is complete. Duplicate bookings stopped, and when an agent crashed mid-task, its lease expired and another agent picked the task up.
:::

## 4.1 Coordination Problems

| Problem | Example | Mechanism |
|---|---|---|
| Duplicated work | Two agents book the same courier | Claims with leases |
| Wrong order | Label printed before packing | Dependencies |
| Resource conflicts | Agents exceed an API rate limit together | Shared quotas, scheduling |
| Broken commitments | An agent says it will do something and does not | Commitment tracking |
| Lost work | An agent crashes mid-task | Lease expiry and re-assignment |

## 4.2 Claims and Leases

**💻 Atomic Task Claiming with a Lease**

\`\`\`python
from datetime import datetime, timedelta

def claim_next_task(agent_id: str, kind: str, lease_minutes: int = 5):
    now = datetime.utcnow()
    with db.transaction():
        task = db.query_one("""
            SELECT id FROM tasks
            WHERE kind = %s AND status = 'open'
              AND NOT EXISTS (SELECT 1 FROM deps d JOIN tasks t ON t.id = d.needs
                              WHERE d.task = tasks.id AND t.status <> 'done')
            ORDER BY priority DESC, created_at
            FOR UPDATE SKIP LOCKED LIMIT 1""", (kind,))
        if task is None:
            return None
        db.execute("UPDATE tasks SET status='claimed', owner=%s, lease_until=%s "
                   "WHERE id=%s",
                   (agent_id, now + timedelta(minutes=lease_minutes), task.id))
    return task.id

def heartbeat(agent_id: str, task_id: str):
    db.execute("UPDATE tasks SET lease_until=%s WHERE id=%s AND owner=%s",
               (datetime.utcnow() + timedelta(minutes=5), task_id, agent_id))
\`\`\`

:::note
**Note to Remember**
Claiming must be atomic — done in one database operation that only one agent can win. Checking whether a task is free and then claiming it in a separate step lets two agents claim the same task.
:::

## 4.3 Keeping Words and Actions Consistent

- Record commitments ('I will send the pickaxe', 'I will book the courier') as tasks with owners.
- Check that an agent's actions match its stated intentions before and after acting.
- Treat unfulfilled commitments as failures to handle, not as silence.
- Keep one authoritative record of state; agents should not rely on what others said in passing.

## 4.4 Scaling Coordination

| Scale | Approach |
|---|---|
| A few agents | A coordinator agent assigns work directly |
| Dozens of agents | Task board with claims, leases and dependencies |
| Hundreds of agents | Partition work by region or type; a board per partition |
| Many organisations | Standard protocols and contracts between systems |

:::mistake
**Common Pitfall**
Coordinating through conversation alone. When agents agree things in chat and nothing records the agreement, commitments get lost. Record coordination decisions in shared, structured state.
:::

:::insight
**Real-World Case Study — Project Sid**
In late 2024, the start-up Altera published 'Project Sid: Many-agent simulations toward AI civilization', running societies of 10 to more than 1,000 language-model agents in Minecraft. Agents developed specialised roles, followed and voted to change collective rules such as a tax, and spread cultural ideas. The report also documented coordination failures that had to be solved first: an agent might say in conversation that it would give another agent a pickaxe while its action module chose to go exploring instead, leaving the other agent unable to do its job. Altera's architecture ran multiple modules concurrently with a coordinating component to keep an agent's speech and actions coherent — showing that consistency between what agents say and do is itself a coordination problem.
:::

## Common Misconceptions

**✗ Misconception:** Agents will naturally avoid duplicating work.
**✓ Reality:** Without claims, parallel agents regularly pick the same task.
**✗ Misconception:** Checking a task is free before starting is enough.
**✓ Reality:** Only atomic claiming prevents two agents taking the same task.
**✗ Misconception:** What an agent says it will do is what it does.
**✓ Reality:** Commitments must be recorded and checked against actions.

## Topic Summary

- Coordination prevents duplicated, disordered, conflicting and lost work.
- Task boards with atomic claims and leases let many agents share work safely.
- Dependencies enforce order; heartbeats and lease expiry recover from crashes.
- Record commitments and check actions against them.
- Partition work and use standard protocols as scale grows.`,

19: `# TOPIC 5: Conflict Resolution

In any team, members sometimes disagree. One agent concludes that a customer is eligible for a refund; another concludes they are not. One agent writes a value into shared state; another overwrites it. A multi-agent system needs agreed ways to detect conflicts and settle them — preferably cheaply and automatically, and with a person when it matters.
This topic covers kinds of conflict, detecting them, a ladder of resolution methods, and learning from conflicts to prevent them.

:::definition
**Conflict Resolution**
Conflict resolution in multi-agent systems is the set of mechanisms for detecting and settling incompatibilities between agents — contradictory conclusions, competing actions or inconsistent writes to shared state — through predefined precedence rules, evidence checks, negotiation, voting or judging, and escalation to humans, applied in order of cost and authority.
:::

:::insight
**Why This Matters**
Unresolved conflicts produce contradictory messages to customers, actions that undo each other, or systems that stall. Resolving them ad hoc makes behaviour unpredictable. Clear, ordered resolution rules make the system consistent and auditable.
:::

![Figure 5.1 — A ladder of resolution methods: precedence rules, evidence checks, a judge or vote, and finally a person.](/agentic_multi_agent_systems_images/image_19.png)

**Figure 5.1** — A ladder of resolution methods: precedence rules, evidence checks, a judge or vote, and finally a person.

:::scenario
**Example — The Refund Disagreement**
A ShopKart refund agent concluded that a customer should receive ₹4,500 back for a damaged mixer grinder. The policy agent concluded that no refund was allowed because the return window had passed. The conflict detector noticed the contradictory recommendations before any reply was sent. The first rung — precedence — gives the policy agent authority over eligibility, but the evidence check then showed the delivery date in the order system was wrong: the parcel had actually arrived eight days earlier than recorded, within the window. With the corrected date, both agents agreed, and the refund was issued.
:::

## 5.1 Kinds of Conflict

| Kind | Example | Typical resolution |
|---|---|---|
| Contradictory conclusions | Eligible vs. not eligible | Evidence check, precedence, judge |
| Competing actions | One agent refunds, another cancels the refund | Locks, precedence, single owner |
| Inconsistent writes | Two agents set different delivery dates | Reducers, ownership, versioning |
| Resource contention | Two agents need the last courier slot | Scheduling, priority rules |

## 5.2 Detecting Conflicts

- Compare agents' structured conclusions on the same question before acting.
- Detect writes to the same key in the same step (the runtime can flag these).
- Watch for actions that reverse other agents' recent actions.
- Require agents to state the evidence for key conclusions, so disagreements can be traced.

## 5.3 The Resolution Ladder

**💻 Resolving Conflicting Conclusions in Order**

\`\`\`python
PRECEDENCE = {"eligibility": ["policy_agent", "refund_agent"]}   # higher first

def resolve(question: str, claims: list[dict]):
    values = {c["value"] for c in claims}
    if len(values) == 1:
        return claims[0]["value"], "agreed"

    # 1. Evidence check: re-verify the facts each claim relies on
    verified = [c for c in claims if all(verify(f) for f in c["evidence"])]
    if len({c["value"] for c in verified}) == 1:
        return verified[0]["value"], "evidence"

    # 2. Precedence: the agent with authority over this question decides
    for agent in PRECEDENCE.get(question, []):
        for c in verified:
            if c["agent"] == agent:
                return c["value"], "precedence"

    # 3. Judge: a neutral agent weighs the arguments
    verdict = judge.invoke({"question": question, "claims": verified})
    if verdict.confidence >= 0.8:
        return verdict.value, "judge"

    # 4. Escalate to a person
    return escalate_to_human(question, claims), "human"
\`\`\`

:::note
**Note to Remember**
The order of the ladder is a design choice. Where facts can be checked, checking evidence first often dissolves the conflict entirely, as in the refund example. Where authority is clear and facts are not in doubt, precedence first is faster.
:::

## 5.4 Learning from Conflicts

- Log every conflict: agents, question, evidence and how it was resolved.
- Recurring conflicts of one type indicate an unclear boundary or bad data.
- Fix the cause: clarify roles, correct the data source, or add a rule.
- Track the share of conflicts escalated to people; it should fall over time.

:::mistake
**Common Pitfall**
Resolving conflicts by letting the last writer win. It is simple, but the outcome depends on timing rather than on who is right. Use explicit rules so the same conflict always resolves the same way.
:::

:::insight
**Real-World Case Study — Überlingen and the Precedence Rule**
On 1 July 2002, a Bashkirian Airlines passenger jet and a DHL cargo aircraft collided over Überlingen in southern Germany, killing all 71 people aboard. Both aircraft carried collision-avoidance systems that coordinated with each other and issued complementary instructions: the cargo jet's told it to descend and the passenger jet's told it to climb. But an air traffic controller, unaware of the automated advisories, instructed the passenger jet to descend, and its crew followed the controller. Investigators found that the conflict between the two sources of instruction, with no universally applied rule on which took precedence, was a key factor. Aviation authorities subsequently reinforced that pilots must follow collision-avoidance advisories over conflicting controller instructions — a stark example of why conflicting instructions need a clear, agreed precedence rule.
:::

## Common Misconceptions

**✗ Misconception:** Conflicts mean the system is broken.
**✓ Reality:** Conflicts are normal in teams; unresolved or randomly resolved ones are the problem.
**✗ Misconception:** The most confident agent should win.
**✓ Reality:** Confidence is not correctness; use evidence, authority and judges.
**✗ Misconception:** A person should resolve every conflict.
**✓ Reality:** Most conflicts can be settled by rules and evidence; escalate the rest.

## Topic Summary

- Conflicts include contradictory conclusions, competing actions, inconsistent writes and resource contention.
- Detect conflicts before acting by comparing structured conclusions and watching writes.
- Resolve along a ladder: evidence, precedence, judge or vote, then a person.
- Never let timing decide; the same conflict should always resolve the same way.
- Learn from conflicts by fixing their causes.`,

20: `# TOPIC 6: Complex Agent Communication

Inside one application, agents can share memory and call each other directly. But increasingly, agents built by different teams, vendors or companies need to work together: a company's travel agent asking a visa provider's agent, or a procurement agent negotiating with a supplier's sales agent. This requires communication that works across systems, securely and without either side exposing its internals.
This topic covers discovery, task-based communication across systems, long-running interactions, security and trust, and how agent-to-agent protocols relate to tool protocols.

:::definition
**Cross-System Agent Communication**
Cross-system agent communication is interaction between independently built and operated agents through standardised protocols that support capability discovery, task submission, status tracking, multi-turn exchanges, streaming and result delivery, with authentication and authorisation, while each agent keeps its internal prompts, memory and tools private.
:::

:::insight
**Why This Matters**
The value of agents grows when they can work with other organisations' agents, but custom integrations for every pair do not scale. Standard protocols make interoperability practical — and bring new concerns about identity, permissions and trust.
:::

![Figure 6.1 — A client agent discovers a remote agent from its card, sends a task, and follows the task through its lifecycle to the result.](/agentic_multi_agent_systems_images/image_20.png)

**Figure 6.1** — A client agent discovers a remote agent from its card, sends a task, and follows the task through its lifecycle to the result.

:::scenario
**Example — A Travel Desk Talking to a Visa Service**
A Chennai IT services company's travel agent needs visas for employees attending client workshops abroad. Rather than scraping forms, it discovers the visa service's agent from its published card, which lists skills such as checking requirements and preparing applications. It submits a task for a Schengen business visa for one employee. The visa agent's task moves from \`submitted\` to \`working\`, then to 'input required' when it needs the employee's previous travel history; the travel agent supplies it, and the task completes with a checklist and prepared forms. Neither agent saw the other's internal prompts or systems.
:::

## 6.1 Discovery

**💻 A Simplified Agent Card**

\`\`\`json
{
  "name": "Visa Assistance Agent",
  "description": "Checks visa requirements and prepares applications.",
  "url": "https://agents.visaservice.example/a2a",
  "version": "1.2.0",
  "capabilities": {"streaming": true, "pushNotifications": true},
  "defaultInputModes": ["text", "application/json"],
  "defaultOutputModes": ["application/json", "application/pdf"],
  "skills": [
    {"id": "check_requirements", "name": "Check requirements",
     "description": "Visa rules for a nationality, destination and purpose."},
    {"id": "prepare_application", "name": "Prepare application",
     "description": "Fill forms and produce a document checklist."}
  ],
  "securitySchemes": {"oauth2": {"type": "oauth2"}}
}
\`\`\`

:::note
**Note to Remember**
An agent card is to agents what a business card and service catalogue are to companies: who it is, what it can do, where to reach it and how to authenticate. Client agents choose remote agents by reading these descriptions, so they must be accurate.
:::

## 6.2 Tasks and Their Lifecycle

| State | Meaning | Client action |
|---|---|---|
| \`submitted\` | Task received | Wait |
| \`working\` | Remote agent is processing | Receive streamed updates |
| \`input-required\` | Remote agent needs more information | Provide it in the same task |
| \`completed\` | Result ready as artefacts | Use the result |
| \`failed\` / \`canceled\` | Task ended without a result | Retry, re-plan or escalate |

## 6.3 Agent Protocols and Tool Protocols

| Protocol type | Connects | Example | The other side |
|---|---|---|---|
| Tool protocol | An agent to tools and data sources | Model Context Protocol (MCP) | Exposes functions; no autonomy |
| Agent protocol | An agent to another agent | Agent2Agent (A2A) | Has its own reasoning and may ask questions back |

## 6.4 Security and Trust

- Authenticate every agent and authorise each task, not just the connection.
- Share only the data a task needs; treat returned content as untrusted input.
- Set limits on what remote agents can trigger — especially payments and commitments.
- Log every cross-system task with identities, inputs and results.
- Agree service levels and liability with the organisation behind each remote agent.

:::mistake
**Common Pitfall**
Treating another organisation's agent as a trusted colleague. Its outputs can be wrong, and its messages can contain instructions aimed at your agent. Validate everything that crosses the boundary.
:::

:::insight
**Real-World Case Study — The Agent2Agent Protocol**
On 9 April 2025, Google announced the Agent2Agent (A2A) protocol with support from more than 50 technology partners, as an open standard for agents from different vendors and frameworks to discover each other, exchange tasks and collaborate. A2A used familiar web standards — HTTP, JSON-RPC and server-sent events — with agent cards for discovery and tasks with defined lifecycle states, and was designed so that agents need not expose their internal memory, prompts or tools. It was positioned as complementary to the Model Context Protocol, which connects agents to tools. In June 2025, Google contributed A2A to the Linux Foundation for vendor-neutral governance, and by its first anniversary more than 150 organisations were reported to support it.
:::

## Common Misconceptions

**✗ Misconception:** Agents from different companies can share memory.
**✓ Reality:** Cross-system agents exchange tasks and results; internals stay private.
**✗ Misconception:** A tool protocol is enough for agent-to-agent work.
**✓ Reality:** Agents reason, negotiate and ask questions back; that needs task-based agent protocols.
**✗ Misconception:** Standard protocols make remote agents trustworthy.
**✓ Reality:** Protocols enable communication; trust still requires authentication, limits and validation.

## Topic Summary

- Cross-system communication connects independently built agents through standard protocols.
- Agent cards support discovery of skills, endpoints and authentication.
- Tasks move through states such as working, input-required and completed.
- Tool protocols connect agents to tools; agent protocols connect agents to agents.
- Authenticate, limit, validate and log everything that crosses the boundary.`,

21: `# TOPIC 7: Autonomous Workflows

An autonomous multi-agent workflow runs from start to finish without a person driving each step. An event — a new ticket, a new invoice, an assigned issue — starts it, a team of agents carries it through, and people are involved only at defined checkpoints, typically before anything irreversible happens.
This topic covers triggers, end-to-end agent pipelines, the checkpoints and guardrails that keep autonomy safe, and how to monitor workflows that nobody is watching step by step.

:::definition
**Autonomous Multi-Agent Workflow**
An autonomous multi-agent workflow is an event- or schedule-triggered process in which multiple agents execute a complete business or technical workflow end to end without step-by-step human direction, operating within policy gates, budgets and permission boundaries, and involving humans only at defined review or approval checkpoints.
:::

:::insight
**Why This Matters**
Autonomous workflows are where multi-agent systems deliver the most value — work gets done while people focus elsewhere. They are also where mistakes can propagate furthest before anyone notices, so their guardrails and monitoring must be designed as carefully as the agents.
:::

![Figure 7.1 — An assigned issue triggers planner, coder and tester agents; a draft pull request goes to human review before anything is merged.](/agentic_multi_agent_systems_images/image_21.png)

**Figure 7.1** — An assigned issue triggers planner, coder and tester agents; a draft pull request goes to human review before anything is merged.

:::scenario
**Example — Dependency Updates at a Software Company**
A Pune software company lets an autonomous workflow handle routine library updates. When a security advisory affects one of its libraries, an issue is created and assigned to the workflow. A planner agent identifies affected services, a coder agent updates the dependency and fixes breaking changes, and a tester agent runs the test suites, sending failures back to the coder. The workflow then opens a draft pull request with a summary. It cannot approve or merge its own changes; an engineer reviews and merges. Routine updates that used to take a developer half a day now take about 20 minutes of review.
:::

## 7.1 Triggers

| Trigger | Example |
|---|---|
| Event | A new support ticket, an uploaded invoice, an assigned issue |
| Schedule | Nightly reconciliation, weekly report |
| Threshold | Stock below reorder level, error rate above 2% |
| Request from another system | A task from a partner's agent |

## 7.2 Guardrails

**💻 Declaring an Autonomous Workflow with Its Limits**

\`\`\`python
DEPENDENCY_UPDATE_WORKFLOW = {
    "trigger": {"event": "issue.assigned", "label": "dependency-update"},
    "agents": ["planner", "coder", "tester"],
    "permissions": {
        "repos": ["payments-api", "orders-service"],     # allowed repositories only
        "can_push_to": "feature branches",
        "can_merge": False,                              # humans merge
        "network": ["package-registry"],
    },
    "limits": {"max_runtime_min": 60, "max_tokens": 400_000, "max_fix_rounds": 3},
    "checkpoints": ["human_review_before_merge"],
    "on_limit": "stop_and_comment_on_issue",
}
\`\`\`

:::note
**Note to Remember**
The most important guardrail is separation between the workflow and its approval. An autonomous workflow may do the work, but it must not be able to approve, merge, pay or publish its own output where those steps carry risk.
:::

## 7.3 Checkpoints

- Before irreversible actions: payments, merges, customer communications, deletions.
- At high-value thresholds: amounts, numbers of affected customers.
- When confidence is low or checks fail repeatedly.
- On the first runs of any new workflow, until quality is established.

## 7.4 Monitoring Unattended Workflows

| Monitor | Why |
|---|---|
| Runs started, completed, stopped at limits | Health of the workflow |
| Time and cost per run | Detect runaway runs |
| Human review outcomes | Approval rate and common corrections |
| Downstream effects | Incidents or complaints linked to workflow output |
| Permission use | Unexpected attempts to exceed permissions |

:::mistake
**Common Pitfall**
Measuring an autonomous workflow by the number of runs completed. A workflow can complete many runs and still produce work that reviewers must heavily fix. Track review outcomes and downstream effects.
:::

:::insight
**Real-World Case Study — A Coding Agent Assigned Like a Colleague**
In May 2025, GitHub introduced a coding agent in GitHub Copilot that could be assigned an issue much like a human developer. Once assigned, the agent worked in the background in a secure, ephemeral development environment powered by GitHub Actions, explored the repository, made changes, ran tests and linters, and pushed commits to a draft pull request, updating its description as it went. GitHub built the workflow around existing review controls: the agent's pull requests required human approval, the developer who asked the agent to do the work could not approve it, and automated checks did not run without approval. The design shows autonomous multi-step work combined with checkpoints before anything is merged.
:::

## Common Misconceptions

**✗ Misconception:** Autonomous means no humans are involved.
**✓ Reality:** Humans set the rules, handle checkpoints and review outcomes.
**✗ Misconception:** Guardrails slow autonomous workflows down too much.
**✓ Reality:** Well-placed checkpoints add little time and prevent costly errors.
**✗ Misconception:** If a workflow completes, it worked.
**✓ Reality:** Quality is measured by review outcomes and downstream effects.

## Topic Summary

- Autonomous workflows are triggered by events, schedules or thresholds and run end to end.
- Declare permissions, limits and checkpoints alongside the agents.
- Never let a workflow approve, merge, pay or publish its own risky output.
- Place checkpoints before irreversible actions and at high-value thresholds.
- Monitor runs, costs, review outcomes and downstream effects.`,

22: `# TOPIC 8: Multi-Agent Memory

Memory in a multi-agent system has several layers. Each agent has its own working memory — its context window. The team shares state and working files for the task in hand. The organisation keeps long-term knowledge that outlasts any task. Getting information into the right layer, and moving it efficiently between them, is central to making teams of agents work.
This topic covers the memory layers, passing references instead of copies, keeping shared memory consistent, and what to keep in long-term memory.

:::definition
**Multi-Agent Memory**
Multi-agent memory is the organisation of information across the private working memory of individual agents, shared task-level memory (state, plans, decisions and artefacts) and persistent organisational memory (knowledge bases and long-term stores), with policies governing what each agent can read and write, how information moves between layers, and how consistency is maintained.
:::

:::insight
**Why This Matters**
Agents that cannot see what others have learned repeat work and contradict each other; agents that see everything waste tokens and lose focus. Deliberate memory design gives each agent what it needs, keeps the team consistent and lets lessons persist beyond a single task.
:::

![Figure 8.1 — Private working memory for each agent, shared team memory and artefacts, and long-term organisational memory.](/agentic_multi_agent_systems_images/image_22.png)

**Figure 8.1** — Private working memory for each agent, shared team memory and artefacts, and long-term organisational memory.

:::scenario
**Example — A Research Team's Memory**
An investment firm's research system uses the layers in the diagram. Each subagent investigating a company keeps its detailed notes private. When finished, it writes its full findings to the artefact store and puts only a short summary and a reference into the team's shared state. The lead agent reads summaries, opens full findings only when needed, and records key decisions in shared state. When a report is complete, verified facts about each company — such as its auditor and major shareholders — are written to the long-term store, where future research tasks can find them.
:::

## 8.1 The Memory Layers

| Layer | Scope | Lifetime | Examples |
|---|---|---|---|
| Working memory | One agent | One task or session | Context window, scratch notes |
| Team memory | All agents on a task | The task | Shared state, plan, decisions |
| Artefact store | All agents on a task, and later readers | Task and beyond | Reports, datasets, files |
| Organisational memory | All agents and tasks | Long-term | Knowledge base, customer facts, lessons |

## 8.2 References, Not Copies

**💻 Writing Artefacts and Passing References**

\`\`\`python
import hashlib, json

def save_artefact(task_id: str, author: str, content: dict) -> str:
    body = json.dumps(content, ensure_ascii=False)
    digest = hashlib.sha1(body.encode()).hexdigest()[:10]
    ref = f"artefacts/{task_id}/{author}/{digest}.json"
    blob_store.put(ref, body)
    return ref

def finish_subtask(state: TeamState, author: str, findings: dict):
    ref = save_artefact(state["task_id"], author, findings)
    return {"results": {author: {"summary": summarise(findings, max_words=80),
                                 "ref": ref}}}
\`\`\`

:::note
**Note to Remember**
Passing a short summary and a reference, instead of the full content, keeps every agent's context small and avoids the 'telephone game' in which content is summarised again at each hand-off until details disappear. Any agent that needs the detail can open the original.
:::

## 8.3 Keeping Shared Memory Consistent

- Define who may write each part of team memory, and how writes merge.
- Record the author, time and source of every entry.
- Promote information to organisational memory only after verification.
- Give long-term entries review dates; stale knowledge is worse than none.
- Scope access: agents read only the memory relevant to their role and the customer.

## 8.4 What to Remember Long-Term

| Remember | Do not remember |
|---|---|
| Verified facts about customers, suppliers, products | Unverified guesses and hypotheses |
| Decisions and their reasons | Intermediate drafts |
| Lessons from failures, once confirmed | One-off exceptions |
| User preferences they have stated | Sensitive data beyond what is needed |

:::mistake
**Common Pitfall**
Giving every agent access to all memory 'to be safe'. Agents then read irrelevant or sensitive information, costs rise and privacy risks grow. Scope memory by role and task.
:::

:::insight
**Real-World Case Study — Memory in a Multi-Agent Research System**
In June 2025, Anthropic described how its multi-agent research system managed memory. A lead agent planned the research and saved its plan to an external memory, because long investigations could exceed its context window and the plan had to survive if earlier context was truncated. Subagents with their own context windows explored different aspects in parallel and returned condensed findings. Anthropic also described having subagents write some outputs directly to external storage and pass lightweight references back to the lead agent, which reduced information loss from repeated summarising and saved tokens. The system illustrates the layered memory design of this topic: private working memory, shared plans and results, and persistent storage.
:::

## Common Misconceptions

**✗ Misconception:** Every agent should see all shared memory.
**✓ Reality:** Scoped access keeps agents focused and protects sensitive data.
**✗ Misconception:** Summaries are the best way to pass information between agents.
**✓ Reality:** Summaries plus references preserve detail and prevent loss at each hand-off.
**✗ Misconception:** Everything learned during a task should be kept.
**✓ Reality:** Only verified, useful information should reach long-term memory.

## Topic Summary

- Multi-agent memory has layers: working, team, artefact and organisational.
- Pass short summaries with references to full artefacts.
- Control who writes what, and record authors and sources.
- Promote only verified information to long-term memory, with review dates.
- Scope memory access by role and task.`,

23: `# TOPIC 9: Multi-Agent Evaluation

A multi-agent system can look impressive and still be worse than a single well-built agent — slower, costlier and no more accurate. Evaluating a team of agents means asking three questions: does the team produce better outcomes than a simpler alternative, does every agent earn its place, and how much does coordination cost?
This topic covers outcome evaluation against baselines, measuring each agent's contribution, coordination metrics, tracing failures to agents and steps, and building an evaluation routine. It ends with a synthesis of the course.

:::definition
**Multi-Agent Evaluation**
Multi-agent evaluation is the systematic measurement of a multi-agent system's effectiveness — end-to-end outcome quality, cost and latency compared with simpler baselines, the marginal contribution of each agent, the efficiency of coordination between agents, and the attribution of failures to specific agents, interactions or design choices.
:::

:::insight
**Why This Matters**
Adding agents always adds cost and complexity, but it does not always add value. Without evaluation at the level of the team, organisations cannot tell whether their multi-agent design is helping, which agents to improve or remove, or where failures really originate.
:::

![Figure 9.1 — Evaluate the team at three levels: outcome against a single-agent baseline, each agent's contribution, and the cost of coordination.](/agentic_multi_agent_systems_images/image_23.png)

**Figure 9.1** — Evaluate the team at three levels: outcome against a single-agent baseline, each agent's contribution, and the cost of coordination.

:::scenario
**Example — Is the Research Team Worth It?**
A Hyderabad equity-research firm built a four-agent team — researcher, analyst, critic and formatter — to draft company notes. Evaluated on 60 past notes graded by senior analysts, the team scored 84% against 72% for a single agent, was faster because research ran in parallel, but cost about three times as much per note. Removing each agent in turn showed that the researcher and critic mattered, while removing the formatter made no difference to quality. The firm kept the team, replaced the formatter agent with a simple template, and cut cost per note by a fifth.
:::

## 9.1 Outcome Against Baselines

| Compare | Why |
|---|---|
| Single agent with the same tools | Shows whether the team structure adds value |
| The previous version of the team | Shows whether a change helped |
| Human performance, where available | Shows whether the system is fit for use |
| A cheaper configuration | Shows whether the extra cost buys enough |

- Use the same task set, graders and budget rules for every configuration.
- Report quality, cost and latency together; improvements in one often cost another.
- Run each configuration several times; multi-agent results vary between runs.

## 9.2 Agent Contribution

**💻 Ablation — Removing One Agent at a Time**

\`\`\`python
def ablation_study(team_config: dict, tasks: list, grader) -> dict:
    baseline = evaluate(build_team(team_config), tasks, grader)
    results = {"full_team": baseline}
    for agent in team_config["agents"]:
        reduced = {**team_config,
                   "agents": [a for a in team_config["agents"] if a != agent]}
        score = evaluate(build_team(reduced), tasks, grader)
        results[f"without_{agent}"] = {
            "quality_change": score["quality"] - baseline["quality"],
            "cost_change": score["cost"] - baseline["cost"],
        }
    return results
\`\`\`

:::note
**Note to Remember**
An agent whose removal changes neither quality nor any other measure you care about is pure cost. Remove it, merge it into another agent, or replace it with plain code.
:::

## 9.3 Coordination Metrics

| Metric | What it reveals |
|---|---|
| Hand-offs and messages per task | How much the team talks to get work done |
| Duplicated work | Poor task claiming or unclear roles |
| Conflicts raised and how they were resolved | Overlapping roles or bad data |
| Stalls and loops | Missing termination rules or unclear ownership |
| Share of tokens spent on coordination | The overhead the team structure imposes |

## 9.4 Tracing Failures to Their Source

- Classify each failed task: did it fail in specification, in coordination between agents, or in checking the result?
- Identify which agent's action first made the failure inevitable, and at which step.
- Count failures by category and agent; fix the most frequent first.
- Keep full traces of every evaluation run so failures can be inspected later.

## 9.5 Course Synthesis

This course moved from the idea of a team of agents to large, autonomous systems. The same principles appear at every level: give each agent a clear role and focused context; make communication and delegation explicit and structured; share decisions before splitting work; coordinate through recorded state rather than conversation alone; resolve conflicts with agreed rules; and place people at the checkpoints that matter.

| Level | Core question | Key ideas |
|---|---|---|
| Basic | What is a multi-agent system, and when is it worth it? | Fundamentals, single vs. multi, specialization, roles, communication, architectures |
| Intermediate | How do agents work together on real tasks? | Supervisors, routers, specialist panels, delegation, collaboration, shared state, sequential and parallel workflows |
| Advanced | How do large agent systems stay coordinated, consistent and safe? | Hierarchies, planner-executors, dynamic routing, coordination, conflict resolution, cross-system protocols, autonomy, memory, evaluation |

:::mistake
**Common Pitfall**
Evaluating only the final answer. A team can reach a good answer through wasteful, duplicated or conflicting work that will fail on harder tasks. Look at coordination and per-agent contributions as well as outcomes.
:::

:::insight
**Real-World Case Study — Why Multi-Agent Systems Fail**
In March 2025, researchers from UC Berkeley and Intesa Sanpaolo published 'Why Do Multi-Agent LLM Systems Fail?' (Cemri et al.), later presented at NeurIPS 2025. They noted that multi-agent systems often showed only small gains over single-agent frameworks on popular benchmarks, and set out to understand why. Analysing traces from seven popular frameworks, with expert annotators reaching high agreement, they identified 14 failure modes in three categories: problems in system design and specification, misalignment between agents, and weak verification of results. They released an annotated dataset of more than 1,600 traces and an LLM-based annotator for classifying failures at scale — giving teams a structured way to evaluate not just whether a multi-agent system fails, but why.
:::

## Common Misconceptions

**✗ Misconception:** A multi-agent system that works is better than a single agent.
**✓ Reality:** Only a like-for-like comparison with a baseline shows whether the team adds value.
**✗ Misconception:** Every agent in a working team contributes.
**✓ Reality:** Ablation often reveals agents that add cost but not quality.
**✗ Misconception:** The final answer is all that needs evaluating.
**✓ Reality:** Coordination waste and failure sources matter for cost and robustness.

## Topic Summary

- Compare the team with single-agent and cheaper baselines on quality, cost and latency.
- Remove agents one at a time to measure each agent's contribution.
- Track hand-offs, duplication, conflicts, stalls and coordination tokens.
- Trace failures to categories, agents and steps, and fix the most frequent first.
- Across the course: clear roles, structured communication, recorded coordination, agreed conflict rules, human checkpoints and honest evaluation.`,
}

export default agenticMultiAgentSystemsContent
