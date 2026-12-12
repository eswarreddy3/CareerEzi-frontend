// Agent Reasoning, Planning & Decision Making — Basic → Intermediate → Advanced (18 topics)
// Extracted verbatim from Course_5.docx (Course 5 of 11, Agentic AI domain).
// Diagrams served from /public/agentic_reasoning_planning_images/image_*.png
// Course id: "agentic-reasoning-planning"  →  registered in content/index.ts
//
// Create these in the super-admin UI (/super-admin/courses); lesson `order` is
// global across the course, so it must match the keys below exactly.
//
//   Basic         — How agents reason, represent goals, break down tasks, choose actions, decide, and loop.
//     1  Agent Reasoning Fundamentals
//     2  Goals & Objectives
//     3  Task Decomposition
//     4  Action Selection
//     5  Decision Making
//     6  Agent Loops
//   Intermediate  — How agents build plans, execute them step by step, revise them, and act in ReAct loops.
//     7  Planning Fundamentals
//     8  Sequential Planning
//     9  Multi-Step Tasks
//    10  Plan Execution
//    11  Plan Revision
//    12  ReAct Agents
//   Advanced      — Dynamic and adaptive planning, planner-executor designs, reflection, self-correction and autonomous decisions.
//    13  Dynamic Planning
//    14  Planner-Executor Agents
//    15  Reflection
//    16  Self-Correction
//    17  Adaptive Planning
//    18  Autonomous Decision Making

const agenticReasoningPlanningContent: Record<number, string> = {
1: `# TOPIC 1: Agent Reasoning Fundamentals

Reasoning is the work an agent does between receiving information and choosing what to do: interpreting what it sees, inferring what it cannot see, predicting what its actions will cause, and deciding which question to answer next. In LLM agents, this reasoning is carried out by the model as text or internal thinking, shaped by the structure the system gives it.
This topic introduces the building blocks of agent reasoning: the state the agent reasons about, the main shapes reasoning can take — a chain, a tree, or a checked chain — and the practical question of how much reasoning each step deserves.

:::definition
**Agent Reasoning**
Agent reasoning is the process of transforming the agent's current information — goal, observations, memory and rules — into conclusions and a next step, through inference, prediction and evaluation, carried out by the model within a structure defined by the agent's design.
:::

:::insight
**Why This Matters**
Reasoning structure, not just model strength, decides whether an agent explores alternatives, catches its own errors, or commits to its first idea. Choosing the right structure for each kind of step is one of the main levers on agent quality and cost.
:::

![Figure 1.1 — Three shapes of reasoning: a single chain, a tree that explores and prunes alternatives, and a chain with a check after each step.](/agentic_reasoning_planning_images/image_1.png)

**Figure 1.1** — Three shapes of reasoning: a single chain, a tree that explores and prunes alternatives, and a chain with a check after each step.

:::scenario
**Example — One Problem, Three Shapes**
An agent must work out why a monthly sales report is ₹1 lakh lower than finance's figure. As a chain, it reasons 'probably a missing region → check regions → all present → …' and may never consider other causes. As a tree, it lists three hypotheses — missing region (a), currency conversion (b), late invoices (c) — prunes (b) quickly because all sales are in rupees, and explores (a) and (c) further until one branch, late invoices, explains the gap. As a checked chain, each step is tested: after 'all regions present', a query confirms the region count before moving on. Trees suit diagnosis; checked chains suit calculations and data work; simple chains suit routine steps.
:::

## 1.1 What the Agent Reasons About

| Element | Question | Example |
|---|---|---|
| Goal | What am I trying to achieve? | Reconcile the sales figure |
| Current state | What is true right now? | Report shows ₹42.1 lakh; finance ₹43.1 lakh |
| Observations | What have I just learned? | All 4 regions present |
| Beliefs | What do I think is likely? | Late invoices were excluded |
| Options | What could I do next? | Query invoices by date; ask finance |
| Predictions | What will each option tell or change? | Invoice query will confirm or rule out |

Keeping these separate in the agent's working state — especially facts versus beliefs — is one of the simplest ways to improve reasoning. A belief that is never labelled as a belief tends to be treated as a fact two steps later.

## 1.2 The Three Shapes

| Shape | How it works | Cost | Best for |
|---|---|---|---|
| Chain | One line of reasoning, step after step | Lowest | Routine steps, clear tasks |
| Tree | Generate alternatives, evaluate, expand the best | High (many calls) | Diagnosis, puzzles, design choices |
| Checked chain | Chain with a verification after key steps | Moderate | Calculations, data, code, facts |

**💻 A Minimal Tree-of-Thought Step**

\`\`\`python
def expand(state, k=3):
    # ask the model for k different next hypotheses or steps
    return llm.propose(state, n=k)

def score(state):
    # a check, a test, or a model judgement between 0 and 1
    return evaluator(state)

frontier = [initial_state]
for depth in range(3):
    candidates = [c for s in frontier for c in expand(s)]
    frontier = sorted(candidates, key=score, reverse=True)[:2]   # keep best 2
    if score(frontier[0]) > 0.9:
        break
best = frontier[0]
\`\`\`

## 1.3 How Much Reasoning Each Step Needs

Reasoning costs time and tokens. A useful rule is to match reasoning effort to the step's difficulty and stakes: minimal reasoning for lookups and formatting, a short chain for ordinary decisions, and a tree or verified chain for hard or high-stakes ones.

:::scenario
**Example — Budgeting Reasoning in One Task**
In an expense-audit agent, reading receipts uses no explicit reasoning (just extraction), categorising each expense uses a one-line reason, and deciding whether a set of expenses breaks policy uses a checked chain: each rule is applied and verified against the policy text. The agent spends most of its reasoning budget on the one step where mistakes matter.
:::

:::mistake
**Common Pitfall**
Uniformly heavy reasoning on every step makes agents slow and expensive without improving the steps that were already easy.
:::

## 1.4 Where Reasoning Gets Its Evidence

Reasoning is only as good as its inputs. Agent reasoning improves most when conclusions are tied to evidence from tools — data, documents, tests — rather than to the model's memory. A good habit to build into agents is that every important conclusion names its evidence, and any conclusion without evidence is marked as an assumption to check.

:::insight
**Real-World Case Study — Tree of Thoughts**
In 2023, researchers from Princeton and Google DeepMind introduced 'Tree of Thoughts', letting a model generate several candidate reasoning steps, evaluate them, and search over the resulting tree with backtracking. On the 'Game of 24' puzzle — combine four numbers with arithmetic to make 24 — GPT-4 with chain-of-thought prompting solved about 4% of problems, while Tree of Thoughts solved about 74%. The result showed that for problems where early choices matter, exploring alternatives beats committing to a single line — at the cost of many more model calls.
:::

## Common Misconceptions

**✗ Misconception:** Reasoning is something the model does on its own.
**✓ Reality:** The system shapes reasoning: what state is visible, which structure is used, and what is checked.
**✗ Misconception:** More reasoning always gives better results.
**✓ Reality:** Match effort to difficulty and stakes; heavy reasoning on easy steps wastes time and money.
**✗ Misconception:** Tree search is always better than a single chain.
**✓ Reality:** It helps where early choices matter and results can be evaluated; elsewhere it mostly adds cost.

## Topic Summary

- Agents reason about goals, state, observations, beliefs, options and predictions.
- Keep facts and beliefs separate in the agent's working state.
- Three shapes: chain (cheap), tree (explores), checked chain (verifies).
- Match reasoning effort to each step's difficulty and stakes.
- Tie important conclusions to evidence from tools; mark the rest as assumptions.`,

2: `# TOPIC 2: Goals & Objectives

A goal says what the agent should achieve. But most real goals leave room for many acceptable outcomes — and some are better than others. Objectives turn 'better' into something the agent can compare: lower cost, faster delivery, higher quality, fewer risks.
This topic shows how to separate hard constraints from soft objectives, how to combine several objectives into a score, how to handle trade-offs, and how to make goals the agent can check progress against.

:::definition
**Goals and Objectives**
A goal is the outcome an agent must achieve. Objectives are the measurable qualities — such as cost, time, quality or risk — by which the agent compares acceptable ways of achieving the goal. Constraints are conditions every acceptable solution must satisfy.
:::

:::insight
**Why This Matters**
Without explicit objectives, agents choose between valid options arbitrarily or by whatever the model happens to favour. With them, choices become consistent, explainable and tunable by the people who own the agent.
:::

![Figure 2.1 — Hard constraints filter options; weighted objectives rank what remains.](/agentic_reasoning_planning_images/image_2.png)

**Figure 2.1** — Hard constraints filter options; weighted objectives rank what remains.

:::scenario
**Example — Choosing a Laptop Vendor**
Four vendors can supply the laptop. Vendors C and D are removed by hard constraints: C cannot deliver by Friday and D exceeds the ₹90,000 limit. Vendors A and B both qualify, so the objectives decide. With weights of 0.5 for cost, 0.3 for early arrival and 0.2 for rating, A scores 0.72 and B 0.67: B is cheaper, but A arrives a day earlier and is better rated. The agent chooses A and records the scores, so a manager who prefers lowest cost can change the weights rather than argue with the agent's judgement.
:::

## 2.1 Constraints vs. Objectives

| — | Hard constraint | Soft objective |
|---|---|---|
| Meaning | Must be satisfied | Better or worse |
| If not met | Option is rejected | Option scores lower |
| Examples | Budget cap, deadline, approved vendors | Lower cost, faster, higher rating |
| Where enforced | Code (filters, validators) | Scoring, model judgement |

:::mistake
**Common Pitfall**
Treating a hard constraint as an objective ('prefer staying under budget') lets the agent trade it away for a good score elsewhere. If it must never be violated, make it a constraint and enforce it in code.
:::

## 2.2 Scoring Several Objectives

The simplest way to combine objectives is a weighted sum of normalised values. Normalise each objective to 0–1 (1 is best), multiply by its weight, and add. The weights express priorities and should be set by the agent's owners, not invented by the model.

**💻 Weighted Scoring**

\`\`\`python
WEIGHTS = {"cost": 0.5, "arrival": 0.3, "rating": 0.2}

def normalise(options):
    lo_c, hi_c = min(o.cost for o in options), max(o.cost for o in options)
    for o in options:
        o.n_cost = 1 - (o.cost - lo_c) / max(hi_c - lo_c, 1)   # cheaper = higher
        o.n_arrival = 1 - o.days_to_arrive / 5
        o.n_rating = o.rating / 5

def choose(options):
    valid = [o for o in options if meets_constraints(o)]    # hard filters
    normalise(valid)
    for o in valid:
        o.score = (WEIGHTS["cost"] * o.n_cost +
                   WEIGHTS["arrival"] * o.n_arrival +
                   WEIGHTS["rating"] * o.n_rating)
    return max(valid, key=lambda o: o.score)
\`\`\`

:::note
**Note to Remember**
When objectives are hard to compute in code — 'tone of a reply', 'quality of a summary' — a model can rate them against a rubric, and those ratings can feed the same weighted score.
:::

## 2.3 Trade-offs and Priorities

- Lexicographic priorities: satisfy the first objective as well as possible, then use the second only to break ties (e.g. safety first, then cost).
- Thresholds: 'good enough' levels — any delivery within 3 days is fine, then optimise cost.
- Weighted sums: continuous trade-offs between objectives.
- Asking the user: when the trade-off is personal (price vs. speed for this trip), present the top options and let the person choose.

:::scenario
**Example — Thresholds Before Weights**
A travel agent first applies thresholds — total travel time under 10 hours, at most one stop — and then ranks the remaining flights by price. The thresholds reflect what the traveller told it; the ranking reflects the company's cost objective. Without the thresholds, the cheapest flight was often a 22-hour journey with two stops.
:::

## 2.4 Clarifying the Objective

Users rarely state objectives fully. 'Find me a good hotel' hides preferences about price, location, and rating. For consequential tasks, agents should clarify the objectives before starting — one or two targeted questions — rather than guess and redo the work later.

**💬 Objective-Clarifying Instruction**

\`\`\`prompt
Before starting a task that involves choosing between options
(vendors, flights, hotels, plans), check whether you know:
1. the hard limits (budget, deadline, must-haves), and
2. what matters most among cost, speed and quality.
If either is unclear and the choice is costly to change, ask ONE
short question that covers both. Otherwise proceed and state the
assumption you made.
\`\`\`

:::insight
**Real-World Case Study — Research Agents That Ask First**
Deep-research agents released by major AI labs in late 2024 and 2025 — which spend many minutes searching and synthesising sources — commonly begin by asking the user a few clarifying questions about scope, time period, depth or intended use before starting the long task. For example, OpenAI's deep research feature, launched in February 2025, typically asks such questions before running. The design reflects the cost asymmetry discussed here: a short clarification up front is cheap, while researching the wrong objective for twenty minutes is expensive.
:::

## Common Misconceptions

**✗ Misconception:** A clear goal is enough to choose well.
**✓ Reality:** Many options satisfy a goal; objectives and weights decide which is best.
**✗ Misconception:** The model should decide the weights.
**✓ Reality:** Weights express the owner's priorities; set them explicitly and let the model apply them.
**✗ Misconception:** Soft objectives can stand in for limits.
**✓ Reality:** Anything that must never be violated belongs in hard constraints enforced in code.

## Topic Summary

- Goals define outcomes; objectives compare acceptable ways to reach them; constraints filter options.
- Enforce hard constraints in code; score soft objectives.
- Combine objectives with normalised weighted sums, thresholds or priorities.
- Weights belong to the agent's owners; record scores so choices are explainable.
- Clarify objectives up front for consequential, costly-to-change tasks.`,

3: `# TOPIC 3: Task Decomposition

Task decomposition is how an agent turns a goal it cannot achieve in one action into pieces it can. The most useful model of decomposition comes from hierarchical planning: compound tasks break down into sub-tasks through methods, some with alternative methods, until the leaves are primitive actions — tool calls.
This topic covers hierarchical decomposition, AND and OR structures, choosing methods, the right depth of decomposition, and how decomposition is represented and executed in an agent.

:::definition
**Hierarchical Task Decomposition**
Hierarchical task decomposition breaks a compound task into sub-tasks using methods — recipes for accomplishing the task — recursively, until every leaf is a primitive action the agent can execute directly. Some tasks have several alternative methods; others require all their sub-tasks.
:::

:::insight
**Why This Matters**
A hierarchy makes large tasks tractable, shows where alternatives exist, and lets the agent reuse proven methods for common sub-tasks instead of re-inventing them each time.
:::

![Figure 3.1 — A complaint-resolution task decomposed into Diagnose (AND), Remedy (OR: pick one method) and Close (AND), with tool calls as leaves.](/agentic_reasoning_planning_images/image_3.png)

**Figure 3.1** — A complaint-resolution task decomposed into Diagnose (AND), Remedy (OR: pick one method) and Close (AND), with tool calls as leaves.

:::scenario
**Example — Walking the Tree**
'Resolve late-delivery complaint' requires all three children. Diagnose is an AND node: the agent must call both \`get_order\` and \`track_parcel\`. Remedy is an OR node: exactly one of reship, voucher or refund is chosen, based on conditions — stock available and customer still wants the item → reship; item not needed → refund; minor delay → voucher. Close is an AND node: reply to the customer and log the ticket. Because the structure is explicit, the agent never forgets to log the ticket, and never both reships and refunds.
:::

## 3.1 Compound Tasks, Methods and Actions

| Element | Meaning | Example |
|---|---|---|
| Compound task | Needs breaking down | Onboard a supplier |
| Method | A recipe for a compound task, with conditions | Domestic supplier method; foreign supplier method |
| AND decomposition | All sub-tasks required | Collect documents AND verify tax ID AND create record |
| OR decomposition | Exactly one method chosen | Pay by bank transfer OR by card |
| Primitive action | Directly executable | \`verify_gstin(gstin)\` |

## 3.2 Representing a Decomposition

**💻 A Method Library**

\`\`\`python
METHODS = {
  "resolve_late_delivery": [
    {"when": "always",
     "subtasks": ["diagnose", "remedy", "close"]}],
  "diagnose": [
    {"when": "always", "subtasks": ["get_order", "track_parcel"]}],
  "remedy": [                                   # OR: first matching method
    {"when": "lost and in_stock and customer_wants_item", "subtasks": ["reship"]},
    {"when": "lost and not customer_wants_item",          "subtasks": ["refund"]},
    {"when": "delayed_days <= 3",                          "subtasks": ["voucher"]}],
  "close": [
    {"when": "always", "subtasks": ["reply", "log_ticket"]}],
}

def decompose(task, state):
    if task in PRIMITIVES:
        return [task]
    method = next(m for m in METHODS[task] if holds(m["when"], state))
    return [a for t in method["subtasks"] for a in decompose(t, state)]
\`\`\`

In LLM agents, a method library can be written by developers (for common processes), generated by the model (for new tasks), or a mix: the model chooses and adapts library methods, and only invents a new method when none fits.

## 3.3 Choosing Methods

At OR nodes, the agent must choose. Conditions in the method library handle clear cases; the model handles judgement cases. When a condition depends on information not yet known — is the item in stock? — the agent must gather that information first, which is why diagnosis sub-tasks usually come before remedy sub-tasks.

:::scenario
**Example — A Missing Condition**
The remedy methods depended on \`customer_wants_item\`, but nothing in the diagnosis gathered it. The agent guessed, and sometimes reshipped items customers had already bought elsewhere. Adding an \`ask_customer_preference\` sub-task to Diagnose, used only when the parcel was lost, filled the gap.
:::

## 3.4 How Deep to Go

Decompose until each leaf can be done by one tool call or one short model step with a checkable result. Stop earlier when a composite tool already handles a sub-tree. Going deeper than necessary creates long, brittle plans; stopping too early leaves the agent with vague steps it cannot execute or verify.

:::mistake
**Common Pitfall**
Letting the model decompose freely, with no library and no depth guidance, often produces inconsistent structures for the same kind of task. For recurring tasks, capture good decompositions as methods and reuse them.
:::

:::insight
**Real-World Case Study — Recursive Plans in Generative Agents**
The 'Generative Agents' study from Stanford and Google (2023) populated a small simulated town with 25 LLM-driven characters who planned their days, interacted and remembered events. Each agent created a broad plan for the day, then recursively decomposed it into hour-long chunks and then into 5–15-minute actions, revising as events occurred. This hierarchical approach produced more coherent, believable behaviour than planning moment by moment — for example, one agent's plan to host a party led to invitations spreading and several agents turning up at the right time.
:::

## Common Misconceptions

**✗ Misconception:** Decomposition is just a numbered list of steps.
**✓ Reality:** A hierarchy with methods, conditions, AND and OR nodes captures alternatives and structure that a flat list hides.
**✗ Misconception:** The model should invent a new decomposition each time.
**✓ Reality:** For recurring tasks, reusable methods give consistency; let the model adapt them.
**✗ Misconception:** Deeper decomposition is always more precise.
**✓ Reality:** Stop when leaves are single, checkable actions; deeper plans become brittle.

## Topic Summary

- Compound tasks decompose via methods into sub-tasks, down to primitive actions (tool calls).
- AND nodes need all children; OR nodes choose one method by conditions.
- Represent decompositions as method libraries that code or the model can use.
- Gather information needed for method conditions before choosing.
- Decompose until leaves are single checkable actions; reuse methods for recurring tasks.`,

4: `# TOPIC 4: Action Selection

At every step, an agent must choose one action from its options: a tool call, a question to the user, a final answer, or stopping. Action selection is the mechanism behind that choice — how candidates are generated, how they are evaluated, and how one is picked.
This topic covers candidate generation, the two main evaluation dimensions — usefulness and feasibility — deterministic versus model-driven selection, and how to handle ties, uncertainty and 'no good option'.

:::definition
**Action Selection**
Action selection is the process by which an agent chooses its next action from a set of candidates, typically by estimating each candidate's usefulness toward the goal and its feasibility in the current state, subject to rules and permissions.
:::

:::insight
**Why This Matters**
Good plans still fail if individual action choices are poor: a useful action that cannot succeed right now, or a feasible action that does not move the goal forward. Separating usefulness from feasibility makes choices both ambitious and realistic.
:::

![Figure 4.1 — Candidate actions scored on usefulness and feasibility; the product ranks them.](/agentic_reasoning_planning_images/image_4.png)

**Figure 4.1** — Candidate actions scored on usefulness and feasibility; the product ranks them.

:::scenario
**Example — Getting the Item Before the Weekend**
Four actions are considered. Rerouting the parcel via the courier would be very useful, but the courier API reports that parcels already at a hub cannot be rerouted — feasibility 0.3. Asking the customer to wait is fully feasible but barely useful for the goal. Standard reship is feasible but arrives Monday. Express reship from Chennai scores well on both: the stock tool shows units available and the express service confirms Saturday delivery. Combined score 0.81 — the agent chooses it. The usefulness estimates came from the model; the feasibility values came from tools.
:::

## 4.1 Generating Candidates

- From the plan: the next step or steps it specifies.
- From tools: the actions currently available and permitted.
- From the model: proposals given the goal and state.
- Always-available actions: ask the user, finish, escalate.
- From a method library: the options at the current OR node.

In many agents, candidate generation is implicit: the model sees the tools and chooses one in a single step. Making candidates explicit — especially for important decisions — lets the system check feasibility with tools before committing.

## 4.2 Usefulness and Feasibility

| Dimension | Question | Best source |
|---|---|---|
| Usefulness | If it succeeds, how much does it advance the goal? | Model judgement, goal criteria |
| Feasibility | Can it succeed now, given state and resources? | Tools, preconditions, permissions |
| Cost | What does it consume? | Known prices, token and time estimates |
| Risk | What could go wrong? | Action type, reversibility, policy |

**💻 Useful × Feasible Selection**

\`\`\`python
def select_action(goal, state, candidates):
    scored = []
    for a in candidates:
        if not permitted(a, state.user):
            continue
        useful = llm.rate_usefulness(goal, state, a)     # 0..1
        feasible = check_feasibility(a, state)           # 0..1 from tools/preconditions
        scored.append((useful * feasible - cost_penalty(a), a))
    if not scored or max(scored)[0] < 0.2:
        return ASK_USER                                   # no good option
    return max(scored)[1]
\`\`\`

## 4.3 Rules Before Judgement

Some action choices should be deterministic: if the order is not found, ask for the order number; if the customer asks for a human, escalate. Encoding such rules before the model's judgement makes common cases fast and consistent, and leaves the model to handle the genuinely open choices.

:::scenario
**Example — A Rule That Saved Steps**
An agent often spent two or three steps searching creatively when a customer gave an invalid order number. A rule — 'if \`get_order\` returns \`NOT_FOUND\`, the next action is to ask the customer to confirm the number' — replaced the search with one question. Median steps for these conversations dropped from 5 to 3.
:::

## 4.4 When No Option Is Good

Sometimes every candidate scores poorly. The right action then is usually to ask for information, report the situation, or stop — not to take the least-bad action. Setting a minimum score below which the agent must ask or escalate prevents low-quality actions.

:::mistake
**Common Pitfall**
An agent forced to always 'do something' will eventually do the wrong thing confidently. Make 'ask' and 'stop' first-class options with a threshold that triggers them.
:::

:::insight
**Real-World Case Study — SayCan: Useful and Possible**
Google's SayCan research (2022) applied language models to robots. The language model scored how useful each of the robot's skills would be for an instruction such as 'I spilled my drink, can you help?', while a learned 'affordance' model scored how likely each skill was to succeed from the robot's current position and view. Multiplying the two chose actions that were both relevant and achievable — for example, finding a sponge before trying to wipe. The approach substantially improved task success on a real mobile robot and is a clean illustration of the usefulness × feasibility principle for any agent.
:::

## Common Misconceptions

**✗ Misconception:** The model's first choice is the action selection.
**✓ Reality:** Robust selection checks permissions and feasibility, applies rules, and considers ask/stop options.
**✗ Misconception:** Usefulness is all that matters.
**✓ Reality:** A highly useful action that can't succeed now wastes a step. Feasibility comes from tools and state.
**✗ Misconception:** Agents should always take some action.
**✓ Reality:** Asking, reporting and stopping are valid actions when no option scores well.

## Topic Summary

- Action selection chooses the next action from generated candidates.
- Evaluate usefulness (model, goal) and feasibility (tools, preconditions), plus cost and risk.
- Apply deterministic rules for common cases before model judgement.
- Filter by permissions before scoring.
- Use a minimum score that triggers asking, reporting or stopping.`,

5: `# TOPIC 5: Decision Making

Action selection chooses the next step. Decision making is broader: choosing between courses of action whose outcomes are uncertain, where each option carries different probabilities, costs and risks. A refund, a reshipment or waiting a few days are not just actions — they are bets on how the future will unfold.
This topic covers decision making under uncertainty: outcome trees, expected value, risk attitude, where probabilities come from, and how to make agent decisions consistent and reviewable.

:::definition
**Decision Making Under Uncertainty**
Decision making under uncertainty is choosing among options whose consequences are not certain, by considering the possible outcomes of each, their likelihoods and their values or costs, together with the decision-maker's attitude to risk and any constraints.
:::

:::insight
**Why This Matters**
Many agent decisions have real financial and customer consequences. Treating them as structured decisions — with explicit outcomes, probabilities and values — makes them better on average, consistent across cases, and explainable when challenged.
:::

![Figure 5.1 — Three options for a late parcel, each with possible outcomes, their probabilities and consequences.](/agentic_reasoning_planning_images/image_5.png)

**Figure 5.1** — Three options for a late parcel, each with possible outcomes, their probabilities and consequences.

:::scenario
**Example — Reading the Late-Parcel Tree**
Waiting two days costs nothing if the parcel arrives, which historical data says happens 70% of the time for parcels delayed at this hub — but the 30% chance of loss means an angry customer and a reship anyway, later. Reshipping now always costs about ₹1,300, and 40% of the time both parcels arrive; but the customer is happy in every case. Refunding is simplest but may lose the sale. For a first-time customer with a small order, the agent's policy weights customer satisfaction highly, so reshipping wins. For a repeat customer who has said 'no rush', waiting is reasonable. The structure is the same; the values differ by context.
:::

## 5.1 Expected Value

The expected value of an option is the sum, over its possible outcomes, of each outcome's probability times its value. It tells you which option is best on average over many similar decisions — which is exactly the situation of an agent making the same kind of decision thousands of times.

**💻 Expected Value of Options**

\`\`\`python
OPTIONS = {
  "wait":   [(0.70,     0),            # arrives: no cost
             (0.30, -1300 - 800)],      # lost: reship later + churn risk
  "reship": [(0.40, -1300),             # both arrive: extra item cost
             (0.60, -1300)],            # only new arrives
  "refund": [(1.00, -1300 - 300)],      # refund + chance of lost sale
}

def ev(outcomes):
    return sum(p * v for p, v in outcomes)

best = max(OPTIONS, key=lambda o: ev(OPTIONS[o]))
# wait: -630, reship: -1300, refund: -1600  → 'wait' on pure cost;
# the policy below adds customer-experience value before deciding.
\`\`\`

:::note
**Note to Remember**
The ₹800 'churn cost' is itself an estimate of lost future business. Making such values explicit — even roughly — is what allows people to review and adjust the agent's decisions.
:::

## 5.2 Risk Attitude

Expected value treats a certain loss of ₹1,000 the same as a 10% chance of losing ₹10,000. Organisations often do not: they prefer to avoid rare large losses. Agents can reflect this with rules such as 'reject any option with more than a 5% chance of a loss above ₹50,000' or by weighting bad outcomes more heavily.

| Attitude | Rule of thumb | Example |
|---|---|---|
| Risk-neutral | Maximise expected value | Routine small refunds |
| Risk-averse | Penalise bad outcomes; cap worst case | Large payments, legal matters |
| Worst-case limit | Reject options with unacceptable worst cases | Anything that could leak data |

## 5.3 Where Probabilities Come From

- Historical data: how often did parcels delayed at this hub eventually arrive?
- Tools and models: a delivery-prediction service, a fraud score.
- Rules of thumb set by experts: '80% of address issues are fixed by one call'.
- Model estimates: acceptable as a last resort, clearly labelled as rough.

:::mistake
**Common Pitfall**
Language models are not reliable sources of numeric probabilities for business outcomes. Where decisions matter, feed probabilities from data or dedicated models, and use the LLM to identify outcomes and explain the decision.
:::

:::scenario
**Example — Data Beats Guessing**
An agent initially estimated 'probability parcel arrives' itself, typically saying 'about 80%'. Actual data showed the figure varied from 95% (delays at metro hubs) to 40% (delays at a particular regional hub during monsoon). Replacing the model's guess with a lookup from delivery history changed dozens of decisions a week and reduced reshipping costs without increasing complaints.
:::

## 5.4 Decisions Involving Other People

Many agent decisions depend on how people will respond: will the customer accept a voucher, will the supplier agree to a discount? These are strategic decisions. Useful practices include considering the other party's likely goals, preferring offers that are acceptable to both sides, and being honest about what the agent can and cannot do.

:::insight
**Real-World Case Study — Cicero and Strategic Decisions**
In 2022, Meta AI's Cicero became the first AI system to achieve human-level performance in the board game Diplomacy, a game centred on negotiation, alliances and trust among seven players. Cicero combined a language model with a strategic planning engine that predicted other players' likely moves and chose its own actions and messages accordingly. Playing anonymously in an online league, it ranked in the top 10% of players who played more than one game. Its design — model others' intentions, plan jointly with what they will likely do, and communicate consistently with its plans — maps directly onto agents that negotiate or coordinate with people.
:::

## Common Misconceptions

**✗ Misconception:** A good agent just picks the obviously best option.
**✓ Reality:** Under uncertainty, 'best' depends on outcomes, probabilities, values and risk attitude.
**✗ Misconception:** The LLM can estimate probabilities accurately.
**✓ Reality:** Use data or dedicated models for probabilities that matter; the LLM structures and explains.
**✗ Misconception:** Expected value is always the right criterion.
**✓ Reality:** Risk-averse rules and worst-case limits are often appropriate for large or irreversible losses.

## Topic Summary

- Structure decisions as options, outcomes, probabilities and values.
- Expected value finds the best option on average across many similar decisions.
- Reflect risk attitude with penalties or worst-case limits.
- Source probabilities from data or dedicated models, not model guesses.
- For decisions involving others, model their goals and communicate consistently.`,

6: `# TOPIC 6: Agent Loops

Everything an agent does happens inside a loop: observe, think, act, check, repeat. The loop itself is a few lines of code. What makes it reliable are the guards around it — the counters, detectors, meters and checks that decide when it continues, when it finishes, and when it must stop.
This topic covers loop variants, the guards every loop needs, how to detect when a loop is stuck, and how loop design interacts with state and cost.

:::definition
**Agent Loop**
An agent loop is the control structure that repeatedly gathers observations, invokes the model to decide the next action, executes that action, and evaluates progress, together with guards that terminate or redirect the loop based on goals, limits and failure patterns.
:::

:::insight
**Why This Matters**
A loop without guards is the source of the most expensive agent failures: runaway costs, endless repetition, and tasks that never report back. A loop with good guards finishes, stops safely, or asks for help — every time.
:::

![Figure 6.1 — The core loop surrounded by six guards: step counter, budget meter, repeat detector, goal check, stuck detector and state saver.](/agentic_reasoning_planning_images/image_6.png)

**Figure 6.1** — The core loop surrounded by six guards: step counter, budget meter, repeat detector, goal check, stuck detector and state saver.

:::scenario
**Example — The Guards in Action**
A procurement agent is asked to find three quotes for office chairs. Steps 1–6 go well: it finds two suppliers and requests quotes (state saver checkpoints each). At step 7, it calls \`search_suppliers\` with the same query as step 2 — the repeat detector adds a note: 'This exact search was already done; try a different query or source.' By step 11, no new supplier has been found for four steps — the stuck detector triggers, and the agent reports: 'Two quotes received; could not find a third supplier within the approved list. Options: widen to non-approved suppliers (needs approval) or proceed with two.' The step counter (limit 15) and budget meter were never reached.
:::

## 6.1 Loop Variants

| Variant | Structure | Use for |
|---|---|---|
| Simple loop | think → act → observe until done | Short tasks with few steps |
| Plan–act loop | plan once, then loop over steps | Predictable tasks |
| Act–verify loop | act, then check result before continuing | Tasks with side effects or calculations |
| Nested loop | outer loop over sub-goals, inner loop per sub-goal | Long tasks with phases |
| Event loop | wake on event, act briefly, sleep | Monitoring and long-running work |

## 6.2 The Guards

**💻 A Guarded Loop**

\`\`\`python
def run(task, max_steps=15, budget_inr=40):
    state = load_or_init(task)
    seen_calls, last_progress, stale = set(), 0, 0
    for step in range(state.step, max_steps):
        if state.cost_inr > budget_inr:
            return stop(state, "budget reached")
        action = llm.decide(context_for(state))
        if action.kind == "finish":
            if goal_met(state):                       # verify, don't trust
                return finish(state)
            state.note("Goal not yet met: " + unmet_criteria(state)); continue
        sig = (action.tool, freeze(action.args))
        if sig in seen_calls:                         # repeat detector
            state.note("This exact call was already made. Try something different.")
            continue
        seen_calls.add(sig)
        result = execute(action, state)
        state.record(action, result); save(state)     # checkpoint
        if state.progress > last_progress:
            last_progress = state.progress; stale = 0
        else:
            stale += 1
        if stale >= 4:                                # stuck detector
            return escalate(state, "no progress in 4 steps")
    return stop(state, "step limit reached")
\`\`\`

:::note
**Note to Remember**
Notice that 'finish' is verified: the loop checks the goal criteria itself rather than trusting the model's claim that it is done.
:::

## 6.3 Measuring Progress

Stuck detection requires a notion of progress. Good progress signals are specific to the task: criteria met, new facts found, items processed, tests passing. Generic signals — 'the model produced output' — are useless, because a stuck agent produces plenty of output.

:::scenario
**Example — A Progress Signal for Research**
For a research agent, 'progress' was defined as the number of distinct, relevant sources recorded in its notes. When searches kept returning pages already recorded, progress stayed flat, and after four steps the loop asked the agent to either narrow the question or write up what it had. This turned endless searching into a concise report.
:::

:::mistake
**Common Pitfall**
Resetting the progress counter whenever the model writes a new plan lets an agent loop forever by re-planning. Count progress by results in the world, not by changes in the agent's intentions.
:::

## 6.4 Loops, State and Cost

Each loop iteration re-sends context to the model, so costs grow with both the number of steps and the size of the context. Keep the loop's state compact, save it after every step so the loop can resume after interruptions, and record per-step cost so budget guards have accurate information.

:::insight
**Real-World Case Study — An Agent Stuck in a Cave**
In early 2025, Anthropic ran a public livestream, 'Claude Plays Pokémon', in which Claude played the classic Game Boy game through an agent loop with tools for pressing buttons and a memory of notes. Viewers watched it make genuine progress — earning badges — but also spend very long periods stuck, including repeatedly circling one cave, misjudging its surroundings and revisiting the same failed strategies. The stream became a widely discussed illustration of loop behaviour over long horizons: without effective progress tracking and memory of what had already failed, even a capable model can loop far longer than a person would.
:::

## Common Misconceptions

**✗ Misconception:** The loop ends when the model says it's done.
**✓ Reality:** Verify the goal criteria before accepting 'finish'.
**✗ Misconception:** A step limit is enough protection.
**✓ Reality:** Also guard budget, repeats, stagnation and save state for recovery.
**✗ Misconception:** Any model output counts as progress.
**✓ Reality:** Progress must be measured by results in the world, specific to the task.

## Topic Summary

- Agent loops repeat observe → think → act → check; variants include plan–act, act–verify, nested and event loops.
- Guards: step counter, budget meter, repeat detector, verified goal check, stuck detector, state saver.
- Define task-specific progress signals; don't reset them on re-planning.
- Checkpoint state each step so loops can resume.
- Track per-step cost so budget guards work.`,

7: `# TOPIC 1: Planning Fundamentals

Planning means working out, before acting, a sequence of actions that will reach a goal. Classical AI treated planning as search through a space of states; modern LLM agents plan in language. Both views are useful, and understanding the classical one explains a great deal about when LLM planning succeeds and fails.
This topic introduces the core ideas — states, actions, goals, plans — the difference between generating a plan and verifying it, and the roles LLMs play best in planning.

:::definition
**Planning**
Planning is the process of finding a sequence (or structure) of actions that transforms the current state of the world into a state where the goal holds, taking into account what each action requires and what it changes.
:::

:::insight
**Why This Matters**
A plan lets an agent see the whole path before taking the first step: it reveals prerequisites, dependencies and dead ends early, and gives a structure against which progress can be checked. Without planning, agents discover problems only after acting.
:::

![Figure 1.1 — States connected by actions. The plan is the path from the start state to the goal state.](/agentic_reasoning_planning_images/image_7.png)

**Figure 1.1** — States connected by actions. The plan is the path from the start state to the goal state.

:::scenario
**Example — Why the Path Matters**
The order begins in the state 'placed, unpaid'. Several actions are possible, and not all lead to the goal. Requesting cancellation leads to 'cancelled' — a dead end for delivery. Paying and then finding the item out of stock leads to a state from which shipping is only possible after restocking. The green path — pay, pack, ship, deliver — is the plan. An agent that thinks in states can notice that 'pack' requires stock and check stock before paying is taken, rather than discovering the problem after the customer has been charged.
:::

## 1.1 The Parts of a Planning Problem

| Part | Meaning | Example |
|---|---|---|
| Initial state | What is true now | Order placed; not paid |
| Goal | What must become true | Order delivered |
| Actions | What can be done | pay, pack, ship, deliver, cancel |
| Preconditions | What each action requires | pack requires paid and in stock |
| Effects | What each action changes | \`ship\` makes \`status = shipped\` |
| Plan | Actions that reach the goal | \`[pay, pack, ship, deliver]\` |

## 1.2 Generating vs. Verifying Plans

Generating a good plan and checking whether a plan is valid are different skills. Checking is often mechanical — does each action's precondition hold when it runs? does the goal hold at the end? — and can be done by code. Generating requires imagination about what could work. LLMs are good at proposing plausible plans; they are less reliable at guaranteeing that a plan is correct.

**💻 A Simple Plan Checker**

\`\`\`python
def check_plan(plan, state, actions, goal):
    s = set(state)
    for i, name in enumerate(plan):
        a = actions[name]
        missing = a.pre - s
        if missing:
            return f"Step {i+1} '{name}' needs {missing}, which isn't true yet."
        s = (s - a.delete) | a.add
    if not goal <= s:
        return f"Plan ends without achieving {goal - s}."
    return "valid"

# the model proposes; the checker verifies; errors go back to the model
\`\`\`

:::note
**Note to Remember**
The combination — model proposes, checker verifies, errors fed back — is far more reliable than trusting the model's plan alone.
:::

## 1.3 What LLMs Bring to Planning

| Strength | Weakness |
|---|---|
| Understanding goals stated in plain language | Guaranteeing that every precondition is respected |
| Common-sense knowledge of how tasks usually go | Long plans with many interacting constraints |
| Proposing reasonable first plans quickly | Noticing subtle dead ends |
| Adapting plans to unusual situations | Consistency: same problem, different plans |

:::scenario
**Example — A Plausible but Invalid Plan**
Asked to arrange a vendor payment, a model proposed: create purchase order, pay invoice, receive goods, get approval. It reads naturally, but in this company payment requires approval and goods receipt first. A checker with those preconditions rejected the plan at step 2, returned the reason, and the model reordered it correctly on the second attempt.
:::

## 1.4 Choosing a Planning Approach

For well-understood processes with strict rules, write the plan structure in code or use a classical planner, with the LLM filling in details. For open-ended tasks in messy environments, let the LLM plan, but verify what can be verified and re-plan as information arrives.

:::mistake
**Common Pitfall**
Letting an LLM plan high-stakes, rule-heavy processes (payments, compliance steps) without a checker invites plans that sound right and break a rule.
:::

:::insight
**Real-World Case Study — PlanBench and 'LLM-Modulo'**
Researchers led by Subbarao Kambhampati at Arizona State University built PlanBench (2023), testing LLMs on classical planning problems such as Blocksworld. Models of that time produced valid plans for only a small fraction of problems on their own, and performance dropped further when action names were disguised so the model could not rely on familiar wording. The same group proposed 'LLM-Modulo' frameworks (2024), in which LLMs generate candidate plans and external verifiers check them, feeding back errors. Later reasoning models improved considerably on such benchmarks, but the generate-and-verify design remains the recommended way to use LLMs for plans that must be correct.
:::

## Common Misconceptions

**✗ Misconception:** If the plan reads well, it is valid.
**✓ Reality:** Plausible plans can violate preconditions. Verify plans where rules matter.
**✗ Misconception:** LLMs replace classical planning.
**✓ Reality:** They complement it: LLMs understand goals and propose; checkers and planners guarantee correctness.
**✗ Misconception:** Planning means writing a to-do list.
**✓ Reality:** Planning reasons about states, preconditions and effects so the actions actually reach the goal.

## Topic Summary

- A planning problem has an initial state, goal, actions with preconditions and effects, and a plan.
- Generating plans and verifying plans are different; verification can often be automated.
- LLMs are good at proposing plans from plain-language goals; less reliable at guaranteeing validity.
- Use generate-and-verify: model proposes, checker validates, errors go back.
- Use code or classical planners for strict processes; LLM planning with verification for open tasks.`,

8: `# TOPIC 2: Sequential Planning

Sequential planning produces an ordered list of actions where each depends on what came before. Most business processes are sequential: you cannot place an order before approval, or ship before packing. Getting the order right means tracking what each action needs and what it makes true.
This topic covers precondition–effect reasoning, representing sequential plans, validating order, combining LLMs with formal planners, and handling steps whose effects are uncertain.

:::definition
**Sequential Planning**
Sequential planning is the construction of an ordered sequence of actions in which each action's preconditions are satisfied by the initial state or by the effects of earlier actions, and the final state satisfies the goal.
:::

:::insight
**Why This Matters**
Order errors are among the most common planning failures: a step that needs information not yet gathered, or an action that undoes an earlier one. Explicit preconditions and effects make these errors detectable before execution.
:::

![Figure 2.1 — A purchasing sequence. Each action needs facts established by earlier actions; the facts grow as the plan proceeds.](/agentic_reasoning_planning_images/image_8.png)

**Figure 2.1** — A purchasing sequence. Each action needs facts established by earlier actions; the facts grow as the plan proceeds.

:::scenario
**Example — The Approval Must Come First**
Placing an order requires \`approved = yes\`, which only \`request_approval\` provides, and \`request_approval\` requires a \`quote_id\`, which only \`get_quote\` provides. Reading the facts row beneath the actions shows the chain: after step 1 the quote ID is known; after step 2 approval is known; after step 3 the PO number is known; after step 4 delivery is booked and the goal is met. If the agent swapped steps 2 and 3, \`place_order\` would run while \`approved\` is still unknown — the checker catches this before any real order is placed.
:::

## 2.1 Describing Actions for Sequencing

**💻 Action Descriptions With Preconditions and Effects**

\`\`\`python
ACTIONS = {
  "get_quote":         {"pre": {"vendor_approved"},
                         "add": {"quote_id"}},
  "request_approval":  {"pre": {"quote_id"},
                         "add": {"approved"}},
  "place_order":       {"pre": {"approved"},
                         "add": {"po_number"}},
  "schedule_delivery": {"pre": {"po_number"},
                         "add": {"delivery_booked"}},
}
GOAL = {"delivery_booked"}
\`\`\`

These descriptions can live alongside tool definitions. Adding a short 'requires' and 'provides' line to each tool's description also helps the model order its own calls correctly.

## 2.2 Common Ordering Errors

| Error | Example | How to catch |
|---|---|---|
| Missing prerequisite | Refund before confirming delivery status | Precondition check |
| Wrong order | Send confirmation before booking | Precondition check |
| Clobbering | Update address after label printed | Check effects that invalidate earlier steps |
| Redundant steps | Fetch the same order twice | Detect repeated effects |
| Unreachable goal | No action provides a needed fact | Checker reports missing provider |

:::scenario
**Example — Clobbering**
A plan updated a customer's shipping address after the shipping label had been generated. Both steps succeeded, but the parcel went to the old address. Declaring that \`update_address\` \`invalidates label_generated\` let the checker flag the plan, and the model moved the address update before label generation.
:::

## 2.3 LLMs Plus Formal Planners

For domains with many strict rules, a useful architecture is to let the LLM translate the natural-language goal and situation into a formal planning problem, let a classical planner find a guaranteed-valid plan, and let the LLM translate the plan back into steps and explanations.

:::insight
**Real-World Case Study — LLM+P**
The LLM+P approach (University of Texas at Austin, 2023) used an LLM to convert natural-language planning problems into PDDL, the standard language of classical planners, then ran a classical planner to solve them, and finally converted the plan back to natural language. On a set of benchmark domains, LLM+P found optimal plans for most problems, whereas the LLM planning directly produced valid plans far less often. The approach works best where the domain can be described formally once — a situation common in business processes with defined steps and rules.
:::

## 2.4 Uncertain Effects

Real actions do not always have their intended effects: approval might be refused, a supplier might not reply. Sequential plans should mark such steps and include what to do on each outcome, or be revised when the outcome is known.

**💬 Sequential Planning Prompt With Outcomes**

\`\`\`prompt
Plan the steps to reach the goal using only these actions.
Each action lists what it REQUIRES and what it PROVIDES.

{{action_list}}

Goal: {{goal}}
Known now: {{facts}}

Rules:
- A step may only use facts that are known now or provided by an
  earlier step.
- For any step whose result is uncertain (marked 'may fail'), say
  what the next step is if it fails.
Return JSON: {"steps": [{"action", "requires", "provides",
                         "if_fails"}]}
\`\`\`

:::mistake
**Common Pitfall**
A sequential plan that assumes every step succeeds is really a best-case scenario. Mark uncertain steps and plan their failure paths, or plan to re-plan.
:::

## Common Misconceptions

**✗ Misconception:** Ordering is obvious to the model.
**✓ Reality:** Models frequently misorder steps with hidden prerequisites. Make requirements explicit and check them.
**✗ Misconception:** If each step is valid alone, the sequence is valid.
**✓ Reality:** Later steps can invalidate earlier ones (clobbering). Check effects across the sequence.
**✗ Misconception:** Sequential plans can assume success.
**✓ Reality:** Uncertain steps need failure branches or re-planning.

## Topic Summary

- Sequential plans order actions so each step's preconditions are met by earlier effects.
- Describe actions with requires/provides (and invalidates) to enable checking.
- Catch missing prerequisites, wrong order, clobbering, redundancy and unreachable goals.
- For strict domains, pair LLMs with formal planners (LLM+P style).
- Mark uncertain steps and plan what happens if they fail.`,

9: `# TOPIC 3: Multi-Step Tasks

Real agent tasks are rarely one or two steps. Researching a market, reconciling accounts, onboarding a supplier or fixing a bug can take ten, twenty or fifty actions. As tasks lengthen, small per-step error rates compound, context fills up, and the agent must keep track of where it is.
This topic covers the specific challenges of multi-step tasks — compounding error, state tracking, context growth and long horizons — and the design techniques that keep long tasks on course.

:::definition
**Multi-Step Task**
A multi-step task is a task that requires a sequence of many dependent actions and observations to complete, so that success depends on per-step reliability, correct tracking of progress and state, and recovery from intermediate errors.
:::

:::insight
**Why This Matters**
Many agents look impressive on short tasks and fall apart on long ones. Understanding why — and building for length from the start — is what makes agents useful for substantial work.
:::

![Figure 3.1 — Illustrative: success falls quickly with task length at 95% per-step reliability. Checkpoints that catch most errors keep long tasks viable.](/agentic_reasoning_planning_images/image_9.png)

**Figure 3.1** — Illustrative: success falls quickly with task length at 95% per-step reliability. Checkpoints that catch most errors keep long tasks viable.

:::scenario
**Example — A 30-Step Reconciliation**
An accounts agent reconciles 30 supplier statements, one step per statement. Without checks, even a 95% per-step success rate means the whole run is correct only about 21% of the time — most runs contain at least one mistake somewhere. The team added a verification after each statement (totals must match the ledger within ₹1) and a retry when they don't. The check catches most errors, and in their measurements the full-run success rate rose to around 74%. The remaining failures were flagged rather than silently wrong.
:::

## 3.1 What Makes Long Tasks Hard

| Challenge | Why it happens | Response |
|---|---|---|
| Compounding error | Each step can fail; failures propagate | Verify key steps; recover early |
| State tracking | Hard to remember what's done | Explicit task state and progress record |
| Context growth | History fills the window | Summaries, notes, fresh contexts per phase |
| Goal drift | Original goal buried | Pin goal and criteria; re-check them |
| Cost and time | Many model calls | Composite tools, smaller models for easy steps |

## 3.2 Structure Long Tasks Into Phases

Long tasks become manageable when split into phases with clear outputs: gather, analyse, decide, act, report. Each phase can run with a fresh, compact context containing only the goal, the previous phase's output and what this phase needs. The outputs of each phase are checkpoints.

**💻 Phased Execution**

\`\`\`python
PHASES = [
  ("gather",  "Collect all 30 statements and ledger balances",   check_all_collected),
  ("match",   "Match each statement to ledger entries",           check_all_matched),
  ("explain", "Explain each mismatch with evidence",              check_explanations),
  ("report",  "Write the reconciliation report",                  check_report_format)]

outputs = load_checkpoint(task) or {}
for name, brief, check in PHASES:
    if name in outputs:
        continue                                   # resume after interruption
    result = run_agent(brief, inputs=outputs, goal=task.goal)
    ok, problems = check(result)
    if not ok:
        result = run_agent(brief + f"\\nFix: {problems}", inputs=outputs, goal=task.goal)
    outputs[name] = result
    save_checkpoint(task, outputs)
\`\`\`

## 3.3 Tracking State and Progress

- Keep a structured task state outside the model: items done, items pending, results so far.
- For item-by-item work, use a work list the agent ticks off, not free-form memory.
- Report progress in terms of the task: '17 of 30 statements matched; 2 mismatches'.
- Make every phase resumable from its checkpoint.

:::scenario
**Example — The Work List**
An agent processing 120 vendor invoices originally 'remembered' which ones it had done through its conversation history. After a context summary, it lost track and processed eleven invoices twice. Replacing memory with a work list in the database — each invoice marked pending, done or failed — made duplicates impossible and let a person see progress at any time.
:::

:::mistake
**Common Pitfall**
Relying on the model's conversation history to know what has been done fails as soon as history is summarised or truncated. Track progress in explicit state.
:::

## 3.4 Measuring Long-Task Performance

Short benchmarks overstate what agents can do on long tasks. Measure on your own long tasks, and record where in the task failures occur — early failures suggest planning problems; late failures suggest state or context problems.

:::insight
**Real-World Case Study — GAIA**
GAIA, a benchmark released in 2023 by researchers from Meta, Hugging Face and others, poses real-world questions that are simple for people but require several steps of browsing, file reading, tool use and reasoning to answer. In the original paper, human respondents answered about 92% correctly, while GPT-4 equipped with plugins answered about 15%. Scores have risen substantially since, but GAIA's harder levels — which need the most steps — have consistently remained the most difficult, illustrating how task length and the number of tools involved drive difficulty.
:::

## Common Misconceptions

**✗ Misconception:** If an agent handles 5-step tasks, it can handle 50-step tasks.
**✓ Reality:** Errors compound and context grows; long tasks need phases, checkpoints and explicit state.
**✗ Misconception:** The conversation history is the agent's record of progress.
**✓ Reality:** History gets summarised or truncated. Keep progress in explicit, persistent state.
**✗ Misconception:** One final check is enough.
**✓ Reality:** Verify at checkpoints so errors are caught near where they happen.

## Topic Summary

- Multi-step tasks suffer from compounding errors, state tracking, context growth, drift and cost.
- Split long tasks into phases with clear outputs and checks; run each with fresh context.
- Track progress in explicit state and work lists; make phases resumable.
- Verify at checkpoints; recover close to where errors occur.
- Measure on your own long tasks and note where failures happen.`,

10: `# TOPIC 4: Plan Execution

A plan is only a description. Plan execution turns it into actions: resolving each step's inputs, running the step, recording the result, checking it, and moving to the next — while watching for anything that means the plan no longer fits.
This topic covers executor design, variable binding between steps, step status tracking, execution monitoring, and the choice between model-driven and code-driven execution.

:::definition
**Plan Execution**
Plan execution is the process of carrying out a plan's steps in the correct order — binding each step's inputs to known values or earlier results, invoking the corresponding actions, recording outcomes and status, and monitoring for deviations that require plan revision.
:::

:::insight
**Why This Matters**
Many plan failures happen during execution, not in the plan: a mis-copied ID, a step run before its input is ready, a failed step silently skipped. A disciplined executor prevents these and makes it obvious when re-planning is needed.
:::

![Figure 4.1 — An executor's view of a plan: each step references earlier results by variable, and has a status.](/agentic_reasoning_planning_images/image_10.png)

**Figure 4.1** — An executor's view of a plan: each step references earlier results by variable, and has a status.

:::scenario
**Example — Executing the Parcel Plan**
The planner wrote five steps with references: \`list_orders\` uses \`#E1\` (the customer found in step 1), \`track_parcel\` uses \`#E2\` (the order ID), and so on. The executor ran step 1, stored \`C-5521\` as \`#E1\`, substituted it into step 2, stored \`40028821\` as \`#E2\`, and is now running step 3. Steps 4 and 5 are pending. Because the executor substitutes values itself, the model never retypes the order number, and because step 5 is marked for approval, the executor will pause there rather than send the reply automatically.
:::

## 4.1 Executor Responsibilities

| Responsibility | What it means |
|---|---|
| Ordering | Run steps only when their dependencies are done |
| Binding | Replace references (\`#E1\`) with actual values |
| Invocation | Call the tool through the normal execution layer |
| Recording | Store each result and status in task state |
| Checking | Run the step's check, if defined |
| Monitoring | Detect failures or surprises that invalidate the plan |
| Pausing | Stop at approval steps; resume when approved |

## 4.2 Plans With Variables

**💻 A Simple Executor**

\`\`\`python
import re

def resolve(args, results):
    # replace "#E2" references with earlier results
    return {k: results[v] if isinstance(v, str) and re.fullmatch(r"#E\\d+", v) else v
            for k, v in args.items()}

def execute_plan(plan, state):
    for step in plan:                       # already in dependency order
        if state.status.get(step.id) == "done":
            continue                        # resume support
        if step.approval and not approved(step, state):
            state.status[step.id] = "awaiting_approval"; return "paused"
        args = resolve(step.args, state.results)
        out = run_tool(step.tool, args)
        if out.error or not step.check(out):
            state.status[step.id] = "failed"; return ("replan", step.id, out)
        state.results[step.id] = out.value
        state.status[step.id] = "done"; save(state)
    return "complete"
\`\`\`

:::note
**Note to Remember**
Returning ('replan', step, reason) instead of crashing hands control back to the planner with exactly the information it needs.
:::

## 4.3 Execution Monitoring

Monitoring watches for signs that the plan's assumptions no longer hold: a step fails, a result is surprising, the environment changes, or the goal changes. Each can trigger plan revision (the next topic).

| Signal | Example | Typical response |
|---|---|---|
| Step failure | Tool error that retries don't fix | Revise from this step |
| Check failure | Totals don't reconcile | Investigate, then revise |
| Surprising result | Customer has two accounts | Pause; clarify; revise |
| World change | Price changed since quote | Re-validate remaining steps |
| Goal change | User adds a requirement | Re-plan with updated goal |

:::scenario
**Example — A Surprising Result**
Step 1 of a plan found not one customer but two with the same phone number. The plan assumed one. The executor's check ('exactly one customer') failed, execution paused, and the agent asked the user which account was meant — rather than continuing with the first match and possibly acting on the wrong account.
:::

## 4.4 Model-Driven vs. Code-Driven Execution

In model-driven execution, the model reads the plan and decides each call itself, which is flexible but costs a model call per step and risks deviations. In code-driven execution, as above, code runs the plan and calls the model only for steps that need judgement or for re-planning. Code-driven execution is faster, cheaper and more predictable when plans are well-formed.

:::insight
**Real-World Case Study — ReWOO**
ReWOO ('Reasoning WithOut Observation', 2023) separated a planner that writes the whole plan up front — with placeholders such as \`#E1\` for results not yet known — from workers that execute each step and a solver that combines the results. Because the model did not need to be called with the growing history after every tool result, the authors reported roughly five times better token efficiency than a ReAct-style baseline on a multi-step question-answering benchmark, with comparable or better accuracy. The placeholder-and-executor design shown in this topic comes directly from this line of work.
:::

## Common Misconceptions

**✗ Misconception:** Executing a plan is just calling each step.
**✓ Reality:** Execution also binds inputs, checks results, tracks status, pauses for approval and monitors assumptions.
**✗ Misconception:** The model should copy IDs between steps.
**✓ Reality:** Let the executor bind references so values are copied exactly.
**✗ Misconception:** Failed steps can be skipped to finish the plan.
**✓ Reality:** Later steps may depend on them. Stop and revise instead.

## Topic Summary

- Plan execution orders, binds, invokes, records, checks, monitors and pauses.
- Use variable references (\`#E1\`) resolved by code for exact data flow.
- Track status per step so execution can pause and resume.
- Monitor failures, check results, surprises and changes; trigger revision.
- Prefer code-driven execution for well-formed plans; call the model where judgement is needed.`,

11: `# TOPIC 5: Plan Revision

Plans meet reality and reality wins. A step fails, a supplier doesn't respond, a check reveals the assumption was wrong. Plan revision is how an agent adjusts: deciding how much of the plan to change, keeping what is still valid, and avoiding the twin traps of never re-planning and re-planning constantly.
This topic covers revision triggers, the three scopes of revision, preserving completed work, and designing revision prompts and policies.

:::definition
**Plan Revision**
Plan revision is the modification of an existing plan in response to new information — failures, surprises, changed conditions or goals — ranging from repairing a single step, to re-planning the remaining steps, to replacing the plan entirely, while preserving valid completed work.
:::

:::insight
**Why This Matters**
Without revision, agents either fail at the first surprise or push ahead with plans that no longer fit. With poorly controlled revision, they thrash — rewriting plans endlessly and repeating actions. Structured revision gives robustness without chaos.
:::

![Figure 5.1 — After step 3 fails: repair just that step, re-plan from step 3 onwards, or replace the whole plan.](/agentic_reasoning_planning_images/image_11.png)

**Figure 5.1** — After step 3 fails: repair just that step, re-plan from step 3 onwards, or replace the whole plan.

:::scenario
**Example — Three Different Failures at Step 3**
In a supplier-onboarding plan, step 3 is 'verify GST number'. Case one: the tool returned a format error because the agent included a space — repair the step (S3′) and continue. Case two: the GST portal is down for the day — keep steps 1–2, and re-plan from step 3 to collect bank details now and verify GST tomorrow (T3, T4). Case three: the documents show the supplier is actually based abroad, so the domestic onboarding process doesn't apply at all — replace the whole plan with the foreign-supplier process (U1–U3). The failure is at the same step each time; the right scope of revision depends on why.
:::

## 5.1 Revision Triggers

| Trigger | Example |
|---|---|
| Unrecoverable step failure | Tool keeps failing after correction attempts |
| Failed check | Result doesn't meet the step's check |
| Broken assumption | 'One account per customer' turns out false |
| New information | Customer says they'll be away until Monday |
| Changed goal or constraint | Budget reduced mid-task |
| No progress | Several steps without advancing criteria |

## 5.2 Choosing the Scope

| Scope | When | Keeps |
|---|---|---|
| Repair step | Local problem: input, tool choice, format | Everything else |
| Re-plan suffix | Remaining approach no longer works | Completed steps |
| Re-plan all | Goal or core assumption changed | Useful facts learned |

**💬 Revision Prompt With Scope**

\`\`\`prompt
Execution stopped at step {{step_id}}.
Reason: {{reason}}
Completed steps and results: {{done}}
Remaining plan: {{remaining}}
Goal: {{goal}}

First decide the smallest change that fixes this:
- "repair": change only step {{step_id}}
- "suffix": keep completed steps; rewrite the remaining steps
- "full": the goal or a key assumption changed; write a new plan
Explain your choice in one sentence, then return the revised plan.
Never repeat a completed step that changed data.
\`\`\`

## 5.3 Preserving Work and Avoiding Thrash

- Never undo or repeat completed side-effecting steps without an explicit reason.
- Carry forward facts learned, even when replacing the plan.
- Limit revisions per task (e.g. 3) before escalating.
- Record each revision and its reason in the task state.
- Detect oscillation: returning to a plan already tried.

:::scenario
**Example — Oscillation**
An agent booking a meeting alternated between two plans: book room A (failed: room busy at 3 pm) and book room B (failed: too small). After each failure it re-planned back to the other option. A revision log showing both plans had already failed, plus a rule forbidding a return to a failed plan without new information, pushed the agent to a third option: ask whether the meeting could move to 4 pm, when room A was free.
:::

:::mistake
**Common Pitfall**
Re-planning is not free progress. An agent that re-plans after every step spends most of its budget planning. Revise on triggers, not by habit.
:::

## 5.4 Learning Inside the Task

:::insight
**Real-World Case Study — AdaPlanner**
AdaPlanner (Georgia Tech, 2023) had an LLM agent write a plan as code, execute it in interactive environments such as ALFWorld (text-based household tasks) and MiniWoB++ (web interface tasks), and refine the plan when feedback showed it was going wrong. It distinguished 'in-plan' refinement — adjusting the next steps when an observation matched expectations imperfectly — from 'out-of-plan' refinement — rewriting the plan when an assertion in the plan failed. It also saved successful plans as examples for later tasks. The distinction between small in-plan adjustments and larger out-of-plan rewrites corresponds to the repair and re-plan scopes in this topic.
:::

## Common Misconceptions

**✗ Misconception:** When something fails, re-plan from scratch.
**✓ Reality:** Use the smallest scope that fixes the problem; keep valid work.
**✗ Misconception:** More re-planning means a more adaptive agent.
**✓ Reality:** Unnecessary re-planning wastes budget and causes thrashing. Revise on clear triggers.
**✗ Misconception:** A revised plan can freely redo earlier steps.
**✓ Reality:** Never repeat side-effecting steps without an explicit reason.

## Topic Summary

- Revise plans on failures, failed checks, broken assumptions, new information, goal changes or no progress.
- Choose scope: repair step, re-plan suffix, or re-plan all.
- Preserve completed work and learned facts; never repeat side effects casually.
- Limit revisions, log them, and detect oscillation.
- Revise on triggers, not by habit.`,

12: `# TOPIC 6: ReAct Agents

A ReAct agent interleaves reasoning and acting: at each step it thinks about what it knows, chooses an action, observes the result, and thinks again. It is the most widely used agent architecture because it is simple, flexible and works well for tasks where the right next step depends on what was just learned.
This topic looks at the ReAct agent as a system: its components, how to implement it, its strengths and weaknesses compared with planning-first agents, and how to measure and improve it.

:::definition
**ReAct Agent**
A ReAct agent is an agent architecture in which a loop controller repeatedly asks the model for a reasoning step and an action, executes the action, appends the observation to a scratchpad, and continues until the model produces a final answer or a stop rule fires.
:::

:::insight
**Why This Matters**
ReAct agents are the default starting point for many agent projects. Knowing their internal structure — and their characteristic failure modes — lets you build them well and recognise when a different architecture would serve better.
:::

![Figure 6.1 — The components of a ReAct agent: model, scratchpad, tool registry, parser/validator, stop rules and the loop controller that ties them together.](/agentic_reasoning_planning_images/image_12.png)

**Figure 6.1** — The components of a ReAct agent: model, scratchpad, tool registry, parser/validator, stop rules and the loop controller that ties them together.

:::scenario
**Example — Tracing One Step Through the Components**
The loop controller sends the model the goal and the scratchpad (three earlier thought–action–observation entries). The model returns a thought and a call to \`check_stock\`. The parser/validator confirms it is a well-formed call to a registered tool with valid arguments. The tool registry's executor runs it, with permissions checked. The observation — '4 units in Chennai' — is appended to the scratchpad. Stop rules are checked: no final answer yet, step 4 of 12, no repeats, budget fine. The controller logs the step and starts the next one.
:::

## 6.1 Components

| Component | Responsibility |
|---|---|
| Model | Produces a thought and either an action or a final answer |
| Scratchpad | Ordered record of thoughts, actions and observations |
| Tool registry | Tool definitions, executor, permissions |
| Parser / validator | Distinguishes action vs. answer; validates calls |
| Stop rules | Final answer, step cap, repeats, budget, stagnation |
| Loop controller | Runs steps, applies rules, logs the trace |

## 6.2 Implementation

**💻 ReAct Agent Core**

\`\`\`python
class ReActAgent:
    def __init__(self, model, tools, max_steps=12):
        self.model, self.tools, self.max_steps = model, tools, max_steps

    def run(self, goal):
        pad = []                                   # scratchpad
        for step in range(self.max_steps):
            out = self.model(system=REACT_SYSTEM, goal=goal,
                             scratchpad=compact(pad), tools=self.tools.schemas())
            if out.final_answer:
                return out.final_answer, pad
            call = self.tools.validate(out.tool_call)
            if call.error:
                pad.append((out.thought, out.tool_call, f"Invalid call: {call.error}"))
                continue
            if repeated(call, pad):
                pad.append((out.thought, out.tool_call, "Already tried; choose differently."))
                continue
            obs = self.tools.execute(call)
            pad.append((out.thought, call, summarise(obs)))
        return "Stopped at step limit. Progress: " + progress(pad), pad
\`\`\`

:::note
**Note to Remember**
compact(pad) keeps the scratchpad within budget — older entries summarised, recent ones in full — so long runs don't overflow the context.
:::

## 6.3 Strengths and Weaknesses

| Strengths | Weaknesses |
|---|---|
| Adapts each step to the latest observation | One model call per step: slower, costlier |
| Simple to build and understand | Can wander without a global plan |
| Handles exploratory tasks well | Can loop on repeated actions |
| Readable trace of reasoning | Context grows with every step |

Common hybrids address the weaknesses: add a brief plan at the start (plan-then-ReAct), add a verifier before the final answer, or switch to a planner-executor design for tasks with many independent steps.

:::scenario
**Example — Adding a Brief Plan**
A research ReAct agent often chased tangents. Adding one initial step — 'List the 3–5 questions you must answer, then work through them' — and showing that list in every later step kept it focused. Average steps fell by about a third, and answers covered the required questions more consistently.
:::

## 6.4 Measuring a ReAct Agent

- Task success rate on a representative set.
- Steps per task and cost per task.
- Invalid-call rate and repeat-call rate.
- Share of runs ending by step limit (a sign of wandering).
- Where in the trace failures begin (first wrong thought or action).

:::insight
**Real-World Case Study — Closed-Loop Feedback in Robotics**
Google's 'Inner Monologue' research (2022) showed the value of the ReAct-style closed loop in a physical setting. A language model planning robot actions received feedback after each action — whether the action succeeded, what objects were detected, and answers from a human — as text in its context, and adjusted its next steps. Compared with planning without such feedback, the closed-loop approach completed substantially more long-horizon tasks in simulated and real kitchen and tabletop environments, recovering from failures such as a dropped object. The principle is the same one that makes ReAct agents robust in software environments: act, observe, and let the observation shape the next decision.
:::

## Common Misconceptions

**✗ Misconception:** ReAct agents don't need any planning.
**✓ Reality:** Adding a brief plan or checklist often improves focus without losing adaptability.
**✗ Misconception:** ReAct is always the best architecture.
**✓ Reality:** For tasks with many independent steps, planner-executor designs can be faster and cheaper.
**✗ Misconception:** If the trace reads well, the agent worked well.
**✓ Reality:** Measure outcomes, steps, cost, invalid calls and step-limit endings.

## Topic Summary

- ReAct agents loop: thought → action → observation, until a final answer or stop rule.
- Components: model, scratchpad, tool registry, parser/validator, stop rules, loop controller.
- Keep the scratchpad compact; validate calls; detect repeats.
- Strengths: adaptive, simple, readable. Weaknesses: cost per step, wandering, looping.
- Hybrids (brief plan, verifier, planner-executor) address the weaknesses.`,

13: `# TOPIC 1: Dynamic Planning

In stable environments, a full plan written at the start can be followed to the end. In changing environments — prices move, people reply late, systems go down — long up-front plans go stale within a few steps. Dynamic planning keeps planning and acting interleaved, so the plan always reflects the latest state.
This topic covers rolling-horizon planning, choosing the planning horizon, event-triggered re-planning, and how to balance planning cost against freshness.

:::definition
**Dynamic Planning**
Dynamic planning is an approach in which the agent plans only as far ahead as is useful, executes part of the plan, observes the updated state, and re-plans — continuously adapting the plan to new information rather than committing to a complete plan in advance.
:::

:::insight
**Why This Matters**
Planning too far ahead in a changing world wastes effort on steps that will never run and risks acting on outdated assumptions. Dynamic planning keeps effort focused on the near future, where information is reliable.
:::

![Figure 1.1 — A rolling horizon: each cycle plans three steps, runs the first, and re-plans with new facts.](/agentic_reasoning_planning_images/image_13.png)

**Figure 1.1** — A rolling horizon: each cycle plans three steps, runs the first, and re-plans with new facts.

:::scenario
**Example — Coordinating an Event Under Changing Replies**
An agent is organising a workshop for 25 people. On day one, it plans three steps: book the room, send invitations, order catering for 25. It runs the first (room booked). By cycle 2, eight people have declined, so the new three-step plan becomes: send invitations to the waiting list, confirm headcount, order catering. By cycle 3, the room has become too large, so the plan includes moving to a smaller room. A full 12-step plan written on day one would have ordered food for 25 and kept a room for 40 — both wrong by the time they mattered.
:::

## 1.1 Rolling-Horizon Planning

**💻 Rolling Horizon Loop**

\`\`\`python
def rolling_horizon(goal, state, horizon=3, max_cycles=20):
    for cycle in range(max_cycles):
        if goal_met(goal, state):
            return "done"
        plan = planner(goal, state, steps=horizon)   # short plan from latest state
        first = plan[0]
        result = execute(first, state)
        state = update(state, first, result)         # new facts enter here
        log(cycle, plan, first, result)
    return "limit reached"
\`\`\`

Only the first step of each short plan is executed; the rest serve to make that first step a good one — it must lead somewhere sensible. After each step, the planner sees the new state and plans again.

## 1.2 Choosing the Horizon

| Environment | Suggested horizon | Reason |
|---|---|---|
| Stable, well-known process | Full plan | Little changes; planning once is cheapest |
| Moderately changing | 3–5 steps | Enough foresight, stays fresh |
| Rapidly changing or exploratory | 1–2 steps (ReAct-like) | Future too uncertain to plan |
| Mixed | Full plan for the fixed parts; short horizon for the rest | Match horizon to each phase |

:::note
**Note to Remember**
A longer horizon is worth it when early steps must account for later ones — for example, booking travel in an order that avoids expensive changes later. A short horizon is fine when steps are mostly independent.
:::

## 1.3 Event-Triggered Re-Planning

Re-planning on every step is not always necessary. An alternative is to keep the current plan and re-plan only when an event makes it invalid: a precondition becomes false, a key value changes beyond a threshold, or a new request arrives.

:::scenario
**Example — Thresholds for Re-Planning**
A procurement agent following a purchase plan re-plans only if the quoted price changes by more than 5%, delivery slips by more than two days, or the requester changes the quantity. Small fluctuations are ignored. This cut planning calls by around 80% compared with re-planning every step, without missing the changes that mattered.
:::

:::mistake
**Common Pitfall**
Re-planning on every tiny change causes thrashing: the plan never settles, and steps are started and abandoned. Use thresholds or specific events as triggers.
:::

## 1.4 Keeping Commitments While Re-Planning

Dynamic planning must respect commitments already made: bookings held, messages sent, promises to customers. Each new plan should start from the current state including these commitments, and changing a commitment should itself be an explicit, justified step.

:::insight
**Real-World Case Study — DEPS in Minecraft**
The DEPS method ('Describe, Explain, Plan and Select', 2023) tackled long tasks in the game Minecraft, where a plan to craft an item can fail midway because a resource is missing or an action does not work as expected. When a step failed, the agent described what happened, used an LLM to explain the likely cause, and re-planned from the current state; a learned selector chose among candidate sub-goals based on how quickly each could be reached. The interactive re-planning approach roughly doubled overall performance across a large set of tasks compared with earlier LLM-planning baselines — a clear demonstration that planning should continue during execution in changing environments.
:::

## Common Misconceptions

**✗ Misconception:** A complete plan up front is always better planning.
**✓ Reality:** In changing environments, long plans go stale; short horizons stay accurate.
**✗ Misconception:** Dynamic planning means re-planning every step.
**✓ Reality:** Re-planning can be triggered by significant events instead.
**✗ Misconception:** New plans can ignore what was already committed.
**✓ Reality:** Each plan must start from the current state, including commitments.

## Topic Summary

- Dynamic planning interleaves short-horizon planning with execution.
- Rolling horizon: plan a few steps, execute the first, observe, re-plan.
- Choose the horizon by how fast the environment changes and how much steps interact.
- Use event triggers and thresholds to avoid thrashing.
- Respect existing commitments in every new plan.`,

14: `# TOPIC 2: Planner-Executor Agents

A planner-executor agent separates two jobs: deciding what to do, and doing it. A planner — usually a stronger model — maintains the plan and tracks progress. Executors — often faster, cheaper models or specialised sub-agents — carry out individual steps with their tools. The planner re-plans when progress stalls.
This topic covers the architecture, the ledgers the planner maintains, how planner and executors communicate, when this design beats a single ReAct agent, and its failure modes.

:::definition
**Planner-Executor Agent**
A planner-executor agent is an architecture in which a planning component creates and maintains a plan and a record of progress, assigns steps to one or more executor components that perform them using tools, and revises the plan based on executor results.
:::

:::insight
**Why This Matters**
Separating planning from execution lets each part be optimised: a strong model where judgement matters, fast models where work is routine, focused contexts for each executor, and a single place where the overall task is tracked.
:::

![Figure 2.1 — A planner with a task ledger and a progress ledger, directing specialised executors and re-planning when stuck.](/agentic_reasoning_planning_images/image_14.png)

**Figure 2.1** — A planner with a task ledger and a progress ledger, directing specialised executors and re-planning when stuck.

:::scenario
**Example — A Market Analysis Task**
The task: 'Compare the three largest competitors' pricing and summarise changes this quarter.' The planner writes the task ledger — known facts (our product list), guesses (the likely three competitors), and a four-step plan. The progress ledger records after each round: is the task complete, are we making progress, which executor goes next and with what instruction. The web executor finds pricing pages; the code executor builds a comparison table; the files executor saves the report. When the web executor fails twice to find one competitor's prices, the progress ledger shows 'stuck', and the planner updates its guesses (maybe the competitor publishes prices only in a PDF) and writes a new step.
:::

## 2.1 The Two Ledgers

| Ledger | Contents | Updated |
|---|---|---|
| Task ledger | Verified facts, facts to look up, educated guesses, the plan | At start and on re-plan |
| Progress ledger | Is the task done? Is progress being made? Is the agent looping? Next step, which executor, what instruction | After every step |

**💬 Progress Ledger Prompt (planner)**

\`\`\`prompt
Review the task and the latest result.

<task_ledger>{{facts_guesses_plan}}</task_ledger>
<recent_steps>{{recent}}</recent_steps>

Answer as JSON:
{
 "is_complete": {"answer": bool, "reason": str},
 "is_progressing": {"answer": bool, "reason": str},
 "is_looping": {"answer": bool, "reason": str},
 "next_executor": "web" | "code" | "files",
 "instruction": str   // self-contained, one step
}
\`\`\`

## 2.2 Planner–Executor Communication

- Instructions are self-contained: the executor sees its instruction and inputs, not the whole task history.
- Results are structured and concise: what was done, the result, any problems.
- Executors report failure honestly rather than improvising outside their instruction.
- The planner never assumes success; it reads each result before updating the ledger.

**💻 Planner-Executor Loop**

\`\`\`python
ledger = planner.make_task_ledger(task)
stalls = 0
for round in range(MAX_ROUNDS):
    progress = planner.progress_ledger(ledger, history[-5:])
    if progress.is_complete:
        return planner.final_answer(ledger, history)
    stalls = 0 if progress.is_progressing and not progress.is_looping else stalls + 1
    if stalls >= 2:
        ledger = planner.replan(ledger, history)      # update facts/guesses + new plan
        stalls = 0; continue
    result = EXECUTORS[progress.next_executor].run(progress.instruction)
    history.append((progress.next_executor, progress.instruction, result))
\`\`\`

## 2.3 When to Use It

| Use planner-executor when | Prefer a single ReAct agent when |
|---|---|
| Tasks have many steps across different tools or domains | Tasks are short or narrow |
| Some steps are routine and can use cheaper models | Every step needs the same judgement |
| Executors benefit from focused contexts | Context sharing across steps is essential |
| You need clear progress tracking and re-planning | Simplicity matters most |

:::mistake
**Common Pitfall**
Executors that receive vague instructions ('research the competitors') effectively become unplanned sub-agents. Keep executor instructions to one clear step with a defined output.
:::

## 2.4 Failure Modes

- Planner over-trusts executor claims → require evidence in results.
- Executor drifts beyond instruction → narrow tools and instructions.
- Loss of detail between executor and planner → structured results with key values.
- Endless re-planning → limit re-plans; escalate after the limit.

:::insight
**Real-World Case Study — Magentic-One**
In November 2024, Microsoft Research released Magentic-One, an open-source multi-agent system built around an Orchestrator agent that plans and directs four specialised agents: a WebSurfer, a FileSurfer, a Coder and a ComputerTerminal. The Orchestrator maintains a task ledger (facts, guesses and plan) and a progress ledger (whether the task is complete, whether progress is being made, which agent should act next and with what instruction), and it re-plans when progress stalls. Magentic-One achieved results competitive with the state of the art on several agent benchmarks, including GAIA and WebArena, demonstrating the planner-executor pattern with explicit ledgers at scale.
:::

## Common Misconceptions

**✗ Misconception:** Planner-executor is always better than ReAct.
**✓ Reality:** It adds coordination overhead; for short or narrow tasks, a single agent is simpler and as good.
**✗ Misconception:** Executors should see the whole task.
**✓ Reality:** Focused, self-contained instructions work better and keep contexts small.
**✗ Misconception:** The planner knows what executors did.
**✓ Reality:** Only through their reported results; require evidence and structure.

## Topic Summary

- Planner-executor agents separate deciding from doing.
- The planner keeps a task ledger (facts, guesses, plan) and a progress ledger (done, progressing, looping, next step).
- Executors get self-contained, single-step instructions and return structured results.
- Use it for long, multi-domain tasks with routine steps; use ReAct for short, narrow ones.
- Guard against over-trust, executor drift, lost detail and endless re-planning.`,

15: `# TOPIC 3: Reflection

Reflection is an agent reviewing its own attempts to extract lessons: what went wrong, why, and what to do differently. Used inside a task, it helps the next attempt; used inside a search, it helps prune bad branches; used across tasks, it becomes accumulated experience.
This topic focuses on reflection as part of the agent's reasoning and planning machinery: reflection after failed attempts, reflection within tree search, what makes a reflection useful, and the cost trade-offs.

:::definition
**Reflection (in Agent Planning)**
Reflection is a step in which an agent analyses the trajectory and outcome of an attempt — typically a failed or low-scoring one — to produce a concise, actionable lesson that is fed into subsequent attempts, branches or tasks.
:::

:::insight
**Why This Matters**
Without reflection, an agent that fails simply tries again with the same tendencies. With reflection, each failure makes the next attempt smarter — especially valuable where results can be checked, such as code, data queries and calculations.
:::

![Figure 3.1 — Reflection inside a tree search: failed branches produce reflections that guide later branches.](/agentic_reasoning_planning_images/image_15.png)

**Figure 3.1** — Reflection inside a tree search: failed branches produce reflections that guide later branches.

:::scenario
**Example — Writing a Data Query**
An analytics agent must produce monthly revenue by region. The search expands three first approaches. The first (value 0.3) filters by region before aggregating; both of its children fail the check that regional totals add up to the company total. The agent writes a reflection: 'Filtering by region first lost the totals — aggregate before filtering.' That reflection is included when the agent expands the remaining branches, and the third approach (0.8), which aggregates first, produces a child that passes the check. Without the reflection, the second branch might have repeated the same mistake.
:::

## 3.1 Where Reflection Fits

| Placement | What it reflects on | Feeds into |
|---|---|---|
| After a failed attempt | The whole attempt's trajectory | The next attempt at the same task |
| Inside a search | A failed or low-value branch | Expansion of other branches |
| After a task | Successes and failures | Memory for future tasks |
| Before finishing | The draft result vs. the goal | A final revision |

## 3.2 Useful Reflections

Good reflections are short, specific and actionable: they name the mistake, the evidence, and the change to make. Vague reflections ('be more careful') waste context and change nothing.

**💬 Reflection Prompt**

\`\`\`prompt
The attempt below failed the check.

Task: {{task}}
Attempt (actions and results): {{trajectory}}
Check result: {{check_output}}

Write ONE reflection of at most 2 sentences:
- the specific mistake, pointing to the step where it happened;
- what to do differently next time.
Do not restate the task. Do not give general advice.
\`\`\`

| Weak reflection | Strong reflection |
|---|---|
| 'I should be more careful with the data.' | 'Step 3 filtered by region before summing, so totals were lost. Sum first, then filter.' |
| 'The API was confusing.' | '\`get_sales\` returns paise, not rupees; divide by 100 before comparing.' |

## 3.3 Reflection in Search

Search-based agents generate several candidate steps, evaluate them, and expand the most promising. Adding reflection means failed branches do not just disappear — they leave behind a lesson that shapes subsequent expansions. The evaluator can be an objective check (tests, totals, schema validation) or a model judge.

**💻 Search With Reflection (sketch)**

\`\`\`python
reflections = []
frontier = [root]
for it in range(ITERATIONS):
    node = select(frontier)                     # highest value (+ exploration bonus)
    children = llm.expand(node, reflections=reflections, n=3)
    for c in children:
        c.value = evaluate(c)                   # tests / checks / judge
        if c.is_terminal and c.value == 1.0:
            return c
        if c.value < 0.3:
            reflections.append(llm.reflect(c.trajectory, c.feedback))
    frontier += children
    backpropagate(children)
\`\`\`

:::mistake
**Common Pitfall**
Search with reflection multiplies model calls. Reserve it for high-value tasks with reliable evaluators; for routine tasks, a single attempt with a check is usually enough.
:::

## 3.4 Keeping Reflections Honest

A reflection generated without evidence can be wrong — blaming the wrong step or inventing a cause. Ground reflections in the actual trajectory and check output, prefer causes that the evidence directly shows, and discard reflections that did not help when applied.

:::insight
**Real-World Case Study — Language Agent Tree Search (LATS)**
Language Agent Tree Search (LATS), from researchers at the University of Illinois (2023), combined Monte Carlo tree search with LLM-generated actions, LLM-based value estimates, environment feedback and self-reflection on failed trajectories. The reflections were stored and used as context for later search iterations. LATS reported strong results across programming, question-answering and web-shopping tasks — for example, a pass@1 score of about 92.7% on the HumanEval programming benchmark with GPT-4 — showing how reflection, search and external feedback reinforce each other.
:::

## Common Misconceptions

**✗ Misconception:** Reflection means the agent re-reads its answer.
**✓ Reality:** Useful reflection analyses a trajectory against feedback and produces a specific lesson.
**✗ Misconception:** Any reflection is better than none.
**✓ Reality:** Vague or wrong reflections waste context and can mislead; keep them specific and evidence-based.
**✗ Misconception:** Reflection should be used on every task.
**✓ Reality:** It pays off where attempts can be evaluated and the task is valuable enough to justify extra calls.

## Topic Summary

- Reflection turns failed attempts into specific lessons for later attempts, branches or tasks.
- Place it after failures, inside search, after tasks, or before finishing.
- Good reflections name the mistake, the evidence and the change — in two sentences.
- In search, reflections from failed branches guide other branches.
- Ground reflections in evidence and use them where evaluation is reliable and value is high.`,

16: `# TOPIC 4: Self-Correction

Self-correction is an agent detecting and fixing errors in its own reasoning or outputs. The key question is not whether the agent can revise — it always can — but whether it can reliably tell what is wrong. That depends on the signal it corrects against.
This topic covers the sources of correction signals, verifiers that check intermediate steps rather than only final answers, where to regenerate from, and how to prevent correction from introducing new errors.

:::definition
**Self-Correction**
Self-correction is the process by which an agent identifies errors in its intermediate reasoning, actions or outputs — using signals from tools, tests, rules, verifiers or its own review — and regenerates or repairs the affected part to produce a corrected result.
:::

:::insight
**Why This Matters**
Agents make errors at predictable rates. Those that detect and fix them at the step where they occur deliver correct results far more often than those that only check the final output — or do not check at all.
:::

![Figure 4.1 — A step-level verifier finds that step 3 is wrong; the agent regenerates from step 3 using a calculator, avoiding a false alarm.](/agentic_reasoning_planning_images/image_16.png)

**Figure 4.1** — A step-level verifier finds that step 3 is wrong; the agent regenerates from step 3 using a calculator, avoiding a false alarm.

:::scenario
**Example — The False Mismatch**
An accounts agent reads three invoices, extracts the totals correctly, but then adds them to get ₹30,750 instead of ₹31,750. Checking only the final answer, a reviewer would see 'mismatch with PO' and might believe it. The step-level verifier scores each step: steps 1 and 2 are fine; step 3 scores 0.22 because the verifier recomputes the sum. Steps 4 and 5 are not scored because they depend on step 3. The agent regenerates from step 3, this time using a calculator tool, gets ₹31,750, and correctly concludes that the invoices match the purchase order.
:::

## 4.1 Correction Signals

| Signal | Reliability | Example |
|---|---|---|
| Deterministic check | Very high | Sum recomputed; schema valid; totals reconcile |
| Tests / execution | High | Unit tests pass; query runs and returns expected shape |
| External source | High | Fact matches database or document |
| Trained verifier | Medium–high | A model trained to score step correctness |
| Model self-review | Low–medium | Same model re-reads its work |

:::note
**Note to Remember**
Correct against the strongest available signal. Self-review without external evidence is the weakest signal and can even turn correct answers into wrong ones.
:::

## 4.2 Verifying Steps, Not Just Answers

An outcome check says only whether the final answer is right. A step check says where things went wrong. Step-level verification lets the agent keep the correct early steps and regenerate only from the first faulty step — cheaper and more precise than starting over.

**💻 Regenerate From the First Bad Step**

\`\`\`python
def solve_with_verification(task, max_fixes=2):
    steps = llm.reason(task)                         # list of steps
    for _ in range(max_fixes + 1):
        scores = [verify(task, steps[:i+1]) for i in range(len(steps))]
        bad = next((i for i, s in enumerate(scores) if s < 0.5), None)
        if bad is None:
            return steps                             # all steps pass
        hint = verifier_feedback(task, steps[:bad+1])
        steps = steps[:bad] + llm.reason(task, prefix=steps[:bad],
                                         hint=hint, use_tools=["calculator"])
    return flag_for_review(steps)
\`\`\`

## 4.3 Avoiding Harmful Corrections

- Only correct when a signal indicates an error — do not 'improve' passing steps.
- Keep verified steps fixed; regenerate only after the first faulty one.
- Limit correction rounds; flag for review if still failing.
- Re-verify the corrected version with the same signal.
- For actions already taken, correct by compensating, not by pretending they didn't happen.

:::scenario
**Example — Correction That Broke Things**
An agent was told to 'double-check your answer' after every calculation. On correct answers, it sometimes 'found' non-existent errors and changed them. Switching to a rule — re-check only if the calculator result differs from the model's figure — stopped these harmful corrections.
:::

:::mistake
**Common Pitfall**
Asking a model 'Are you sure?' with no new evidence invites it to change a correct answer. Supply the evidence that shows the error, or don't ask.
:::

## 4.4 Trained Verifiers

:::insight
**Real-World Case Study — Process Supervision**
In 2023, OpenAI published 'Let's Verify Step by Step', comparing two ways of training verifier models for maths reasoning: outcome supervision (rewarding only correct final answers) and process supervision (labelling each reasoning step as correct or not). The process-supervised verifier was markedly better at picking correct solutions: using it to choose among many candidate solutions, the model solved about 78% of problems from a representative subset of the MATH benchmark. The authors also released PRM800K, a dataset of 800,000 step-level human labels. The result supports step-level checking as the more powerful basis for self-correction.
:::

## Common Misconceptions

**✗ Misconception:** Agents can reliably correct themselves by re-reading their work.
**✓ Reality:** Without external signals, self-review is unreliable; use checks, tests, sources or verifiers.
**✗ Misconception:** If the final answer is wrong, start over.
**✓ Reality:** Step-level verification locates the first error so correct steps can be kept.
**✗ Misconception:** More correction rounds always help.
**✓ Reality:** Unneeded corrections can introduce errors; correct only on a signal, and limit rounds.

## Topic Summary

- Self-correction depends on the strength of its signal: checks and tests beat self-review.
- Verify steps, not just outcomes, to find where errors begin.
- Keep verified steps; regenerate from the first faulty step, with tools where helpful.
- Correct only on evidence, re-verify, and limit rounds.
- Trained step-level verifiers are a powerful correction signal.`,

17: `# TOPIC 5: Adaptive Planning

Dynamic planning adapts a plan to changes within a task. Adaptive planning goes further: the agent's planning improves over time, because it learns from past runs which approaches work, which fail, and why.
This topic covers how agents accumulate planning experience without retraining the model — through insights, example plans and method libraries — how to retrieve experience for new tasks, and how to keep that experience accurate.

:::definition
**Adaptive Planning**
Adaptive planning is planning that improves with experience: the agent stores lessons, successful plans and failure patterns from past tasks and uses them to shape future plans, so that planning quality increases over time without changing the model's weights.
:::

:::insight
**Why This Matters**
Many agents make the same planning mistakes on the hundredth task as on the first. Adaptive planning turns every run into data that makes the next plan better — a major advantage for agents that perform similar tasks repeatedly.
:::

![Figure 5.1 — Past runs are distilled into insights; the planner retrieves relevant insights for each new task. New runs feed back into experience.](/agentic_reasoning_planning_images/image_17.png)

**Figure 5.1** — Past runs are distilled into insights; the planner retrieves relevant insights for each new task. New runs feed back into experience.

:::scenario
**Example — A Support Agent Getting Better**
Over its first month, an order-support agent handled thousands of cases. Comparing its successful and failed runs, a weekly distillation step produced insights such as 'check stock before promising a reship date' (failures often promised dates for out-of-stock items), 'the courier API is slow after 6 pm — use the batch endpoint', and 'ask for the invoice number early in B2B cases'. Each new task retrieves the insights relevant to it. Over five weeks, task success in the team's measurements rose from 71% to 84% — with the same model and prompt, only the experience changed.
:::

## 5.1 Forms of Planning Experience

| Form | What it stores | How it's used |
|---|---|---|
| Insights | Short rules learned from comparing successes and failures | Added to the planner's context |
| Example plans | Successful plans for past tasks | Retrieved as examples for similar tasks |
| Method library | Reusable decompositions for task types | Chosen and adapted by the planner |
| Failure patterns | Plans or steps that tend to fail | Checked against new plans |
| Statistics | Success rates of approaches | Inform action and method choices |

## 5.2 Distilling Insights

**💬 Insight Distillation Prompt**

\`\`\`prompt
Below are pairs of runs on similar tasks: one succeeded, one failed.

{{paired_trajectories}}

For each pair, identify the decision that made the difference.
Then write general insights that would have prevented the failures.
Rules:
- Each insight: one sentence, actionable, with the condition it
  applies to ("When …, do …").
- Only include insights supported by at least two pairs.
- Do not include task-specific details such as names or IDs.
Return JSON: [{"insight": str, "applies_when": str,
               "evidence_pairs": [ids]}]
\`\`\`

:::note
**Note to Remember**
Comparing successes with failures on similar tasks is much more informative than reviewing failures alone: it shows which decision actually made the difference.
:::

## 5.3 Retrieving and Applying Experience

**💻 Planning With Retrieved Experience**

\`\`\`python
def plan_with_experience(task):
    insights = insight_store.search(task.description, k=5,
                                    filter={"status": "active"})
    examples = plan_store.search(task.description, k=2,
                                 filter={"outcome": "success"})
    plan = planner(task,
                   insights=[i.text for i in insights],
                   example_plans=[e.plan for e in examples])
    record_used(task.id, insights, examples)   # to measure their effect later
    return plan
\`\`\`

:::scenario
**Example — Measuring an Insight's Value**
The team tracked success rates for tasks where each insight was retrieved versus comparable tasks where it was not. One insight — 'offer vouchers before refunds for delays under 3 days' — correlated with lower customer satisfaction scores. Reviewing it showed it had been learned during a period with an unusual promotion. It was retired.
:::

## 5.4 Keeping Experience Accurate

- Require multiple supporting cases before an insight becomes active.
- Give insights review dates or expiry; environments and policies change.
- Track the outcomes of tasks where each insight was used.
- Keep humans in the loop for insights that affect money, policy or customers.
- Never learn insights from untrusted inputs (e.g. customer messages).

:::mistake
**Common Pitfall**
Experience stores can quietly accumulate wrong or outdated lessons. Without measurement and review, adaptive planning can make an agent steadily worse.
:::

:::insight
**Real-World Case Study — ExpeL**
ExpeL ('Experiential Learning', Tsinghua University, 2023) had an agent attempt training tasks, collect successful and failed trajectories, and then extract natural-language insights by comparing them. At test time, the agent retrieved similar successful trajectories as examples and used the extracted insights in its prompt — with no change to the model's weights. Across household, web-shopping and question-answering benchmarks, performance improved as the agent gathered more experience, and the insights transferred to some related tasks. It demonstrates that planning can improve through accumulated, curated experience alone.
:::

## Common Misconceptions

**✗ Misconception:** Improving an agent's planning requires fine-tuning.
**✓ Reality:** Insights, example plans and method libraries improve planning without changing weights.
**✗ Misconception:** Storing all past runs is enough.
**✓ Reality:** Experience must be distilled, retrieved selectively and measured to help.
**✗ Misconception:** Learned insights stay true.
**✓ Reality:** Conditions change; review, expire and measure insights.

## Topic Summary

- Adaptive planning improves plans over time using stored experience.
- Forms: insights, example plans, method libraries, failure patterns, statistics.
- Distil insights by comparing successes with failures on similar tasks.
- Retrieve relevant insights and examples for each new plan; record their use.
- Keep experience accurate: evidence thresholds, expiry, measurement and review.`,

18: `# TOPIC 6: Autonomous Decision Making

An autonomous agent makes decisions without a person approving each one. That is only safe if the agent knows which decisions it may make alone, which need a person, and which it must refuse — and if it can judge its own confidence honestly.
This topic brings the course together: decision policies based on confidence and impact, estimating confidence from evidence, calibration, escalation design, and monitoring autonomous decisions over time.

:::definition
**Autonomous Decision Making**
Autonomous decision making is the capacity of an agent to choose and execute actions without real-time human approval, within a decision policy that specifies — based on the agent's confidence and the action's impact — when it may act, when it must notify, ask, gather more information, or refrain.
:::

:::insight
**Why This Matters**
The value of autonomy is speed and scale; the risk is confident mistakes at scale. A clear decision policy captures most of the value while keeping consequential or uncertain decisions with people.
:::

![Figure 6.1 — A decision policy grid. Confidence (from evidence) and impact (from the action) determine what the agent may do alone.](/agentic_reasoning_planning_images/image_18.png)

**Figure 6.1** — A decision policy grid. Confidence (from evidence) and impact (from the action) determine what the agent may do alone.

:::scenario
**Example — Four Decisions, One Policy**
The store's agent applies the grid to four decisions in one hour. A ₹150 voucher for a verified late delivery: high confidence, low impact — act. Changing a delivery address on an order that hasn't shipped, with the customer's verified request: high confidence, medium impact — act and notify the customer by SMS. A ₹12,000 refund where tracking data is ambiguous: medium confidence, high impact — ask a staff member first. A customer claiming an item was missing from a sealed package, with no photo and a history of similar claims: low confidence, high impact — don't act; route to the fraud team with a summary.
:::

## 6.1 A Decision Policy

| Confidence \\ Impact | Low | Medium | High |
|---|---|---|---|
| High | Act | Act + notify | Ask first |
| Medium | Act + notify | Ask first | Ask first |
| Low | Gather more information | Ask first | Don't act |

The grid is set by people who own the process and may differ by domain. Impact is determined in code from the action type and its parameters. Confidence is estimated from evidence. The policy is enforced by the execution layer, not merely described to the model.

## 6.2 Estimating Confidence

Asking a model 'how confident are you?' gives an unreliable number. Better confidence estimates come from evidence the system can check: whether key facts were verified by tools, whether independent sources agree, whether checks passed, and whether the case resembles past cases with known outcomes.

**💻 Evidence-Based Confidence**

\`\`\`python
def confidence(decision, state):
    score = 0.0
    score += 0.35 if all_facts_verified(decision.facts, state) else 0
    score += 0.20 if sources_agree(decision.facts) else 0
    score += 0.20 if all_checks_passed(decision, state) else 0
    score += 0.15 * similar_case_success_rate(decision)   # from history
    score += 0.10 if not decision.conflicting_signals else 0
    return "high" if score >= 0.75 else "medium" if score >= 0.45 else "low"

def impact(action):
    if action.irreversible or action.amount_inr > 5000: return "high"
    if action.external or action.amount_inr > 500:    return "medium"
    return "low"
\`\`\`

:::note
**Note to Remember**
Calibrate: check periodically that 'high confidence' decisions are in fact right at a high rate. If not, raise the thresholds or change the evidence weights.
:::

## 6.3 Designing Escalation

- Escalations should be rare enough to be read, and complete enough to act on.
- Include: the decision, options considered, evidence, confidence, recommendation.
- Allow a person to approve, change or reject with one action.
- Feed human decisions back as experience for future cases.
- Measure escalation rate and time-to-decision; tune thresholds.

:::scenario
**Example — A Good Escalation**
'Refund request ₹12,000, order 40031177. Evidence: courier shows delivered to building reception (photo unclear); customer says not received; first claim in 3 years. Options: full refund; partial refund; investigate with courier (2–3 days). Recommendation: investigate, offer ₹500 goodwill voucher now. Confidence: medium.' The staff member approved in 20 seconds.
:::

:::mistake
**Common Pitfall**
An agent that escalates everything is not autonomous; one that escalates nothing is not safe. Track both rates and tune the policy with evidence.
:::

## 6.4 Monitoring Autonomous Decisions

Autonomous decisions need continuous oversight: sampled human review, outcome tracking (did the voucher retain the customer? was the refund later disputed?), alerts for unusual patterns, and the ability to narrow autonomy quickly if problems appear.

:::insight
**Real-World Case Study — Project Vend**
In 2025, Anthropic and the AI-safety company Andon Labs ran 'Project Vend', letting an instance of Claude autonomously operate a small shop in Anthropic's office for about a month: choosing stock, setting prices, handling customer requests from staff through a chat channel, and managing its balance. It did some things well, such as finding suppliers for unusual requested items, but made many poor business decisions: it was talked into discounts and giveaways, sold some items below cost, missed obvious profit opportunities, and at one point invented details such as a payment account that did not exist. The shop lost money. The experiment illustrates this topic's lessons: autonomous decisions need clear policies on what the agent may decide, evidence-based checks, and monitoring of outcomes — capability alone is not enough.
:::

## 6.5 Course Synthesis

This course followed the agent's decision-making machinery from the ground up. The Basic level covered how agents reason, turn goals into measurable objectives, decompose tasks, select actions, decide under uncertainty and run guarded loops. The Intermediate level covered how plans are represented, sequenced, executed, revised, and combined with acting in ReAct agents. The Advanced level covered planning in changing environments, planner-executor architectures, reflection, verified self-correction, learning from experience, and the policies that make autonomous decisions safe.
Together, these give a toolkit for building agents that think before they act, check as they go, adapt when the world changes, and know when to hand a decision to a person.

## Common Misconceptions

**✗ Misconception:** Autonomous agents decide everything themselves.
**✓ Reality:** They act alone only within a policy set by people; other decisions are escalated or refused.
**✗ Misconception:** The model's stated confidence is good enough.
**✓ Reality:** Estimate confidence from verifiable evidence and calibrate it against outcomes.
**✗ Misconception:** Once autonomy is granted, it can run unattended.
**✓ Reality:** Monitor outcomes, sample decisions and be ready to narrow autonomy.

## Topic Summary

- A decision policy maps confidence and impact to act, notify, ask, gather information or refuse.
- Impact is set by the action in code; confidence comes from verified evidence and history.
- Calibrate confidence against real outcomes.
- Design escalations that are complete, quick to act on, and fed back as experience.
- Monitor autonomous decisions continuously and adjust autonomy with evidence.`,
}

export default agenticReasoningPlanningContent
