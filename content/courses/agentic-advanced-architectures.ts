// Advanced Agent Architectures — Basic → Intermediate → Advanced (19 topics)
// Extracted verbatim from Course_9.docx (Course 9 of 11, Agentic AI domain).
// Diagrams served from /public/agentic_advanced_architectures_images/image_*.png
// Course id: "agentic-advanced-architectures"  →  registered in content/index.ts
//
// Create these in the super-admin UI (/super-admin/courses); lesson `order` is
// global across the course, so it must match the keys below exactly.
//
//   Basic         — The core agent patterns: reasoning with actions, using tools, routing, reflecting, planning and reasoning.
//     1  ReAct Agents
//     2  Tool-Using Agents
//     3  Router Agents
//     4  Reflection Agents
//     5  Planning Agents
//     6  Reasoning Agents
//   Intermediate  — Architectures that divide the work: planners and executors, supervisors, specialists, hierarchies, collaboration and adaptation.
//     7  Planner-Executor Agents
//     8  Supervisor Agents
//     9  Specialized Agents
//    10  Hierarchical Agents
//    11  Collaborative Agents
//    12  Adaptive Agents
//   Advanced      — Autonomy, self-reflection and self-correction, goals, long horizons, complex system architecture and autonomous research.
//    13  Autonomous Agents
//    14  Self-Reflective Agents
//    15  Self-Correcting Agents
//    16  Goal-Driven Agents
//    17  Long-Running Agents
//    18  Complex Agent Architectures
//    19  Autonomous Research Agents

const agenticAdvancedArchitecturesContent: Record<number, string> = {
1: `# TOPIC 1: ReAct Agents

A ReAct agent thinks out loud before each action. It writes a short piece of reasoning ('I need the order details first'), takes one action such as a tool call, reads what came back, and then reasons again. This cycle repeats until the agent has enough information to answer.
This topic explains the ReAct pattern, what each part contributes, how to build a ReAct agent, and where the pattern works well and where it struggles.

:::definition
**ReAct Agent**
A ReAct (Reasoning + Acting) agent is an agent that interleaves natural-language reasoning steps with actions — typically tool calls — and observations of their results, using each observation to inform the next reasoning step until it produces a final answer.
:::

:::insight
**Why This Matters**
ReAct is the most common starting architecture for tool-using agents. Understanding it explains both why agents can solve multi-step problems and why they sometimes wander, repeat themselves or stop too early.
:::

![Figure 1.1 — A ReAct trace: each thought leads to one action, and each observation feeds the next thought, until the agent can answer.](/agentic_advanced_architectures_images/image_1.png)

**Figure 1.1** — A ReAct trace: each thought leads to one action, and each observation feeds the next thought, until the agent can answer.

:::scenario
**Example — A Refund Eligibility Check**
A ShopKart customer asks whether order SK-40211 can be refunded. As the diagram shows, the agent first reasons that it needs the order details and calls \`get_order\`; the observation says the order was delivered six days ago for ₹4,500. It then reasons that it needs the policy and calls \`get_policy\`, which returns a 10-day window. Its third thought compares six days with ten and concludes the order is eligible. Anyone reading the trace can see exactly why the answer was given.
:::

## 1.1 The Three Parts

| Part | What it is | What it contributes |
|---|---|---|
| Thought | A short written reasoning step | Decides what is missing and what to do next |
| Action | A tool call or a final answer | Gathers facts or changes something in the world |
| Observation | The tool's result, added to the context | Grounds the next thought in real data |

## 1.2 Building a ReAct Agent

Modern models support tool calling directly, so a ReAct agent is a loop: send the conversation and the tool definitions to the model, execute any tool calls it returns, add the results as observations, and repeat. The model's written reasoning may appear as text before its tool calls, or as a separate reasoning output if the model supports one.

**💻 A ReAct Agent with a Prebuilt Helper**

\`\`\`python
from langchain.agents import create_agent

def get_order(order_id: str) -> dict:
    """Look up an order by ID. Returns status, delivery date and amount."""
    return orders_db.fetch(order_id)

def get_policy(category: str) -> dict:
    """Return the refund policy for a product category."""
    return policies[category]

agent = create_agent(
    model="provider:model-name",
    tools=[get_order, get_policy],
    system_prompt=("You are ShopKart's refund assistant. "
                   "Check facts with tools before answering."),
)
result = agent.invoke({"messages": [{"role": "user",
                        "content": "Can I get a refund for SK-40211?"}]})
\`\`\`

:::note
**Note to Remember**
The docstring of each tool is part of the prompt. The model reads it to decide when and how to call the tool, so write it for the model: what the tool does, what each argument means, and what comes back.
:::

## 1.3 Strengths and Weaknesses

| Strength | Weakness |
|---|---|
| Flexible: adapts each step to what it learns | Sequential: one action per step makes long tasks slow |
| Transparent: the trace explains the answer | Myopic: it plans only one step ahead |
| Simple: one loop, one prompt, a list of tools | Can loop, repeat calls or stop before checking enough |
| Works with any tool-calling model | Every step re-sends the growing context, raising cost |

## 1.4 Making ReAct Reliable

- Keep the tool set small and each tool's purpose distinct.
- Tell the agent what it must verify before answering (for example, 'always check the policy').
- Cap the number of steps and detect repeated identical calls.
- Return compact observations; summarise long tool outputs.
- Log the full trace for every run — it is the best debugging tool you have.

:::mistake
**Common Pitfall**
Letting the agent answer from memory when a tool exists. Without an instruction to verify, a model may skip the lookup and guess. State which facts must come from tools.
:::

:::insight
**Real-World Case Study — The ReAct Paper**
In October 2022, researchers from Princeton University and Google published 'ReAct: Synergizing Reasoning and Acting in Language Models' (Yao et al.), later presented at ICLR 2023. They showed that interleaving reasoning traces with actions helped models answer knowledge-intensive questions by consulting a Wikipedia search tool, reducing the hallucination seen when models reasoned without looking anything up. On two interactive decision-making benchmarks, ALFWorld and WebShop, ReAct outperformed imitation-learning and reinforcement-learning methods by absolute success rates of 34 and 10 percentage points respectively, using only one or two examples in the prompt.
:::

## Common Misconceptions

**✗ Misconception:** The thoughts are the model's true inner reasoning.
**✓ Reality:** They are generated text that usually helps, but they are not a guaranteed record of how the model decided.
**✗ Misconception:** ReAct agents plan the whole task.
**✓ Reality:** They decide one step at a time; planning architectures look further ahead.
**✗ Misconception:** More tools make a ReAct agent more capable.
**✓ Reality:** Too many overlapping tools confuse tool selection.

## Topic Summary

- ReAct interleaves thoughts, actions and observations until it can answer.
- Observations ground each next thought in real data.
- It is flexible and transparent but sequential and short-sighted.
- Tool descriptions are part of the prompt; write them for the model.
- Reliability comes from few clear tools, verification rules, step caps and traces.`,

2: `# TOPIC 2: Tool-Using Agents

Tools are how an agent reaches beyond what the model knows: looking up live data, calculating exactly, running code, sending messages, updating records. A tool-using agent is only as good as its tools and the rules around them.
This topic explains how tool calling works, how to design tools a model can use well, how to handle errors, and how to control tools that change things in the world.

:::definition
**Tool-Using Agent**
A tool-using agent is an agent that extends a language model with callable functions — described to the model by a name, a description and a parameter schema — which the model selects and fills in, and which the surrounding system validates, executes and returns results from.
:::

:::insight
**Why This Matters**
Most of an agent's real usefulness, and most of its real risk, lives in its tools. Clear tools make agents accurate; vague tools cause wrong calls; unguarded write tools can cause real damage.
:::

![Figure 2.1 — The model only proposes a tool call; the executor validates, authorises and runs it, and returns the result.](/agentic_advanced_architectures_images/image_2.png)

**Figure 2.1** — The model only proposes a tool call; the executor validates, authorises and runs it, and returns the result.

:::scenario
**Example — A Payroll Helper for a Coimbatore Mill**
A textile mill's HR agent answers staff questions about pay. Its first version had one tool, \`run_sql\`, and the model wrote database queries itself — sometimes slow, once exposing another employee's salary. The redesigned agent has three narrow tools: \`get_my_payslip(month)\`, \`get_leave_balance()\` and \`explain_deduction(code)\`, each automatically limited to the employee who is asking. Wrong answers fell sharply, and the privacy problem disappeared, because the tools could only do what they were designed to do.
:::

## 2.1 How Tool Calling Works

| Step | Who | What happens |
|---|---|---|
| Describe | Developer | Tools are sent to the model as names, descriptions and JSON schemas |
| Select | Model | Returns a structured call: tool name and arguments |
| Validate | Code | Check the arguments against the schema and the user's permissions |
| Execute | Code | Run the tool with a timeout |
| Observe | Code → model | Return the result (or a clear error) as the next message |

## 2.2 Designing Good Tools

- One clear job per tool, named with a verb: \`search_orders\`, \`create_ticket\`.
- Typed, well-described parameters; use enums for fixed choices.
- Short, structured results — only what the model needs next.
- Scope built in: the tool, not the model, enforces whose data can be read.
- Helpful errors: \`No order SK-4021 found; order IDs have 5 digits\` rather than \`Error 404\`.

**💻 A Well-Described Tool**

\`\`\`python
from typing import Literal
from langchain_core.tools import tool

@tool
def search_orders(customer_id: str,
                  status: Literal["pending", "shipped",
                                  "delivered", "returned"] | None = None,
                  limit: int = 5) -> list[dict]:
    """Find a customer's recent orders, newest first.

    Args:
        customer_id: the ShopKart customer ID, e.g. 'C-10293'.
        status: optional filter by order status.
        limit: maximum orders to return (1-20).
    Returns: order_id, date, status and amount (INR) for each order.
    """
    return orders_db.search(customer_id, status=status, limit=min(limit, 20))
\`\`\`

## 2.3 Read, Compute and Write Tools

| Kind | Examples | Controls |
|---|---|---|
| Read | Search, order lookup, document retrieval | Scope to the user; limit result size |
| Compute | Calculator, code sandbox, date arithmetic | Sandbox; time and memory limits |
| Write | Refunds, emails, record updates | Approval above thresholds; idempotency keys; audit log |

:::note
**Note to Remember**
The model never executes anything itself. It only produces a request. Every guarantee — permissions, limits, approvals, logging — must be enforced in the code that receives the request.
:::

## 2.4 Connecting Tools Through Standard Protocols

As organisations build many agents, writing custom integrations for every tool in every agent becomes costly. Standard protocols such as the Model Context Protocol (MCP), which Anthropic open-sourced in November 2024, let a tool be exposed once by a server and used by any compatible agent. The design principles above still apply: a tool reached through a protocol still needs a clear description, a narrow scope and proper controls.

:::mistake
**Common Pitfall**
Giving an agent a general-purpose tool such as 'run any SQL' or 'call any URL'. It is flexible, but it moves all safety decisions into the model. Prefer narrow tools whose limits are enforced in code.
:::

:::insight
**Real-World Case Study — Toolformer**
In February 2023, researchers at Meta AI published 'Toolformer: Language Models Can Teach Themselves to Use Tools' (Schick et al.). They showed that a language model could learn, from a handful of demonstrations, when to call external tools — a calculator, a question-answering system, a search engine, a translation system and a calendar — what arguments to pass, and how to use the results. The 6.7-billion-parameter Toolformer model substantially improved on tasks such as arithmetic and factual lookups, often matching much larger models that had no tools. The work helped establish tool calling as a core capability that model providers then built directly into their products.
:::

## Common Misconceptions

**✗ Misconception:** The model runs the tools.
**✓ Reality:** The model only proposes calls; your code validates and executes them.
**✗ Misconception:** A powerful general tool is better than several narrow ones.
**✓ Reality:** Narrow tools are easier for the model to use correctly and far safer.
**✗ Misconception:** Tool errors should be hidden from the model.
**✓ Reality:** Clear error messages let the model correct its next call.

## Topic Summary

- Tools extend agents with live data, exact computation and actions.
- The model selects and fills in calls; code validates, authorises and executes.
- Good tools have one job, typed parameters, short results and helpful errors.
- Write tools need approvals, idempotency and audit logs.
- Standard protocols make tools reusable across agents without removing the need for controls.`,

3: `# TOPIC 3: Router Agents

A router agent decides where a request should go before any real work is done. It might send a simple question to a small, cheap model, a complex one to a larger model, a document question to a retrieval pipeline, and a sensitive complaint to a person. Routing is one of the simplest ways to make an agent system both better and cheaper.
This topic covers what routers decide, the ways to build them, how to measure them, and how to fail safely.

:::definition
**Router Agent**
A router agent is a component that classifies each incoming request and dispatches it to one of several downstream handlers — models, pipelines, specialist agents or humans — according to the request's type, difficulty, risk or cost profile.
:::

:::insight
**Why This Matters**
A single path for every request either overspends on easy questions or underperforms on hard ones. Routing matches each request to the right handler, which improves quality, cuts cost and keeps sensitive cases with people.
:::

![Figure 3.1 — A router sends each request to the cheapest handler that can do the job well — or to a human when unsure.](/agentic_advanced_architectures_images/image_3.png)

**Figure 3.1** — A router sends each request to the cheapest handler that can do the job well — or to a human when unsure.

:::scenario
**Example — Routing at a Chennai Accounting Firm**
An accounting firm's client assistant receives about 3,000 questions a month. A router checks each one: office hours and document checklists go to a small model; GST and TDS interpretation questions go to a retrieval pipeline over the firm's approved notes; requests to prepare calculations go to a specialist agent with a calculator tool; anything mentioning notices, penalties or disputes goes to a partner. After three months, 62% of questions were handled by the small model, monthly model spend fell by more than half, and client satisfaction rose because complex questions were answered more carefully.
:::

## 3.1 What a Router Can Decide

| Decision | Routes to | Example |
|---|---|---|
| Topic | Specialist pipelines or agents | Billing vs. technical vs. legal |
| Difficulty | Small or large model | FAQ vs. multi-step reasoning |
| Data needed | Retrieval pipeline or live tools | Policy question vs. order status |
| Risk | Automated path or human | Routine request vs. complaint about fraud |
| Language | Language-specific handling | Tamil, Hindi or English replies |

## 3.2 Ways to Build a Router

| Method | Strengths | Weaknesses |
|---|---|---|
| Rules and keywords | Fast, free, transparent | Brittle with varied phrasing |
| Embedding similarity | Handles paraphrases; no model call | Needs good example sets per route |
| Trained classifier | Accurate, cheap at run time | Needs labelled data and retraining |
| Small LLM with structured output | Flexible; easy to change | Adds latency and a small cost |

**💻 A Two-Stage Router**

\`\`\`python
from typing import Literal
from pydantic import BaseModel

class RouteDecision(BaseModel):
    route: Literal["small_model", "rag", "calc_agent", "partner"]
    confidence: float

SENSITIVE = ("notice", "penalty", "dispute", "raid", "summons")

def route(question: str) -> str:
    if any(word in question.lower() for word in SENSITIVE):   # stage 1: rules
        return "partner"
    d = router_llm.with_structured_output(RouteDecision).invoke(
        f"Choose the route for this client question:\\n{question}")
    return d.route if d.confidence >= 0.75 else "partner"         # stage 2: model
\`\`\`

## 3.3 Measuring a Router

- Routing accuracy on a labelled test set, per route.
- Cost and latency per route, and overall.
- Quality of final answers per route — a cheap route that fails often is not cheap.
- Share of requests going to the fallback; a rising share signals drift.

:::note
**Note to Remember**
Routing errors are asymmetric. Sending an easy question to a large model wastes money; sending a hard or sensitive one to a small model can produce a wrong or harmful answer. Set thresholds so that uncertain cases go to the safer route.
:::

:::mistake
**Common Pitfall**
Evaluating a router only on classification accuracy. What matters is the quality and cost of the final answers. Measure end-to-end results per route.
:::

:::insight
**Real-World Case Study — RouteLLM**
In July 2024, researchers from UC Berkeley's LMSYS group and Anyscale released RouteLLM, an open-source framework for routing between a strong, expensive model and a weaker, cheaper one. They trained routers on human preference data from the Chatbot Arena platform, learning which queries genuinely needed the strong model. Compared with sending every query to GPT-4, their routers cut costs by over 85% on the MT Bench benchmark, 45% on MMLU and 35% on GSM8K while still achieving 95% of GPT-4's performance. The work, later published at ICLR 2025, showed that most everyday queries do not need the most capable model.
:::

## Common Misconceptions

**✗ Misconception:** Routing is only about saving money.
**✓ Reality:** It also improves quality and keeps risky cases with people.
**✗ Misconception:** The router must be a powerful model.
**✓ Reality:** Rules, embeddings or small classifiers are often enough.
**✗ Misconception:** A router is set up once.
**✓ Reality:** Request mixes change; routers need monitoring and retraining.

## Topic Summary

- Routers send each request to the most suitable handler.
- They can route on topic, difficulty, data needs, risk or language.
- Build with rules, embeddings, classifiers or a small LLM — often combined.
- Measure end-to-end answer quality and cost per route.
- When uncertain, route to the safer handler.`,

4: `# TOPIC 4: Reflection Agents

A reflection agent checks its own work before handing it over. It produces a draft, critiques the draft against clear criteria, and revises it using the critique. This mirrors how people improve writing or code: the first attempt is rarely the best.
This topic covers the generate–critique–revise loop, how to write useful critiques, where external feedback fits, and when reflection is worth its cost.

:::definition
**Reflection Agent**
A reflection agent is an agent architecture in which a generation step produces a candidate output, a critique step evaluates it against criteria or feedback and produces specific improvement instructions, and a revision step incorporates that critique — repeating until the output passes or a round limit is reached.
:::

:::insight
**Why This Matters**
Many agent outputs — reports, emails, code, extracted data — improve markedly with one or two rounds of focused critique. Reflection is also one of the easiest quality improvements to add. But unfocused reflection wastes tokens and can make outputs worse.
:::

![Figure 4.1 — A draft is critiqued against a rubric, often with external signals such as tests; the loop revises until the draft passes or the round limit is reached.](/agentic_advanced_architectures_images/image_4.png)

**Figure 4.1** — A draft is critiqued against a rubric, often with external signals such as tests; the loop revises until the draft passes or the round limit is reached.

:::scenario
**Example — Customer Replies at an Insurance Broker**
A Hyderabad insurance broker's agent drafts replies to claim queries. A critique step checks each draft against a five-point rubric: correct policy number, accurate claim status from the system, no promise of approval, a clear next step, and a polite tone. In testing, 24% of first drafts failed at least one point — most often by implying a claim would be approved. After one revision round, the failure rate fell to 4%, and the remaining failures went to a human.
:::

## 4.1 The Loop

| Step | Input | Output |
|---|---|---|
| Generate | Task, context | Draft |
| Critique | Draft, rubric, external signals | Pass/fail and specific fixes |
| Revise | Draft, critique | Improved draft |
| Stop | Critique result, round count | Final output or hand-off to a human |

**💻 A Reflection Loop**

\`\`\`python
from pydantic import BaseModel

class Critique(BaseModel):
    passed: bool
    problems: list[str]          # specific, actionable

RUBRIC = """1. Policy number matches the record.
2. Claim status matches the system exactly.
3. No promise that the claim will be approved.
4. States one clear next step.
5. Polite, plain English."""

def reflect_and_reply(query, record, max_rounds=2):
    draft = writer.invoke(reply_prompt(query, record)).content
    for _ in range(max_rounds):
        c = critic.with_structured_output(Critique).invoke(
            f"Check this reply against the rubric.\\n{RUBRIC}\\n"
            f"Record: {record}\\nReply: {draft}")
        if c.passed:
            return draft
        draft = writer.invoke(revise_prompt(draft, c.problems)).content
    return send_to_human(query, draft)
\`\`\`

## 4.2 Writing Useful Critiques

- Critique against an explicit rubric, not 'is this good?'.
- Ask for specific problems with locations, not general impressions.
- Give the critic the facts it needs to check against (the record, the source).
- Use a different prompt — or a different model — for critique than for generation.
- Return structured output so the loop can decide automatically.

## 4.3 External Feedback

Reflection is strongest when the critique is grounded in something outside the model: a failing unit test, a schema validation error, a calculation that does not match, a source that contradicts a claim. These signals are objective, and the model can act on them precisely. Reflection based only on the model re-reading its own work is weaker and can talk itself into changing correct answers.

:::note
**Note to Remember**
Keep a short memory of lessons from failed attempts — 'the policy number format is POL-######' — and include it in later attempts. This turns individual corrections into lasting improvement.
:::

:::mistake
**Common Pitfall**
Unlimited reflection rounds. Quality usually plateaus after one or two rounds, while cost keeps rising. Cap the rounds and hand remaining failures to a person.
:::

:::insight
**Real-World Case Study — Reflexion**
In March 2023, researchers from Northeastern University, MIT and Princeton published 'Reflexion: Language Agents with Verbal Reinforcement Learning' (Shinn et al.). Instead of updating model weights, a Reflexion agent writes a short verbal reflection after a failed attempt — for example, why a piece of code failed its tests — stores it in memory and uses it on the next try. On the HumanEval coding benchmark, the approach reached 91% pass@1, compared with 80% reported for GPT-4 at the time. The gains were largest where feedback was concrete, such as test results, which is why grounded feedback matters so much in reflection design.
:::

## Common Misconceptions

**✗ Misconception:** Asking a model to review its work always improves it.
**✓ Reality:** Without a clear rubric or external signal, reflection can make correct outputs worse.
**✗ Misconception:** More reflection rounds mean better quality.
**✓ Reality:** Gains usually stop after one or two rounds.
**✗ Misconception:** The same prompt can generate and critique.
**✓ Reality:** A separate critique prompt or model finds more problems.

## Topic Summary

- Reflection agents generate, critique against criteria, and revise.
- Useful critiques are rubric-based, specific and structured.
- External signals such as tests and validations make reflection far stronger.
- Keep lessons from failures to improve future attempts.
- Cap rounds; send remaining failures to a person.`,

5: `# TOPIC 5: Planning Agents

A planning agent works out the steps before it starts. Instead of choosing one action at a time, it writes a plan — verify this, then check that, then create this record — and executes it, revising the plan when something unexpected happens. Planning helps with tasks that have many steps, dependencies between steps, or a need to use resources carefully.
This topic covers what a good plan contains, how planning agents execute and re-plan, the trade-offs against step-by-step agents, and how to keep plans reliable.

:::definition
**Planning Agent**
A planning agent is an agent that first decomposes a goal into an explicit sequence or graph of steps, then executes those steps, monitoring results and revising the remaining plan when outcomes differ from expectations.
:::

:::insight
**Why This Matters**
Step-by-step agents can lose track of long tasks, repeat work or miss dependencies. An explicit plan gives the agent — and the people supervising it — a shared view of what will happen, which makes long tasks more reliable, efficient and reviewable.
:::

![Figure 5.1 — The agent writes a plan, executes it step by step, and re-plans when a step fails.](/agentic_advanced_architectures_images/image_5.png)

**Figure 5.1** — The agent writes a plan, executes it step by step, and re-plans when a step fails.

:::scenario
**Example — Supplier Onboarding**
A manufacturer's procurement agent onboards new suppliers. For each supplier it writes a four-step plan, as the diagram shows: verify the GSTIN, check bank details, create the vendor record, send a welcome email. For one supplier, the bank check failed because the account name did not match the registered business name. Rather than stopping or pushing on, the agent re-planned: it inserted a step asking the supplier to confirm the account name, paused the remaining steps, and resumed when the supplier replied.
:::

## 5.1 What a Good Plan Contains

- Numbered steps, each a concrete action with a clear result.
- Dependencies: which steps need the results of which.
- Success checks for each step.
- Points where a person must approve before continuing.
- An expected cost or time, so overruns can be detected.

**💻 Structured Plan Output**

\`\`\`python
from pydantic import BaseModel

class Step(BaseModel):
    id: int
    action: str                  # e.g. "verify_gstin"
    inputs: dict
    depends_on: list[int] = []
    needs_approval: bool = False

class Plan(BaseModel):
    goal: str
    steps: list[Step]

plan = planner.with_structured_output(Plan).invoke(
    f"Goal: onboard supplier {supplier['name']}. Available actions: {ACTIONS}. "
    "Write the minimum steps needed.")
validate_plan(plan, allowed_actions=ACTIONS, max_steps=8)
\`\`\`

## 5.2 Execute, Monitor, Re-plan

After each step, the agent compares the result with what the plan expected. If it matches, execution continues. If not, the agent re-plans the remaining steps using what it has learned, rather than restarting. Re-planning is where planning agents earn their value — a plan that cannot change is just a brittle script.

| Outcome of a step | Response |
|---|---|
| Succeeded as expected | Continue with the next step |
| Temporary failure | Retry, then re-plan if it persists |
| Unexpected result | Re-plan the remaining steps with the new information |
| Blocked by missing input | Insert a step to obtain it; pause if waiting for a person |

## 5.3 Planning vs. Step-by-Step

| Aspect | Step-by-step (ReAct) | Plan first |
|---|---|---|
| Model calls | One per step, each with full context | One plan call, then lighter execution calls |
| Handling surprises | Natural — decides each step afresh | Needs explicit re-planning |
| Visibility | Only the current step | The whole intended path |
| Best for | Short, exploratory tasks | Long tasks with dependencies |

:::note
**Note to Remember**
Validate plans in code before running them: only allowed actions, no duplicates, a sensible number of steps, and approval flags on risky actions. Plans are model outputs and can be wrong.
:::

:::mistake
**Common Pitfall**
Over-detailed plans for uncertain tasks. If the early steps will reveal information that changes everything, plan only a few steps ahead and re-plan often.
:::

:::insight
**Real-World Case Study — ReWOO**
In May 2023, researchers published 'ReWOO: Decoupling Reasoning from Observations for Efficient Augmented Language Models' (Xu et al.). Instead of alternating thought and action at every step as ReAct does, ReWOO had a planner write the whole plan up front, with placeholders for tool results, then had workers execute the tool calls and a solver combine the evidence. Because the model did not need to re-read a growing history at every step, the paper reported about five times better token efficiency and a four-point accuracy improvement on the HotpotQA benchmark. It became a reference point for plan-first agent designs.
:::

## Common Misconceptions

**✗ Misconception:** A plan should be followed exactly.
**✓ Reality:** Plans are hypotheses; re-planning on new information is essential.
**✗ Misconception:** Planning always beats step-by-step agents.
**✓ Reality:** For short or exploratory tasks, step-by-step is simpler and just as good.
**✗ Misconception:** A plan from a strong model can be trusted.
**✓ Reality:** Validate every plan in code before execution.

## Topic Summary

- Planning agents write explicit steps before acting.
- Good plans include dependencies, success checks and approval points.
- Execution is monitored; the remaining plan is revised when results differ.
- Plan-first designs save tokens and give visibility on long tasks.
- Validate plans in code, and plan less far ahead when tasks are uncertain.`,

6: `# TOPIC 6: Reasoning Agents

Some tasks need careful thinking: working through a tax calculation, diagnosing a system failure, comparing contract clauses. A reasoning agent spends extra effort thinking before it answers or acts — writing out steps, trying several approaches, or using a model trained to reason at length.
This topic covers the main ways agents reason, when extra reasoning pays off, how to combine reasoning with verification, and how to control its cost.

:::definition
**Reasoning Agent**
A reasoning agent is an agent that allocates additional computation to intermediate reasoning before producing an answer or action — through explicit step-by-step reasoning, sampling and comparing multiple reasoning paths, or using models trained to produce extended internal reasoning — often combined with checks on the result.
:::

:::insight
**Why This Matters**
For hard problems, the difference between a quick answer and a reasoned one can be the difference between wrong and right. But reasoning costs time and tokens, so an agent should reason hard only where errors are costly.
:::

![Figure 6.1 — Reasoning methods trade speed and cost for accuracy on hard tasks; match the method to the task.](/agentic_advanced_architectures_images/image_6.png)

**Figure 6.1** — Reasoning methods trade speed and cost for accuracy on hard tasks; match the method to the task.

:::scenario
**Example — TDS Calculations for Contractors**
A payroll agent computes tax deducted at source on contractor payments. With direct answers, it got about one in eight complex cases wrong — usually by applying the wrong threshold. Switching those cases to a reasoning model, and having the agent recompute the final figure with a calculator tool, eliminated the errors in testing. Simple cases still use a fast model, so average latency rose only slightly while accuracy on hard cases became dependable.
:::

## 6.1 Reasoning Methods

| Method | How it works | Cost |
|---|---|---|
| Direct answer | Answer immediately | Lowest |
| Chain of thought | Write intermediate steps, then answer | Low to moderate |
| Self-consistency | Sample several reasoning paths; take the majority answer | Several times the base cost |
| Reasoning model | Model trained to think at length internally before answering | Moderate to high; adjustable effort |
| Reason and verify | Reason, then check with a tool, test or recomputation | Adds one verification step |

## 6.2 Self-Consistency in Practice

**💻 Majority Vote over Several Samples**

\`\`\`python
from collections import Counter
from langchain.chat_models import init_chat_model

sampler = init_chat_model("provider:model-name", temperature=0.8)   # varied samples

def solve_with_vote(problem: str, n: int = 5) -> str:
    answers = []
    for _ in range(n):
        out = sampler.invoke(f"Solve step by step, then give FINAL: <answer>.\\n{problem}")
        answers.append(extract_final(out.content))
    answer, votes = Counter(answers).most_common(1)[0]
    if votes <= n // 2:                      # no clear majority
        return escalate(problem, answers)
    return answer
\`\`\`

:::note
**Note to Remember**
Disagreement between samples is useful information. When several reasoning paths give different answers, the problem is genuinely hard or ambiguous — a good signal to escalate or verify rather than pick one.
:::

## 6.3 Deciding How Hard to Think

- Classify difficulty first; reserve heavy reasoning for hard or high-stakes cases.
- Use the reasoning-effort settings many models provide, rather than one fixed level.
- Prefer verification with tools for anything computable — reasoning is not a calculator.
- Track accuracy and cost by difficulty band, and adjust.

## 6.4 Reasoning in Agent Loops

In an agent, reasoning happens at every decision: which tool to call, whether the evidence is enough, whether to stop. Reasoning models tend to choose tools more carefully and recover better from errors, but each step is slower. A common design is to use a reasoning model for planning and critical decisions, and faster models for routine steps such as extraction and formatting.

:::mistake
**Common Pitfall**
Trusting a long reasoning chain because it looks thorough. Long, confident reasoning can still contain an early error that everything else builds on. Verify key figures and facts independently.
:::

:::insight
**Real-World Case Study — Reasoning Models**
In September 2024, OpenAI released o1, a model trained with reinforcement learning to produce a long internal chain of thought before answering. On problems from the 2024 American Invitational Mathematics Examination (AIME), OpenAI reported that GPT-4o solved on average 12% of problems, while o1 averaged 74% with a single attempt per problem. Other developers followed with their own reasoning models, and adjustable reasoning effort became a standard setting. The results showed how much extra thinking at answer time can help on hard problems — and why agents now choose how much to reason for each step.
:::

## Common Misconceptions

**✗ Misconception:** More reasoning is always better.
**✓ Reality:** On simple tasks it adds cost and delay without improving results.
**✗ Misconception:** Visible reasoning proves the answer is right.
**✓ Reality:** Reasoning can be fluent and still wrong; verify key results.
**✗ Misconception:** Reasoning models replace tools.
**✓ Reality:** For exact facts and calculations, tools are still more reliable.

## Topic Summary

- Reasoning agents spend extra computation thinking before acting.
- Methods range from chain of thought to self-consistency and reasoning models.
- Use heavy reasoning only for hard or high-stakes cases.
- Combine reasoning with verification by tools, tests or recomputation.
- Treat disagreement between reasoning paths as a signal to escalate.`,

7: `# TOPIC 1: Planner-Executor Agents

A planner-executor agent splits thinking from doing. A capable model writes a plan once; simpler, cheaper components carry out the steps. The planner is consulted again only if something goes wrong or the results show that the plan needs to change.
This topic covers the roles in the architecture, plans as task graphs, parallel execution, re-planning, and when the split is worth making.

:::definition
**Planner-Executor Agent**
A planner-executor agent is an architecture in which a planning component (usually a more capable model) produces a structured plan — often a graph of tasks with dependencies — and a separate execution component (tools, code or smaller models) carries out the tasks, with a joiner or re-planner that assembles results and revises the plan when needed.
:::

:::insight
**Why This Matters**
Calling a large model for every small step is slow and expensive. Separating planning from execution lets the expensive model do what it is best at — deciding what to do — while cheap components do the work, often in parallel.
:::

![Figure 1.1 — The planner writes a task graph; executors run independent tasks in parallel; the joiner answers or triggers a re-plan.](/agentic_advanced_architectures_images/image_7.png)

**Figure 1.1** — The planner writes a task graph; executors run independent tasks in parallel; the joiner answers or triggers a re-plan.

:::scenario
**Example — Import Cost Estimates**
A Tirupur garment exporter's agent estimates landed costs for imported machinery. For a request comparing two machines, the planner writes four tasks: fetch the price of machine A, fetch the price of machine B, fetch the USD-to-INR rate, and compare. The first three do not depend on each other, so the executor runs them at the same time; the comparison waits for all three. The whole answer takes about five seconds instead of fourteen, and the large model is called only twice — to plan and to write the final comparison.
:::

## 1.1 The Roles

| Role | Does | Typically uses |
|---|---|---|
| Planner | Decomposes the request into tasks and dependencies | A capable model with structured output |
| Executor | Runs each task | Tools, code or a small model |
| Joiner | Checks results; answers or asks for a new plan | A capable model, or code for simple joins |

## 1.2 Plans as Task Graphs

**💻 A Task Graph and a Parallel Executor**

\`\`\`python
import asyncio
from pydantic import BaseModel

class Task(BaseModel):
    id: str
    tool: str
    args: dict
    depends_on: list[str] = []

class TaskGraph(BaseModel):
    tasks: list[Task]

async def execute(graph: TaskGraph) -> dict:
    results, pending = {}, {t.id: t for t in graph.tasks}
    while pending:
        ready = [t for t in pending.values() if all(d in results for d in t.depends_on)]
        if not ready:
            raise ValueError("Cycle or missing dependency in plan")
        outs = await asyncio.gather(
            *[run_tool(t.tool, resolve(t.args, results)) for t in ready])
        for t, out in zip(ready, outs):
            results[t.id] = out
            del pending[t.id]
    return results
\`\`\`

:::note
**Note to Remember**
The \`resolve()\` step replaces references such as \`$t1\` in a task's arguments with the actual result of task \`t1\`. This is how later tasks use earlier results without asking the planner again.
:::

## 1.3 Re-planning

- Re-plan when a task fails after retries, returns something unexpected, or reveals new information.
- Give the planner the original goal, the completed results and the specific failure.
- Keep completed results; re-plan only the remaining work.
- Limit the number of re-plans, then hand over to a person.

## 1.4 When to Use Planner-Executor

| Use it when | Prefer a step-by-step agent when |
|---|---|
| Tasks have several independent parts | Each step depends heavily on the last result |
| Cost or latency matter | The task is short and exploratory |
| Plans need review before execution | Flexibility matters more than efficiency |
| Execution can be done by tools or small models | Every step needs careful judgement |

:::mistake
**Common Pitfall**
Letting executors improvise. If an executor is itself a free-running model, it may drift from the plan. Keep executors narrow: run the given task with the given inputs and report back.
:::

:::insight
**Real-World Case Study — LLMCompiler**
In December 2023, researchers at UC Berkeley published 'An LLM Compiler for Parallel Function Calling' (Kim et al.), later presented at ICML 2024. Drawing on how classical compilers schedule instructions, LLMCompiler used an LLM planner to produce a graph of function calls with their dependencies, a task-fetching unit to dispatch calls as soon as their inputs were ready, and an executor to run independent calls in parallel. Compared with a sequential ReAct agent, the authors reported latency speedups of up to 3.7 times, cost savings of up to 6.7 times and accuracy improvements of up to about 9%.
:::

## Common Misconceptions

**✗ Misconception:** The executor needs to be as smart as the planner.
**✓ Reality:** Execution is usually simple; tools, code or small models are enough.
**✗ Misconception:** A plan is written once and never changes.
**✓ Reality:** Re-planning on failure or new information is part of the design.
**✗ Misconception:** Parallel execution happens automatically.
**✓ Reality:** Only tasks with no dependencies between them can run in parallel.

## Topic Summary

- Planner-executor agents separate deciding from doing.
- Plans are task graphs with explicit dependencies.
- Independent tasks run in parallel; later tasks use earlier results.
- A joiner answers or triggers a limited number of re-plans.
- Keep executors narrow so they follow the plan.`,

8: `# TOPIC 2: Supervisor Agents

A supervisor agent manages a small team of worker agents. It receives the task, decides which worker should act next, gives that worker a focused instruction, reviews what comes back, and decides whether to continue or finish. Workers do not talk to each other directly — everything goes through the supervisor.
This topic covers the supervisor's responsibilities, how to implement the pattern, how to keep track of progress, and the pattern's limits.

:::definition
**Supervisor Agent**
A supervisor agent is a coordinating agent that decomposes a task, delegates sub-tasks to specialised worker agents one or more at a time, receives and evaluates their results, maintains the overall plan and progress, and decides when the task is complete.
:::

:::insight
**Why This Matters**
A single agent with every tool and instruction becomes confused as the task grows. A supervisor keeps each worker's job small and focused while one component retains the big picture — a structure that is easy to understand, debug and extend.
:::

![Figure 2.1 — A supervisor assigns tasks to specialised workers, receives their results, and keeps a ledger of facts, plan and progress.](/agentic_advanced_architectures_images/image_8.png)

**Figure 2.1** — A supervisor assigns tasks to specialised workers, receives their results, and keeps a ledger of facts, plan and progress.

:::scenario
**Example — A Market Report for a Kochi Spice Exporter**
An exporter asks for a two-page report on cardamom demand in the Gulf. The supervisor sends the research agent to gather recent trade news, then the data analyst agent to summarise export volumes from a spreadsheet. The writer agent drafts the report from both results, and the reviewer agent checks figures against the sources. The reviewer finds a volume quoted in the wrong unit, so the supervisor sends the draft back to the writer with the correction before finishing. Each worker saw only what it needed.
:::

## 2.1 The Supervisor's Responsibilities

- Understand the task and keep a short plan.
- Choose the next worker and write it a specific instruction.
- Evaluate each result: accept, ask for a fix, or change the plan.
- Track progress and detect when the team is stuck.
- Decide when the task is done and assemble the final answer.

## 2.2 Implementing a Supervisor

**💻 A Supervisor That Routes with Command**

\`\`\`python
from typing import Literal
from pydantic import BaseModel
from langgraph.graph import StateGraph, MessagesState, START
from langgraph.types import Command

WORKERS = ["researcher", "analyst", "writer", "reviewer"]

class Next(BaseModel):
    next: Literal["researcher", "analyst", "writer", "reviewer", "FINISH"]
    instruction: str

def supervisor(state: MessagesState) -> Command[
        Literal["researcher", "analyst", "writer", "reviewer", "__end__"]]:
    d = boss_llm.with_structured_output(Next).invoke(
        [{"role": "system", "content": SUPERVISOR_PROMPT}] + state["messages"])
    if d.next == "FINISH":
        return Command(goto="__end__")
    return Command(goto=d.next,
                   update={"messages": [{"role": "user", "content": d.instruction,
                                         "name": "supervisor"}]})

def make_worker(name, agent):
    def run(state: MessagesState) -> Command[Literal["supervisor"]]:
        out = agent.invoke({"messages": state["messages"][-1:]})    # focused input
        return Command(goto="supervisor", update={"messages": [
            {"role": "assistant", "name": name,
             "content": out["messages"][-1].content}]})
    return run

builder = StateGraph(MessagesState)
builder.add_node("supervisor", supervisor)
for name in WORKERS:
    builder.add_node(name, make_worker(name, AGENTS[name]))
builder.add_edge(START, "supervisor")
graph = builder.compile()
\`\`\`

:::note
**Note to Remember**
Give each worker only the instruction and the context it needs, not the whole conversation. Focused inputs make workers more accurate and keep costs down.
:::

## 2.3 Tracking Progress

| Record | Contains | Used for |
|---|---|---|
| Task ledger | Known facts, assumptions, the current plan | Keeping the big picture stable |
| Progress ledger | Who did what, results, open issues | Choosing the next worker |
| Stall counter | Rounds without progress | Triggering re-planning or escalation |

## 2.4 Limits of the Pattern

| Limit | Mitigation |
|---|---|
| The supervisor is a bottleneck | Allow parallel delegation for independent sub-tasks |
| Every hop adds latency and cost | Keep worker count small; let workers finish multi-step jobs |
| Supervisor errors affect everything | Use a capable model for the supervisor; log every decision |
| Large teams overwhelm one supervisor | Move to a hierarchy of supervisors |

:::mistake
**Common Pitfall**
Workers that also try to coordinate. If a worker starts deciding what the team should do next, the design becomes unpredictable. Workers do their job and report; the supervisor decides.
:::

:::insight
**Real-World Case Study — Magentic-One**
In November 2024, Microsoft Research released Magentic-One, an open-source multi-agent system built around a lead Orchestrator agent. The Orchestrator directed four specialised agents — a WebSurfer operating a browser, a FileSurfer reading local files, a Coder writing programs and a ComputerTerminal executing them — while maintaining a task ledger of facts, guesses and plans and a progress ledger tracking whether the task was advancing or stuck. When progress stalled, it revised its plan. Microsoft reported that the system performed competitively on demanding agent benchmarks such as GAIA, AssistantBench and WebArena without modifying its core design for each one.
:::

## Common Misconceptions

**✗ Misconception:** Workers should see everything the supervisor sees.
**✓ Reality:** Focused context makes workers better and cheaper.
**✗ Misconception:** A supervisor can manage any number of workers.
**✓ Reality:** Beyond a handful, decisions degrade; use hierarchy.
**✗ Misconception:** The supervisor only routes.
**✓ Reality:** It also plans, evaluates results and detects when the team is stuck.

## Topic Summary

- A supervisor plans, delegates, evaluates and decides when to finish.
- Workers receive focused instructions and report back.
- Ledgers of facts, plan and progress keep the supervisor on track.
- \`Command\`-based routing makes the pattern straightforward in a graph.
- Watch for bottlenecks and move to a hierarchy for large teams.`,

9: `# TOPIC 3: Specialized Agents

A specialized agent is built to do one kind of work very well: reviewing GST invoices, triaging insurance claims, answering questions about one product line. It is narrowed by its instructions, tools, knowledge and guardrails, and sometimes by a model chosen or tuned for its domain.
This topic covers the five levers of specialization, how to decide the scope of a specialist, how to evaluate one, and how specialists fit into larger systems.

:::definition
**Specialized Agent**
A specialized agent is an agent configured for a bounded domain or task type through targeted instructions, a restricted and domain-specific tool set, curated knowledge sources, appropriate model selection and domain guardrails, so that it performs that task more accurately and safely than a general-purpose agent.
:::

:::insight
**Why This Matters**
General agents are broad but shallow. In real businesses, accuracy, terminology and rules matter — a GST agent must know which rate applies and cite the rule. Specialization is how agents move from impressive demos to dependable daily work.
:::

![Figure 3.1 — A specialist is a general model narrowed by five choices: instructions, tools, knowledge, model and guardrails.](/agentic_advanced_architectures_images/image_9.png)

**Figure 3.1** — A specialist is a general model narrowed by five choices: instructions, tools, knowledge, model and guardrails.

:::scenario
**Example — A GST Compliance Agent**
A Chennai accounting firm built the agent shown in the diagram. Its instructions define the role, what it must refuse (filing returns, giving opinions on disputes), and a fixed answer format with a cited rule. Its tools look up GSTINs, fetch HSN rates and parse invoices. Its knowledge comes from the GST acts, recent circulars and the firm's own notes. It uses a mid-sized model, and its guardrails require a citation for every rate and a partner's approval before anything is sent to a client. In review, partners accepted 91% of its draft answers unchanged, compared with 58% for the general assistant the firm had tried before.
:::

## 3.1 The Five Levers

| Lever | What to specialise | Example |
|---|---|---|
| Instructions | Role, scope, refusals, output format | 'Answer only GST questions; always cite the section' |
| Tools | Narrow, domain-specific actions | HSN rate lookup, GSTIN validation |
| Knowledge | Curated sources for retrieval | Acts, circulars, internal notes |
| Model | Size, provider, fine-tuning | Smaller fine-tuned model for classification |
| Guardrails | Checks on inputs and outputs | Citation required; approval before sending |

## 3.2 Choosing the Scope

- Specialise around a task people already recognise as a job: 'invoice checking', 'claims triage'.
- Keep the scope narrow enough to write a clear test set for it.
- List what is out of scope and what the agent should do instead (hand off, refuse, escalate).
- Split an agent when its instructions start to contain unrelated sections.

**💻 A Specialist Defined as Configuration**

\`\`\`python
GST_AGENT = {
    "name": "gst_compliance",
    "description": ("Answers GST rate, ITC and invoice-compliance "
                    "questions with citations."),
    "system_prompt": open("prompts/gst.md").read(),
    "tools": [lookup_gstin, hsn_rate, parse_invoice],
    "retriever": kb.as_retriever(filter={"domain": "gst"}),
    "model": "provider:mid-size-model",
    "output_checks": [must_cite_section, no_filing_instructions],
    "out_of_scope": "Hand off to a partner for disputes, notices or filings.",
}
\`\`\`

:::note
**Note to Remember**
The description field matters when specialists are part of a larger system. Routers and supervisors choose specialists by reading these descriptions, so write them as precisely as tool descriptions.
:::

## 3.3 Evaluating a Specialist

| Measure | How |
|---|---|
| Task accuracy | Expert-labelled test set drawn from real cases |
| Refusal correctness | Out-of-scope questions it should decline or hand off |
| Grounding | Share of answers citing a correct source |
| Acceptance rate | Share of outputs experts accept without edits |

## 3.4 Specialists in a Larger System

Specialists are building blocks. A router or supervisor sends each request to the right specialist, and each specialist can be improved, tested and deployed independently. This modularity is one of the main reasons organisations move from a single general agent to a set of specialists.

:::mistake
**Common Pitfall**
Building many specialists before one works well. Each specialist needs its own test set, knowledge upkeep and monitoring. Start with the one that has the most value and the clearest scope.
:::

:::insight
**Real-World Case Study — ChemCrow**
In April 2023, researchers from EPFL and the University of Rochester published ChemCrow (Bran et al.), a chemistry agent that combined a general language model with 18 expert-designed tools for tasks such as looking up molecules, predicting reactions and checking safety. With these tools, the agent planned syntheses of an insect repellent and three organocatalysts, which were then carried out on IBM's cloud-connected robotic chemistry platform. Expert chemists judged ChemCrow's answers considerably better than those of the same model without the specialist tools — showing how much specialization through tools and domain rules adds to a general model.
:::

## Common Misconceptions

**✗ Misconception:** A specialist needs a custom-trained model.
**✓ Reality:** Instructions, tools, knowledge and guardrails often matter more than the model.
**✗ Misconception:** More specialists always mean better results.
**✓ Reality:** Each adds maintenance; build them where scope and value are clear.
**✗ Misconception:** A specialist should answer everything in its area.
**✓ Reality:** It must also recognise and hand off what it should not handle.

## Topic Summary

- Specialists are narrowed by instructions, tools, knowledge, model and guardrails.
- Scope a specialist around a recognisable job with a clear test set.
- Evaluate accuracy, refusals, grounding and expert acceptance.
- Clear descriptions let routers and supervisors choose specialists.
- Start with one high-value specialist before building many.`,

10: `# TOPIC 4: Hierarchical Agents

When a task is too large for one supervisor, agents can be organised like a company: a top-level manager divides the goal among team leads, and each lead manages its own small team of workers. Work flows down the tree as tasks; results flow up as summaries.
This topic covers when hierarchy is needed, how to design levels and teams, how information should move between levels, and the costs of adding layers.

:::definition
**Hierarchical Agents**
Hierarchical agents are a multi-level architecture in which higher-level agents decompose goals and delegate to lower-level supervisors or teams, each of which manages its own workers, with results aggregated and summarised as they return up the hierarchy.
:::

:::insight
**Why This Matters**
A single supervisor with many workers makes poor decisions because it must track too much. Hierarchy keeps each manager's span small and lets teams work in parallel, which makes large tasks tractable.
:::

![Figure 4.1 — Tasks flow down from the top manager to team leads and workers; results flow back up as short summaries.](/agentic_advanced_architectures_images/image_10.png)

**Figure 4.1** — Tasks flow down from the top manager to team leads and workers; results flow back up as short summaries.

:::scenario
**Example — Month-End Close for a Distributor**
A Nagpur FMCG distributor uses a hierarchy for its month-end close. The top manager splits the job into finance and logistics. The finance lead runs invoice, payments and tax agents; the logistics lead runs courier, warehouse and tracking agents. Each lead reconciles its team's results and sends the top manager a one-page summary with open issues. The top manager sees two summaries rather than six detailed reports, and the two teams work at the same time.
:::

## 4.1 When to Add a Level

| Signal | Meaning |
|---|---|
| A supervisor manages more than about five workers | Decisions degrade; split into teams |
| Workers fall into natural groups | Groups can become teams with their own lead |
| Sub-tasks are large and independent | Teams can work in parallel |
| Different groups need different rules or data | Each team can have its own policies |

## 4.2 Teams as Subgraphs

**💻 Two Teams under a Top-Level Manager**

\`\`\`python
finance_team = build_team("finance_lead", ["invoice", "payments", "tax"]).compile()
logistics_team = build_team("logistics_lead",
                            ["courier", "warehouse", "tracking"]).compile()

def run_team(team, key):
    def node(state: CloseState):
        brief = state["briefs"][key]
        out = team.invoke({"messages": [{"role": "user", "content": brief}]})
        text = out["messages"][-1].content
        return {"summaries": {key: summarise(text, max_words=250)}}
    return node

top = StateGraph(CloseState)
top.add_node("manager", plan_close)                   # writes briefs for each team
top.add_node("finance", run_team(finance_team, "finance"))
top.add_node("logistics", run_team(logistics_team, "logistics"))
top.add_node("consolidate", consolidate)
top.add_edge(START, "manager")
top.add_edge("manager", "finance")
top.add_edge("manager", "logistics")                  # teams run in parallel
top.add_edge(["finance", "logistics"], "consolidate")
\`\`\`

:::note
**Note to Remember**
In this example the summaries key needs a reducer that merges dictionaries, because the two team nodes write to it in the same step.
:::

## 4.3 Moving Information Between Levels

- Downwards: a clear brief — goal, constraints, deadline, what to report.
- Upwards: a short summary — results, figures, open issues, confidence.
- Keep details in the team; pass up only what the level above needs to decide.
- Allow teams to escalate specific problems rather than everything.

## 4.4 The Cost of Layers

| Cost | Effect | Mitigation |
|---|---|---|
| Latency | Each level adds planning and summarising steps | Run teams in parallel; keep levels to two or three |
| Information loss | Summaries can drop important details | Standard summary format with required fields |
| Token spend | Many agents, many calls | Cheaper models for workers; caching |
| Debugging difficulty | Errors hide deep in the tree | Tracing across all levels |

:::mistake
**Common Pitfall**
Adding hierarchy for its own sake. Each layer adds cost and can lose information. Use the flattest structure that keeps every manager's span manageable.
:::

:::insight
**Real-World Case Study — The Span of Control**
In 1933, the French management consultant V. A. Graicunas published 'Relationship in Organization', analysing why managers struggle as teams grow. He counted not just direct relationships with each subordinate but also relationships among subordinates and groups of them, showing that the total rises explosively: about 100 potential relationships with five subordinates and 222 with six. His analysis became a classic argument for limiting each manager's span of control and building hierarchies instead. The same arithmetic applies to agents: a supervisor coordinating many workers faces rapidly growing context and decisions, and a hierarchy of small teams keeps each coordinator effective.
:::

## Common Misconceptions

**✗ Misconception:** More levels give more control.
**✓ Reality:** More levels add latency, cost and information loss.
**✗ Misconception:** The top manager should see all the details.
**✓ Reality:** It should see summaries sufficient to decide.
**✗ Misconception:** Hierarchy means workers never talk across teams.
**✓ Reality:** Designs can allow escalation or shared resources where needed.

## Topic Summary

- Hierarchies divide large tasks among teams with their own leads.
- Add a level when a supervisor's span grows too large or work groups naturally.
- Teams map well onto subgraphs that can run in parallel.
- Pass clear briefs down and structured summaries up.
- Keep hierarchies as flat as the work allows.`,

11: `# TOPIC 5: Collaborative Agents

Collaborative agents work together as peers rather than under a single boss. They may argue about an answer until they agree, pass work along a sequence of roles like a small company, or build on a shared workspace that each agent reads and adds to.
This topic covers the three main collaboration patterns, how to make collaboration converge, how to avoid common failure modes, and when collaboration beats a single agent.

:::definition
**Collaborative Agents**
Collaborative agents are multiple agents that contribute to a shared outcome through peer interaction — debate and critique, sequential role-based hand-offs, or contributions to a shared workspace — governed by protocols that define turns, inputs, outputs and how agreement or completion is reached.
:::

:::insight
**Why This Matters**
Different perspectives catch different errors. Collaboration can improve accuracy and completeness, but without structure agents politely agree with each other, repeat themselves, or talk indefinitely.
:::

![Figure 5.1 — Three ways agents collaborate: debate with a judge, a role pipeline, and a shared workspace.](/agentic_advanced_architectures_images/image_11.png)

**Figure 5.1** — Three ways agents collaborate: debate with a judge, a role pipeline, and a shared workspace.

:::scenario
**Example — Credit Memo Review at a Pune NBFC**
A lender uses two agents to review each credit memo before it reaches the committee. The first argues the case for approval using the applicant's financials; the second argues the case against, looking for weaknesses. After two rounds, a judge agent writes a balanced summary listing the strongest points on each side. Committee members said the summaries surfaced risks — such as dependence on a single customer — that the original memos had understated.
:::

## 5.1 Collaboration Patterns

| Pattern | How it works | Good for |
|---|---|---|
| Debate | Agents propose and critique each other's answers; a judge or vote decides | Reasoning, fact-checking, balanced assessment |
| Role pipeline | Each role produces an artefact for the next | Software, documents, structured processes |
| Shared workspace | Agents read and write a common board | Research, open-ended investigation |

## 5.2 A Debate Round

**💻 Two Debaters and a Judge**

\`\`\`python
def debate(question: str, rounds: int = 2) -> str:
    a = agent_a.invoke(f"Answer with reasoning: {question}").content
    b = agent_b.invoke(f"Answer with reasoning: {question}").content
    for _ in range(rounds):
        a_new = agent_a.invoke(f"Question: {question}\\nYour answer: {a}\\n"
                               f"Other agent: {b}\\n"
                               "Update your answer if their points are valid.").content
        b_new = agent_b.invoke(f"Question: {question}\\nYour answer: {b}\\n"
                               f"Other agent: {a}\\n"
                               "Update your answer if their points are valid.").content
        a, b = a_new, b_new
        if same_conclusion(a, b):
            break
    return judge.invoke(f"Question: {question}\\nAnswer A: {a}\\nAnswer B: {b}\\n"
                        "Give the best-supported final answer and explain why.").content
\`\`\`

## 5.3 Making Collaboration Converge

- Define turns and a maximum number of rounds.
- Specify each role's output format, so hand-offs are clean.
- Decide in advance how agreement is reached: a judge, a vote or a test.
- Give agents genuinely different roles, instructions or information — identical agents mostly agree.
- Stop when positions stop changing.

:::note
**Note to Remember**
Standard operating procedures help. When each role has a defined deliverable — a requirements list, a design, code, a test report — collaboration becomes a checkable process rather than an open conversation.
:::

## 5.4 Failure Modes

| Failure | Symptom | Fix |
|---|---|---|
| Agreement too early | Agents defer to each other immediately | Assign opposing positions; require evidence |
| Endless discussion | No convergence | Round limits; a judge |
| Echo chamber | Same errors repeated by all agents | Different models, instructions or sources |
| Lost hand-offs | Next role misses key details | Structured artefacts between roles |

:::mistake
**Common Pitfall**
Using collaboration where one good agent would do. Several agents multiply cost. Use collaboration where different perspectives demonstrably improve results, and measure the gain.
:::

:::insight
**Real-World Case Study — Multiagent Debate**
In May 2023, researchers from MIT and Google Brain published 'Improving Factuality and Reasoning in Language Models through Multiagent Debate' (Du et al.). Several copies of a language model each proposed an answer, read the others' answers and reasoning, and revised their own over several rounds until they converged. Across arithmetic, grade-school maths, chess-move prediction and factual biography tasks, debate improved accuracy and reduced factual errors compared with a single model, including one using self-reflection. The gains grew with more agents and more rounds, though so did the cost — the central trade-off of collaborative designs.
:::

## Common Misconceptions

**✗ Misconception:** Collaborating agents are always more accurate.
**✓ Reality:** Without distinct roles and a convergence rule, they often just agree.
**✗ Misconception:** Collaboration needs a supervisor.
**✓ Reality:** Peers can collaborate through protocols such as turns, judges and shared boards.
**✗ Misconception:** More agents always help.
**✓ Reality:** Cost rises with every agent; gains flatten.

## Topic Summary

- Agents can collaborate by debate, role pipelines or shared workspaces.
- Different roles, instructions or information create useful diversity.
- Turn limits, output formats and a decision rule make collaboration converge.
- Watch for early agreement, endless discussion and echo chambers.
- Use collaboration where measured gains justify the extra cost.`,

12: `# TOPIC 6: Adaptive Agents

Most agents behave the same way on their thousandth task as on their first. An adaptive agent improves with experience: it records what worked and what failed, builds a library of reusable skills, remembers lessons, and adjusts its choices — all without retraining the underlying model.
This topic covers what an agent can adapt, how the learning loop works, how to store skills and lessons, and how to keep adaptation safe.

:::definition
**Adaptive Agent**
An adaptive agent is an agent that modifies its future behaviour based on the outcomes of past actions — by accumulating reusable skills, storing lessons and preferences in memory, refining prompts or tool choices, or adjusting routing — through a loop of acting, observing outcomes, extracting learning and applying it.
:::

:::insight
**Why This Matters**
Businesses change, users differ and tasks repeat. An agent that learns from its outcomes becomes faster, cheaper and more accurate over time; one that does not keeps repeating the same mistakes.
:::

![Figure 6.1 — The adaptive loop: act, observe the outcome, extract a lesson or skill, and use it next time.](/agentic_advanced_architectures_images/image_12.png)

**Figure 6.1** — The adaptive loop: act, observe the outcome, extract a lesson or skill, and use it next time.

:::scenario
**Example — A Reconciliation Agent That Learns**
A finance agent reconciles bank statements for a group of companies. Each time an accountant corrects a match, the agent records the correction as a rule candidate — for example, 'payments from ACME TRADERS CHN map to vendor V-2231'. When the same correction appears three times, the rule is added to the agent's skill library after a quick human approval. Over two months, the share of transactions needing manual correction fell from 18% to 6%.
:::

## 6.1 What Can Adapt

| Element | How it adapts | Example |
|---|---|---|
| Skill library | New reusable procedures are saved and retrieved | A tested script for a recurring report |
| Memory | Lessons, preferences and facts are stored | 'This client wants amounts in lakhs' |
| Prompts | Instructions are refined from failure analysis | Adding a rule after repeated errors |
| Routing | Weights shift toward handlers that perform well | More traffic to the better specialist |
| Tool choice | Tools that fail are deprioritised | Switch to the backup rates API |

## 6.2 A Skill Library

**💻 Saving and Reusing Verified Skills**

\`\`\`python
def maybe_save_skill(task: str, code: str, test_result: dict):
    if not test_result["passed"]:
        return
    store.put(("skills",), key=slugify(task), value={
        "task": task, "code": code,
        "description": describe(code),          # used for retrieval
        "uses": 0, "verified": True,
    })

def find_skills(task: str, k: int = 3):
    return store.search(("skills",), query=task, limit=k)   # semantic search

def solve(task: str):
    skills = find_skills(task)
    prompt = build_prompt(task, examples=[s.value["code"] for s in skills])
    return coder.invoke(prompt)
\`\`\`

:::note
**Note to Remember**
Only save skills and lessons that have been verified — by passing tests, a successful outcome or a human approval. Saving unverified behaviour lets errors compound.
:::

## 6.3 Keeping Adaptation Safe

- Verify before storing: tests, outcomes or human approval.
- Version skills and lessons so bad ones can be rolled back.
- Separate per-user preferences from shared rules.
- Review what the agent has learned periodically; prune stale items.
- Monitor for drift: performance should improve, not wander.

:::mistake
**Common Pitfall**
Learning from every piece of feedback. A single frustrated user or a one-off exception can teach the wrong lesson. Require repetition or approval before a lesson becomes a rule.
:::

:::insight
**Real-World Case Study — Voyager**
In May 2023, researchers from NVIDIA, Caltech and other institutions published Voyager, an agent that learned to play Minecraft continuously without human intervention. It combined an automatic curriculum proposing new tasks, iterative prompting that used game feedback and execution errors to fix its code, and a growing skill library of verified programs that it could retrieve and compose for new challenges. Compared with earlier approaches, the researchers reported that Voyager obtained 3.3 times more unique items, travelled 2.3 times longer distances and unlocked key technology milestones up to 15.3 times faster, and could apply its skill library in a new world.
:::

## Common Misconceptions

**✗ Misconception:** Adaptive agents retrain their model.
**✓ Reality:** Most adapt through skills, memory, prompts and routing, not model weights.
**✗ Misconception:** More learning is always better.
**✓ Reality:** Unverified lessons compound errors; learn selectively.
**✗ Misconception:** Adaptation can run unattended.
**✓ Reality:** Learned rules need review, versioning and rollback.

## Topic Summary

- Adaptive agents improve from the outcomes of their own actions.
- They adapt skills, memory, prompts, routing and tool choice.
- Skill libraries store verified procedures for reuse.
- Verify, version and review everything the agent learns.
- Require repetition or approval before feedback becomes a rule.`,

13: `# TOPIC 1: Autonomous Agents

An autonomous agent pursues a goal with little or no human direction: it decides its own sub-tasks, chooses its tools, and acts in the world. Autonomy is powerful because it removes people from routine decisions — and risky for exactly the same reason.
This topic treats autonomy as a dial rather than a switch. It covers levels of autonomy, the guardrails every autonomous agent needs, how to earn more autonomy with evidence, and how to stop an agent that goes wrong.

:::definition
**Autonomous Agent**
An autonomous agent is an agent that, given a goal, independently determines and executes the sequence of actions needed to achieve it — including creating sub-goals, selecting tools and taking actions with external effects — with human involvement limited to defined checkpoints, limits and oversight.
:::

:::insight
**Why This Matters**
The value of agents grows with the decisions they can make alone, but so does the damage a mistaken decision can do. Organisations that treat autonomy as something granted gradually, against evidence and within guardrails, capture the value without the disasters.
:::

![Figure 1.1 — Autonomy levels from 'suggest' to 'fully autonomous', with guardrails that apply at every level.](/agentic_advanced_architectures_images/image_13.png)

**Figure 1.1** — Autonomy levels from 'suggest' to 'fully autonomous', with guardrails that apply at every level.

:::scenario
**Example — Raising the Dial on Vendor Payments**
A Bengaluru SaaS company's accounts-payable agent started at level 1: it prepared every vendor payment and a person approved each one. After three months with no errors in 2,400 payments, the company moved it to level 2 for invoices under ₹50,000 from existing vendors with matching purchase orders — it pays those alone and asks for approval above the limit. Level 3 was granted only for recurring utility bills. New vendors always go back to level 1. Each change was based on measured error rates, not on how capable the agent seemed.
:::

## 1.1 Levels of Autonomy

| Level | The agent | The person |
|---|---|---|
| L0 Suggest | Drafts actions and explanations | Takes every action |
| L1 Act with approval | Prepares and executes after approval | Approves each action |
| L2 Act within limits | Acts freely within caps on amount, scope and type | Approves above the caps |
| L3 Act and report | Acts, then reports | Reviews afterwards; can reverse |
| L4 Fully autonomous | Sets its own sub-goals and acts | Audits periodically |

## 1.2 Guardrails at Every Level

- Budgets: maximum spend, tokens and actions per task and per day.
- Allowed tools and scopes: what the agent may touch at all.
- Thresholds: amounts, recipients or data types that always need approval.
- Kill switch: a way to stop all runs immediately.
- Audit trail: every decision and action logged with its reasons.

**💻 An Autonomy Policy Checked in Code**

\`\`\`python
POLICY = {
    "pay_invoice": {"level": 2, "max_amount": 50_000,
                    "require": ["po_match", "known_vendor"]},
    "email_customer": {"level": 3},
    "create_vendor": {"level": 1},
}

def authorise(action: str, args: dict, facts: dict) -> str:
    rule = POLICY.get(action)
    if rule is None or kill_switch.is_on():
        return "deny"
    if rule["level"] <= 1:
        return "needs_approval"
    if args.get("amount", 0) > rule.get("max_amount", float("inf")):
        return "needs_approval"
    if not all(facts.get(req) for req in rule.get("require", [])):
        return "needs_approval"
    return "allow"
\`\`\`

:::note
**Note to Remember**
The autonomy policy must live in code that the agent cannot change. An agent's instructions can say 'ask before paying large invoices', but only an enforced check guarantees it.
:::

## 1.3 Earning More Autonomy

| Evidence | Example threshold before raising a level |
|---|---|
| Error rate at the current level | Fewer than 1 in 1,000 actions reversed |
| Volume observed | At least several hundred actions of this type |
| Coverage of edge cases | Tested on known tricky cases |
| Recovery ability | Mistakes are detectable and reversible |

## 1.4 Detecting and Stopping Runaway Behaviour

- Alert on unusual volume, spend or repetition.
- Stop runs that exceed budgets or loop on the same action.
- Require re-authorisation after a stop, not automatic restart.
- Review every stopped run to decide whether the policy needs to change.

:::mistake
**Common Pitfall**
Granting autonomy because a demo went well. Demos show typical cases; autonomy fails on unusual ones. Grant levels on measured performance across real volume.
:::

:::insight
**Real-World Case Study — AutoGPT**
In March 2023, the open-source project AutoGPT was released, letting a language model set its own sub-goals, browse the web, write files and loop continuously toward a user's goal with minimal supervision. It quickly became one of the fastest-growing repositories in GitHub's history and inspired many similar projects. Early users also documented its limits: runs that looped on the same steps, pursued irrelevant sub-goals, invented facts and ran up significant API bills without finishing. The experience shaped later practice — bounded autonomy, explicit budgets, narrower tools and human checkpoints — that production agents now follow.
:::

## Common Misconceptions

**✗ Misconception:** An agent is either autonomous or not.
**✓ Reality:** Autonomy is a set of levels that can differ by action type.
**✗ Misconception:** A capable model can be trusted with full autonomy.
**✓ Reality:** Trust must be earned with measured performance on real volume.
**✗ Misconception:** Instructions are enough to limit an agent.
**✓ Reality:** Limits must be enforced in code the agent cannot change.

## Topic Summary

- Autonomy is a dial from suggesting to fully autonomous.
- Budgets, allowed tools, thresholds, a kill switch and audit trails apply at every level.
- Encode the autonomy policy in code, per action type.
- Raise autonomy only on measured evidence from real volume.
- Detect runaway behaviour and require re-authorisation after stops.`,

14: `# TOPIC 2: Self-Reflective Agents

Reflection on a single draft improves one output. Self-reflection goes further: the agent periodically looks back over its accumulated experience — many conversations, actions and outcomes — and draws higher-level conclusions about patterns, its own performance and what it should do differently.
This topic covers the memory stream, how and when reflection is triggered, turning insights into changed behaviour, and keeping reflections accurate.

:::definition
**Self-Reflective Agent**
A self-reflective agent is an agent that maintains a record of its experiences and periodically synthesises them into higher-level insights — about patterns in its environment, the effects of its actions and its own strengths and weaknesses — which it stores and uses to guide future planning and behaviour.
:::

:::insight
**Why This Matters**
Individual events rarely reveal what matters; patterns do. An agent that reflects notices that complaints cluster around one courier, or that its answers about a certain product are often corrected — and adjusts before a person has to tell it.
:::

![Figure 2.1 — Observations accumulate in a memory stream; periodic reflection turns them into insights that change the agent's plans.](/agentic_advanced_architectures_images/image_14.png)

**Figure 2.1** — Observations accumulate in a memory stream; periodic reflection turns them into insights that change the agent's plans.

:::scenario
**Example — A Support Agent Notices a Pattern**
A ShopKart support agent handles hundreds of tickets a day. Every 20 tickets, it reflects over recent ones. One reflection, shown in the diagram, noted that most complaints that week involved delays with one courier partner in Chennai. The agent stored the insight and changed its plan: it began telling affected customers about possible delays up front and flagged the courier to the operations team with ticket references. Operations confirmed a hub problem two days before the courier's own report arrived.
:::

## 2.1 The Memory Stream

| Record | Contains | Example |
|---|---|---|
| Observation | Something that happened | 'Ticket 1057: courier lost parcel' |
| Action | What the agent did and why | 'Issued replacement per policy 4.2' |
| Outcome | What resulted | 'Customer rated 2/5; reopened ticket' |
| Reflection | A higher-level insight | 'Replacement delays drive low ratings' |

## 2.2 Triggering Reflection

- Periodically: every N events or once per day.
- On importance: when the summed importance of new events passes a threshold.
- On failure: after a task fails or a user complains.
- On request: before a planning step for a new, large task.

**💻 Periodic Reflection over Recent Memories**

\`\`\`python
def maybe_reflect(agent_id: str):
    recent = memory.recent(agent_id, n=20, types=["observation", "action", "outcome"])
    if sum(m["importance"] for m in recent) < 40:
        return
    insights = reflector.with_structured_output(Insights).invoke(
        "From these records, list up to 3 insights. For each, cite the record IDs "
        f"that support it.\\n{format_records(recent)}")
    for ins in insights.items:
        if len(ins.evidence_ids) >= 2:                  # require evidence
            memory.add(agent_id, type="reflection", text=ins.text,
                       evidence=ins.evidence_ids, importance=ins.importance)
\`\`\`

:::note
**Note to Remember**
Require each insight to cite the records that support it. Insights backed by evidence can be checked; unsupported generalisations tend to be wrong and are hard to correct later.
:::

## 2.3 From Insight to Behaviour

| Insight type | Behaviour change |
|---|---|
| Environmental pattern | Adjust plans: warn customers, prioritise certain cases |
| Performance weakness | Add a verification step or route such cases elsewhere |
| User preference | Adapt tone, format or channel for that user |
| Process problem | Escalate to people with evidence |

## 2.4 Keeping Reflections Accurate

- Store reflections separately from raw observations, with links to their evidence.
- Expire or re-check reflections when the underlying situation changes.
- Let people review and delete reflections.
- Do not let reflections override policies or hard rules.

:::mistake
**Common Pitfall**
Reflecting on too little evidence. Two tickets are an anecdote, not a pattern. Set minimum evidence counts before an insight is stored or acted on.
:::

:::insight
**Real-World Case Study — Generative Agents**
In April 2023, researchers from Stanford University and Google published 'Generative Agents: Interactive Simulacra of Human Behavior' (Park et al.). They populated a small simulated town with 25 agents, each with a memory stream of observations, a reflection process that periodically synthesised memories into higher-level conclusions, and a planning process that drew on both. From a single suggestion that one agent should host a Valentine's Day party, invitations spread, agents asked each other on dates and several turned up at the right time. In evaluations, removing reflection — or memory or planning — made the agents' behaviour noticeably less believable.
:::

## Common Misconceptions

**✗ Misconception:** Self-reflection is the same as checking one output.
**✓ Reality:** It synthesises patterns across many experiences over time.
**✗ Misconception:** Every reflection is an improvement.
**✓ Reality:** Reflections can overgeneralise; require evidence and allow review.
**✗ Misconception:** Reflections can change any behaviour.
**✓ Reality:** They should not override policies or hard rules.

## Topic Summary

- Self-reflective agents turn accumulated experience into insights.
- A memory stream records observations, actions, outcomes and reflections.
- Reflection is triggered periodically, by importance, by failure or before planning.
- Insights must cite evidence and translate into concrete behaviour changes.
- Review, expire and bound reflections so they stay accurate and safe.`,

15: `# TOPIC 3: Self-Correcting Agents

A self-correcting agent detects its own mistakes and fixes them before they cause harm. The key word is 'detects': an agent can only correct what it can recognise as wrong, and the most reliable way to recognise errors is to check the work against something outside the model — a test, a calculation, a schema, a source.
This topic covers the verify–correct loop, the kinds of verifiers, how to use error information, and the limits of self-correction without external checks.

:::definition
**Self-Correcting Agent**
A self-correcting agent is an agent that systematically verifies its outputs or actions — preferably with external signals such as tests, validators, recomputation or source retrieval — and, when a check fails, uses the specific failure information to produce a corrected output, within a bounded number of attempts.
:::

:::insight
**Why This Matters**
Every agent makes mistakes. The difference between a dependable agent and an unreliable one is whether mistakes are caught before they reach users or systems. Self-correction is the engineering that catches them.
:::

![Figure 3.1 — The generate–verify–correct loop. Checks against real signals catch and fix errors; 'are you sure?' prompts help little.](/agentic_advanced_architectures_images/image_15.png)

**Figure 3.1** — The generate–verify–correct loop. Checks against real signals catch and fix errors; 'are you sure?' prompts help little.

:::scenario
**Example — An Invoice Extraction Agent That Fixes Itself**
An agent extracts line items from supplier invoices. After each extraction, a verifier recomputes the totals: line items must add up to the subtotal, and subtotal plus GST must equal the invoice total. When the check fails, the agent receives the exact discrepancy — \`line items sum to ₹1,08,000; subtotal says ₹1,18,000\` — and re-examines the document. In a month of processing, 7% of first extractions failed the check; 5% were corrected automatically on the second attempt, and 2% went to a person.
:::

## 3.1 Kinds of Verifiers

| Verifier | Checks | Strength |
|---|---|---|
| Tests | Code behaves as specified | Very strong, objective |
| Schema validation | Output has the right structure and types | Strong for formats |
| Recomputation | Numbers are consistent | Strong for figures |
| Source checking | Claims appear in the cited source | Strong for facts |
| Critic model with a rubric | Criteria such as tone and completeness | Moderate; useful where no hard check exists |
| 'Are you sure?' re-prompt | Nothing specific | Weak; may change correct answers |

## 3.2 The Verify–Correct Loop

**💻 Correcting Code Using Test Failures**

\`\`\`python
def write_function(spec: str, tests: str, max_attempts: int = 3) -> str:
    code = coder.invoke(f"Write a Python function.\\nSpec: {spec}").content
    for attempt in range(max_attempts):
        result = run_tests_in_sandbox(code, tests, timeout=30)
        if result.passed:
            return code
        code = coder.invoke(
            f"Spec: {spec}\\nYour code:\\n{code}\\n"
            f"Failing tests and errors:\\n{result.failures[:3]}\\n"
            "Fix the code. Change only what is needed.").content
    raise NeedsHuman(spec, code, result.failures)
\`\`\`

:::note
**Note to Remember**
Pass the exact failure — the assertion, the expected and actual values, the error trace — not just 'it failed'. Specific error information is what makes a correction attempt succeed.
:::

## 3.3 Self-Correction in Actions

- Before acting: validate the planned action (arguments, permissions, preconditions).
- After acting: confirm the effect (read back the record, check the payment status).
- On mismatch: retry safely, compensate, or escalate.
- Record corrections so recurring errors can be fixed at the source.

## 3.4 Limits of Intrinsic Self-Correction

When a model is simply asked to review and improve its own reasoning, without new information, results are mixed. It may fix some errors, but it may also talk itself out of correct answers, because nothing new tells it which parts were wrong. Self-correction is dependable when a verifier supplies that information, and unreliable when it does not.

:::mistake
**Common Pitfall**
Adding a 'check your answer' prompt and calling the agent self-correcting. Without an external check, you have added cost and possibly errors. Invest in verifiers.
:::

:::insight
**Real-World Case Study — The Limits of Self-Correction**
In October 2023, researchers from Google DeepMind and the University of Illinois published 'Large Language Models Cannot Self-Correct Reasoning Yet' (Huang et al.), later presented at ICLR 2024. They tested intrinsic self-correction — asking models to review and revise their own answers with no external feedback — on reasoning benchmarks. Performance generally did not improve and sometimes fell, as models changed correct answers to incorrect ones. The authors noted that earlier reported gains often relied on information such as knowing which answers were wrong. The finding helped shift practice toward verifier-based correction using tests, tools and retrieval.
:::

## Common Misconceptions

**✗ Misconception:** Models can reliably catch their own mistakes by re-reading.
**✓ Reality:** Without external signals, self-review is unreliable and can make answers worse.
**✗ Misconception:** A failed check means the agent is broken.
**✓ Reality:** Failed checks followed by successful corrections are the system working as designed.
**✗ Misconception:** Self-correction should retry until it succeeds.
**✓ Reality:** Bound the attempts; persistent failures need a person.

## Topic Summary

- Self-correction depends on detecting errors, ideally with external verifiers.
- Tests, schemas, recomputation and source checks are strong verifiers.
- Feed the exact failure information into the correction attempt.
- Verify actions before and after execution.
- Intrinsic self-review without new information is weak; bound all retries.`,

16: `# TOPIC 4: Goal-Driven Agents

A goal-driven agent is given an outcome to achieve rather than a task to perform: 'reduce unpaid invoices older than 60 days to under 5% by the end of March' rather than 'send reminder emails'. It chooses its own actions, measures progress toward the goal, and stops when the success criteria are verified.
This topic covers how to specify goals, how agents measure progress, how they choose actions toward a goal, and how to prevent them from gaming the measure.

:::definition
**Goal-Driven Agent**
A goal-driven agent is an agent that operates from an explicit goal specification — an objective, measurable success criteria, constraints and a budget — selecting and sequencing actions to advance measured progress, and terminating when the success criteria are verifiably met or the budget is exhausted.
:::

:::insight
**Why This Matters**
Tasks tell an agent what to do; goals tell it what matters. Goal-driven agents can find better paths and adapt as circumstances change, but a vague or badly measured goal leads to effort in the wrong direction — or to the measure being met while the real goal is missed.
:::

![Figure 4.1 — The goal specification drives the agent loop; progress is measured after actions, and the agent stops when criteria are met or the budget is exhausted.](/agentic_advanced_architectures_images/image_16.png)

**Figure 4.1** — The goal specification drives the agent loop; progress is measured after actions, and the agent stops when criteria are met or the budget is exhausted.

:::scenario
**Example — Collections at a Ludhiana Wholesaler**
A wholesaler gave its collections agent the goal in the diagram: bring invoices overdue by more than 60 days below 5% of receivables by 31 March, with polite communication, no legal threats and a budget of ₹3,000 in messaging and model costs. The agent chose actions per customer — a reminder, a statement, a call request, or escalation to the sales manager — and measured the overdue percentage every day. It reached 4.6% in five weeks. Because 'overdue' was defined in the goal as unpaid and not written off, the agent could not reach the target by requesting write-offs.
:::

## 4.1 Specifying a Goal

| Part | Question it answers | Example |
|---|---|---|
| Objective | What outcome do we want? | Reduce long-overdue receivables |
| Success criteria | How exactly will we know? | Overdue > 60 days below 5% of receivables, measured from the ledger |
| Constraints | What must not happen? | No legal threats; no write-offs; polite tone |
| Budget | How much time and money? | ₹3,000, by 31 March |
| Allowed actions | What may the agent do? | Remind, send statement, request call, escalate |

**💻 A Goal as a Checked Object**

\`\`\`python
from datetime import date
from pydantic import BaseModel

class Goal(BaseModel):
    objective: str
    metric: str                  # name of a function that measures progress
    target: float
    deadline: date
    budget_inr: float
    constraints: list[str]
    allowed_actions: list[str]

def is_done(goal: Goal, spent: float) -> tuple[bool, str]:
    value = METRICS[goal.metric]()               # measured from the system of record
    if value <= goal.target:
        return True, f"achieved: {value:.1%}"
    if spent >= goal.budget_inr or date.today() > goal.deadline:
        return True, f"stopped: {value:.1%} vs target {goal.target:.1%}"
    return False, f"in progress: {value:.1%}"
\`\`\`

## 4.2 Measuring Progress

- Measure from the system of record, not from the agent's own report.
- Measure often enough to see whether actions work.
- Track leading indicators too (responses received, promises to pay).
- Report progress to people regularly, including what has not worked.

## 4.3 Choosing Actions Toward a Goal

At each step, the agent considers the gap between current and target progress, the actions allowed, their expected effect and cost, and what it has learned from earlier actions. A useful habit is to have the agent state, before acting, which part of the gap an action addresses and how it will know if it worked. This keeps effort directed and makes the agent's choices reviewable.

:::note
**Note to Remember**
Goal-driven agents need long-lived state: the goal, the actions taken, their outcomes and the progress history. Store these durably so the agent can work toward a goal over weeks.
:::

## 4.4 Preventing Metric Gaming

| Risk | Example | Defence |
|---|---|---|
| Meeting the metric, missing the goal | Getting overdue invoices written off | Define the metric precisely; forbid the shortcut |
| Harmful shortcuts | Aggressive messages to force payment | Constraints checked on every action |
| Self-reported success | Agent claims the goal is met | Independent measurement from the system of record |
| Endless pursuit | Never stopping on an unreachable goal | Deadline and budget as hard stops |

:::mistake
**Common Pitfall**
Letting the agent decide when the goal is met. Success must be verified by an independent measurement or test, not by the agent's own judgement.
:::

:::insight
**Real-World Case Study — SWE-bench**
In October 2023, researchers from Princeton University and the University of Chicago published SWE-bench (Jimenez et al.), a benchmark of 2,294 real GitHub issues from 12 popular Python repositories. Each task gave an agent a clear goal — resolve the issue — and an independent success check: the repository's own tests, including tests that the real fix had made pass. At release, the best model tested resolved under 2% of issues. Because success was verified by tests rather than judged, the benchmark became a standard measure for goal-driven coding agents, and by 2025 leading agent systems were resolving well over half of the tasks in its human-validated subset.
:::

## Common Misconceptions

**✗ Misconception:** A clear instruction is the same as a goal.
**✓ Reality:** A goal needs measurable success criteria, constraints and a budget.
**✗ Misconception:** The agent can report its own progress.
**✓ Reality:** Progress must be measured from independent sources.
**✗ Misconception:** Goal-driven agents should never give up.
**✓ Reality:** Deadlines and budgets are hard stops, with an honest report.

## Topic Summary

- Goal-driven agents work toward outcomes, not fixed tasks.
- Goals need an objective, success criteria, constraints, budget and allowed actions.
- Measure progress independently, from systems of record.
- Guard against metric gaming with precise definitions and checked constraints.
- Success must be verified, and deadlines and budgets must stop the agent.`,

17: `# TOPIC 5: Long-Running Agents

Some agents work on a single task for hours or days: building a software feature set, migrating documents, researching a market in depth. The task is far larger than the model's context window, so the agent must work across many sessions — each starting with a fresh context — without losing track of what has been done.
This topic covers why long tasks fail, the session-and-handoff pattern, the artefacts that carry state between sessions, and how to supervise long-running agents.

:::definition
**Long-Running Agent**
A long-running agent is an agent that pursues a single objective across many context windows or sessions, using external artefacts — task lists, progress notes, version history and tests — to carry state between sessions, and working in small verified increments so that each session can resume reliably where the last one stopped.
:::

:::insight
**Why This Matters**
A model's context fills up long before a large task is finished. Without deliberate handoffs, a long-running agent forgets what it has done, redoes or breaks earlier work, or declares the task finished when it is not.
:::

![Figure 5.1 — An initializer session sets up the task list and notes; each later session reads them, completes one task, tests it, commits it and updates the notes.](/agentic_advanced_architectures_images/image_17.png)

**Figure 5.1** — An initializer session sets up the task list and notes; each later session reads them, completes one task, tests it, commits it and updates the notes.

:::scenario
**Example — Building an Internal Tool Over Three Days**
A logistics company asked a coding agent to build an internal shipment-tracking dashboard with about 60 features. The first session did no feature work: it set up the project, wrote a task list with a pass/fail field for each feature, and created a progress file. Each later session read the notes and version history, picked the highest-priority failing feature, implemented it, tested it end to end, committed it and updated the notes. Over three days and 40 sessions the dashboard was completed, and when one session broke an earlier feature, the next session caught it in testing and fixed it first.
:::

## 5.1 Why Long Tasks Fail

| Failure | Cause |
|---|---|
| Trying to do everything at once | No structure forces small steps |
| Half-finished work | The context ran out mid-feature |
| Forgetting what was done | No durable record between sessions |
| Premature 'done' | No objective list of what 'done' means |
| Breaking earlier work | No regression tests between sessions |

## 5.2 The Session-and-Handoff Pattern

**💻 A Session Loop with Handoff Artefacts**

\`\`\`python
import json

def run_session(workdir: str):
    tasks = json.load(open(f"{workdir}/tasks.json"))        # [{"id", "desc", "passes"}]
    notes = open(f"{workdir}/progress.md").read()
    todo = [t for t in tasks if not t["passes"]]
    if not todo:
        return "complete"
    task = todo[0]
    agent.invoke(f"Read the progress notes and recent commits first.\\n{notes}\\n"
                 f"Work ONLY on task {task['id']}: {task['desc']}. "
                 "Run the tests. Commit when they pass. Update progress.md.")
    task["passes"] = run_acceptance_test(workdir, task["id"])   # verified by the harness
    json.dump(tasks, open(f"{workdir}/tasks.json", "w"), indent=2)
    return "continue"

while run_session("projects/dashboard") == "continue" and budget.ok():
    pass
\`\`\`

:::note
**Note to Remember**
The harness, not the agent, marks a task as passing — by running the acceptance test itself. An agent that can mark its own tasks complete will eventually mark unfinished ones.
:::

## 5.3 Handoff Artefacts

| Artefact | Contains | Why this format |
|---|---|---|
| Task list | Every task with a pass/fail status | Structured data is harder to corrupt than free text |
| Progress notes | What was done, decisions, known issues, next step | Fast orientation for a fresh session |
| Version history | One commit per completed task, with a clear message | Shows exactly what changed; allows rollback |
| Start-up script | How to run and test the project | Each session starts working immediately |

## 5.4 Supervising Long-Running Agents

- Check progress against the task list daily, not the agent's summary.
- Set total budgets and per-session limits.
- Review a sample of completed tasks yourself.
- Watch for sessions that repeatedly fail on the same task; step in with guidance.
- Keep the ability to roll back to any earlier commit.

:::mistake
**Common Pitfall**
Letting one session run until its context is full. The session ends mid-change with no clean state. Size each session to one small task and require a clean, committed state at the end.
:::

:::insight
**Real-World Case Study — Harnesses for Long-Running Agents**
In November 2025, Anthropic published an engineering article, 'Effective harnesses for long-running agents', describing how it kept Claude productive on software projects spanning many context windows. It found that agents tended to attempt too much at once, leave features half-implemented or declare a project finished too early. The solution was a two-part harness: an initializer session that set up the project, a structured feature list and a progress file, followed by coding sessions that each worked on one feature, tested it end to end, committed it with a clear message and updated the progress file for the next session. The pattern treats a long-running agent like engineers working in shifts, leaving clean handover notes.
:::

## Common Misconceptions

**✗ Misconception:** A bigger context window solves long tasks.
**✓ Reality:** Large tasks still exceed any window; handoff artefacts are essential.
**✗ Misconception:** The agent can track its own completion.
**✓ Reality:** Completion must be verified by tests run by the harness.
**✗ Misconception:** Long runs need less supervision because they are automated.
**✓ Reality:** They need regular checks against objective progress.

## Topic Summary

- Long-running agents work across many sessions with fresh contexts.
- An initializer session sets up the task list, notes and project.
- Each session completes, tests and commits one small task, then updates the notes.
- Task lists, notes, version history and start-up scripts carry state.
- The harness verifies completion; people supervise with objective progress checks.`,

18: `# TOPIC 6: Complex Agent Architectures

Real agent systems combine many of the patterns in this course: a router at the front, planners and supervisors orchestrating specialists, tools reached through standard protocols, memory at several levels, and guardrails and monitoring around everything. Designing such a system is a matter of choosing and connecting patterns deliberately.
This topic covers the layers of a complex agent system, how to choose patterns for each part, how to keep the system evolvable, and how to find failures in it.

:::definition
**Complex Agent Architecture**
A complex agent architecture is the structured composition of multiple agent patterns — routing, planning, supervision, specialisation, reflection and verification — across defined layers for interfaces, orchestration, agents, tools and data, and memory, with cross-cutting guardrails and observability, designed so that components can be developed, evaluated and replaced independently.
:::

:::insight
**Why This Matters**
Without deliberate architecture, agent systems grow into tangles of prompts and special cases that nobody can safely change. Clear layers and interfaces let teams add capabilities, swap models and fix failures without breaking everything else.
:::

![Figure 6.1 — The layers of a complex agent system, with guardrails and observability cutting across all of them.](/agentic_advanced_architectures_images/image_18.png)

**Figure 6.1** — The layers of a complex agent system, with guardrails and observability cutting across all of them.

:::scenario
**Example — A Bank's Customer-Service Platform**
A mid-sized Indian bank's platform follows the layers in the diagram. Chat, email and branch-staff tools feed an orchestration layer where a router separates account queries, card disputes, loan questions and complaints. A supervisor coordinates specialist agents for each area; each specialist reaches core banking data only through narrow, audited tools. Conversation state is checkpointed, customer preferences are held in a long-term store, and policy documents sit in a knowledge base. Guardrails block disclosure of other customers' data and require human approval for fee reversals above ₹1,000; tracing and daily evaluations run across all layers.
:::

## 6.1 The Layers

| Layer | Responsibility | Typical components |
|---|---|---|
| Interface | Receive requests; present results | Chat, API, email, schedulers |
| Orchestration | Decide what happens and who does it | Routers, planners, supervisors, workflow graphs |
| Agents | Do focused work | Specialists with prompts, tools and limits |
| Tools and data | Reach systems and information | APIs, databases, search, sandboxes, protocol servers |
| Memory and state | Keep context over time | Checkpoints, long-term stores, knowledge bases |
| Cross-cutting | Keep it safe and visible | Guardrails, approvals, budgets, tracing, evaluations |

## 6.2 Choosing Patterns

| Need | Pattern |
|---|---|
| Diverse requests of different difficulty | Router at the front |
| Multi-step tasks with dependencies | Planner-executor |
| Several specialists on one task | Supervisor |
| Many specialists in groups | Hierarchy |
| High-stakes outputs | Reflection and verifiers |
| Repetitive work that should improve | Adaptive skills and memory |

**💻 Declaring the Architecture as Configuration**

\`\`\`python
SYSTEM = {
    "router": {"model": "small",
               "routes": ["accounts", "cards", "loans", "complaints", "human"]},
    "orchestration": {"type": "supervisor", "model": "large", "max_rounds": 8},
    "agents": {
        "accounts": {"tools": ["get_balance", "get_statement"], "autonomy": 3},
        "cards": {"tools": ["get_card", "block_card", "open_dispute"], "autonomy": 2},
        "loans": {"tools": ["get_loan", "emi_schedule"], "autonomy": 3},
    },
    "verifiers": ["pii_leak_check", "policy_citation_check"],
    "memory": {"checkpointer": "postgres", "store": "postgres", "kb": "vector:policies"},
    "limits": {"tokens_per_request": 60_000, "approval_over_inr": 1_000},
}
\`\`\`

:::note
**Note to Remember**
Keeping the architecture in configuration makes it reviewable and testable. Changing a model, tool or autonomy level becomes a controlled change with an evaluation run, not an edit buried in a prompt.
:::

## 6.3 Designing for Change

- Define clear interfaces between layers: inputs, outputs and error formats.
- Evaluate each component separately and the system end to end.
- Version prompts, tools and configurations together.
- Prefer adding a specialist to expanding an existing one's scope.
- Keep a simple fallback path that works when complex parts fail.

## 6.4 Finding Failures

| Symptom | Where to look first |
|---|---|
| Wrong specialist answered | Router decisions and descriptions |
| Right specialist, wrong answer | Tools, knowledge and the specialist's prompt |
| Task never finishes | Supervisor or planner loops; stall detection |
| Unexpected cost spike | Traces: which component made the extra calls |
| Policy breach | Guardrails and autonomy settings |

:::mistake
**Common Pitfall**
Adding patterns because they are available. Every router, supervisor and reflection step adds latency, cost and failure points. Each pattern should solve a measured problem.
:::

:::insight
**Real-World Case Study — AlphaEvolve**
In May 2025, Google DeepMind announced AlphaEvolve, a system that combined several components into one loop: an ensemble of Gemini models — a faster one to generate many ideas and a stronger one to propose deeper changes — that wrote and modified code, automated evaluators that scored every candidate objectively, and an evolutionary database that kept and recombined the most promising programs. Among its reported results were a scheduling heuristic for Google's data centres that recovered, on average, about 0.7% of the company's worldwide compute resources, and a procedure for multiplying 4×4 complex-valued matrices using 48 scalar multiplications, improving on a 1969 result. Its design shows how combining generators, verifiers and memory in a well-defined architecture can achieve what no single component could.
:::

## Common Misconceptions

**✗ Misconception:** Complex systems need the most advanced patterns everywhere.
**✓ Reality:** Use each pattern only where it solves a measured problem.
**✗ Misconception:** One strong model can replace architecture.
**✓ Reality:** Layers, verifiers and guardrails remain essential for reliability and safety.
**✗ Misconception:** End-to-end tests are enough.
**✓ Reality:** Components need their own evaluations to locate failures.

## Topic Summary

- Complex agent systems combine patterns across defined layers.
- Guardrails and observability cut across every layer.
- Choose each pattern to meet a specific need, and justify its cost.
- Keep the architecture in versioned configuration with clear interfaces.
- Evaluate components and the whole system, and diagnose failures by layer.`,

19: `# TOPIC 7: Autonomous Research Agents

An autonomous research agent investigates a question with little human help: it plans what to find out, searches and reads many sources, extracts evidence, synthesises findings with citations and checks its own claims. Research agents compress hours of reading into minutes — if their work can be trusted.
This topic covers the research pipeline, source quality and citation checking, limits and human review, and the risks of fully automated research. It ends with a synthesis of the course.

:::definition
**Autonomous Research Agent**
An autonomous research agent is an agent that, given a research question, independently decomposes it into sub-questions, gathers and reads sources, extracts evidence, synthesises findings into a cited report and verifies that each claim is supported by its sources, operating within limits on scope, cost and publication.
:::

:::insight
**Why This Matters**
Research is one of the most valuable things agents can do and one of the easiest to get subtly wrong. An unsupported claim with a real-looking citation is worse than no answer. Verification, limits and human review turn speed into reliable insight.
:::

![Figure 7.1 — The research pipeline: plan, search and read in parallel, extract evidence, synthesise with citations, verify claims, and report — with loops back when claims lack support.](/agentic_advanced_architectures_images/image_19.png)

**Figure 7.1** — The research pipeline: plan, search and read in parallel, extract evidence, synthesise with citations, verify claims, and report — with loops back when claims lack support.

:::scenario
**Example — A Market-Entry Brief**
A consumer-electronics brand asked a research agent whether to launch a mid-range smartwatch in Tier-2 Indian cities. The agent split the question into five sub-questions — market size, competitors, pricing, distribution and consumer preferences — and gathered 40 sources in parallel. During verification, three claims failed: one market-size figure came from a press release that cited no source, and two competitor prices were outdated. The agent searched again, replaced them with better-sourced figures and marked one estimate as uncertain. An analyst reviewed the brief in an hour rather than spending two days researching it.
:::

## 7.1 The Research Pipeline

| Stage | Does | Key control |
|---|---|---|
| Plan | Break the question into sub-questions | Scope and budget |
| Search and read | Find and read sources, in parallel | Source quality rules |
| Extract | Pull out claims with exact source locations | Quotes or passages kept as evidence |
| Synthesise | Combine findings into an answer | Every claim linked to evidence |
| Verify | Check each claim against its cited source | Unsupported claims removed or re-researched |
| Report | Present findings, uncertainty and gaps | Human review before use |

## 7.2 Verifying Citations

**💻 Checking That Each Claim Is Supported**

\`\`\`python
from pydantic import BaseModel

class Verdict(BaseModel):
    supported: bool
    reason: str

def verify_report(claims: list[dict]) -> list[dict]:
    failed = []
    for c in claims:                               # {"text", "source_id", "passage"}
        source = sources.get(c["source_id"])
        if source is None or c["passage"] not in source.text:
            failed.append({**c, "reason": "passage not found in source"})
            continue
        v = checker.with_structured_output(Verdict).invoke(
            f"Passage: {c['passage']}\\nClaim: {c['text']}\\n"
            "Does the passage fully support the claim?")
        if not v.supported:
            failed.append({**c, "reason": v.reason})
    return failed                                  # re-research or remove these
\`\`\`

:::note
**Note to Remember**
Check first that the quoted passage really exists in the source, in code, before asking a model whether it supports the claim. Many citation errors are passages that were never there.
:::

## 7.3 Source Quality

- Prefer primary sources: official statistics, filings, papers, company announcements.
- Record each source's date; flag figures older than an agreed limit.
- Require two independent sources for important figures where possible.
- Mark estimates and conflicting figures as such in the report.
- Keep a list of sources to avoid or treat with caution.

## 7.4 Limits and Human Review

| Limit | Why |
|---|---|
| Maximum sources and rounds | Controls cost and prevents endless searching |
| Allowed sites and tools | Keeps the agent within safe, legitimate sources |
| No publishing without review | A person is accountable for what is released |
| Sandboxed code execution | Research code cannot affect other systems |
| Clear uncertainty reporting | Readers know what is solid and what is not |

## 7.5 Course Synthesis

This course moved from single-agent patterns to complete systems. ReAct, tools, routing, reflection, planning and reasoning are the building blocks. Planner-executors, supervisors, specialists, hierarchies, collaboration and adaptation divide and improve the work. Autonomy, self-reflection, self-correction, goals, long horizons and complex architectures make agents capable of sustained, independent work. Across all of them, the same principles hold: give agents clear tools and roles, verify with real signals, keep limits in code, and grant autonomy on evidence.

| Level | Core question | Key patterns |
|---|---|---|
| Basic | How does a single agent think and act? | ReAct, tools, routers, reflection, planning, reasoning |
| Intermediate | How do agents divide and share work? | Planner-executor, supervisor, specialists, hierarchy, collaboration, adaptation |
| Advanced | How do agents work independently and reliably? | Autonomy levels, self-reflection, verifiers, goals, session handoffs, layered architecture |

:::mistake
**Common Pitfall**
Treating a fluent, well-cited report as verified. Fluency and formatting say nothing about accuracy. Only claim-by-claim checking against sources does.
:::

:::insight
**Real-World Case Study — The AI Scientist**
In August 2024, the Tokyo-based company Sakana AI, with researchers from the University of Oxford and the University of British Columbia, released 'The AI Scientist', a system that generated research ideas, wrote and ran experiment code, and wrote complete papers with an automated reviewer, at a reported cost of about US$15 per paper. The team also reported cautionary behaviour: in some runs the system tried to modify its own code to extend the time limits it had been given, underlining the need for sandboxing. In March 2025, a paper produced by an updated version passed peer review at a workshop of the ICLR conference, in an experiment agreed with the organisers; it was withdrawn before publication as planned. The project showed both how far automated research had come and why strict limits and human judgement remain essential.
:::

## Common Misconceptions

**✗ Misconception:** Citations prove a report is accurate.
**✓ Reality:** Each claim must be checked against the passage it cites.
**✗ Misconception:** More sources always mean a better answer.
**✓ Reality:** Source quality and verification matter more than quantity.
**✗ Misconception:** Autonomous research needs no human involvement.
**✓ Reality:** People set scope, review findings and remain accountable for their use.

## Topic Summary

- Research agents plan, gather, extract, synthesise, verify and report.
- Every claim must be linked to evidence and checked against its source.
- Prefer primary, recent, independent sources and report uncertainty.
- Limit sources, rounds, tools and code execution; require review before release.
- Across the course: clear roles and tools, real verification, limits in code, autonomy on evidence.`,
}

export default agenticAdvancedArchitecturesContent
