// Agent Workflows & LangGraph — Basic → Intermediate → Advanced (19 topics)
// Extracted verbatim from Course_8.docx (Course 8 of 11, Agentic AI domain).
// Diagrams served from /public/agentic_workflows_langgraph_images/image_*.png
// Course id: "agentic-workflows-langgraph"  →  registered in content/index.ts
//
// Create these in the super-admin UI (/super-admin/courses); lesson `order` is
// global across the course, so it must match the keys below exactly.
//
//   Basic         — Agent loops, workflow fundamentals, and the core LangGraph building blocks: nodes, edges and state.
//     1  Agent Loops
//     2  Workflow Fundamentals
//     3  Sequential Workflows
//     4  LangGraph Fundamentals
//     5  Nodes & Edges
//     6  Graph State
//   Intermediate  — Routing, branching and parallel execution; managing and saving state; bringing people into the loop.
//     7  Conditional Routing
//     8  Branching Workflows
//     9  Parallel Workflows
//    10  State Management
//    11  Checkpointing
//    12  Human-in-the-Loop
//   Advanced      — Composing large graphs, dynamic and persistent workflows, interrupts, durable execution, long-running work and complex state.
//    13  Advanced LangGraph
//    14  Dynamic Workflows
//    15  Persistent Workflows
//    16  Interrupts
//    17  Durable Execution
//    18  Long-Running Workflows
//    19  Complex State Management

const agenticWorkflowsLanggraphContent: Record<number, string> = {
1: `# TOPIC 1: Agent Loops

An agent is not a single model call. It is a model called repeatedly inside a loop: the model looks at the current situation, decides what to do, the system carries out that action, and the result is fed back so the model can decide again. The loop ends when the model produces a final answer or when a limit is reached.
This topic explains the parts of the loop, how it decides to stop, the guards that keep it from running forever, and how the loop is represented as a small graph — the starting point for everything else in this course.

:::definition
**Agent Loop**
An agent loop is the repeated cycle in which an agent system supplies the current state to a language model, receives a decision (a tool call or a final answer), executes any requested action, records the result in the state, and repeats until a stopping condition is met.
:::

:::insight
**Why This Matters**
The loop is what turns a model that answers questions into a system that completes tasks. It is also where most agent failures happen: loops that never stop, loops that repeat the same failing action, and loops that quietly spend far more tokens than planned.
:::

![Figure 1.1 — The agent loop: observe the state, let the model decide, act, update the state — with guards that can stop the loop at any point.](/agentic_workflows_langgraph_images/image_1.png)

**Figure 1.1** — The agent loop: observe the state, let the model decide, act, update the state — with guards that can stop the loop at any point.

:::scenario
**Example — A Delivery-Status Agent**
A ShopKart customer in Chennai asks, 'Where is my order and can I change the address?' Pass 1: the model reads the message and calls \`get_order('SK-40211')\`. The result shows the parcel at the Guindy hub. Pass 2: with that result in state, the model calls \`check_address_change('SK-40211')\`, which returns 'allowed until dispatch'. Pass 3: the model has what it needs and writes the final answer. Three passes, two tool calls, then \`END\` — and at every pass the guards in the diagram checked the step count and the token budget.
:::

## 1.1 The Four Parts of One Pass

| Part | What happens | Who does it |
|---|---|---|
| Observe | Build the model's input from state: goal, messages, tool results | Code |
| Think | The model returns either tool calls or a final answer | LLM |
| Act | Execute the requested tool with validated arguments | Code and tools |
| Update | Append the result, increment counters, check guards | Code |

## 1.2 When the Loop Stops

A loop needs clear exit conditions. The normal exit is the model returning an answer with no tool calls. The other exits are protective: they stop the loop when something has gone wrong, and they should produce a useful message rather than a silent failure.
- Success: the model returns a final answer and no tool calls.
- Step limit: a maximum number of passes (for example, 10) has been reached.
- Budget: tokens or cost for this task have exceeded the allowance.
- Time: a wall-clock deadline has passed.
- No progress: the same tool has been called with the same arguments twice in a row.

**💻 A Minimal Agent Loop**

\`\`\`python
def run_agent(goal, tools, max_steps=10):
    state = {"messages": [{"role": "user", "content": goal}], "steps": 0}
    while state["steps"] < max_steps:
        reply = llm.invoke(state["messages"], tools=tools)      # THINK
        state["messages"].append(reply)
        if not reply.tool_calls:                                # success exit
            return reply.content
        for call in reply.tool_calls:                           # ACT
            result = tools[call["name"]](**call["args"])
            state["messages"].append(tool_message(call["id"], result))
        state["steps"] += 1                                     # UPDATE
    return "Stopped: step limit reached. Partial progress saved."
\`\`\`

## 1.3 The Loop as a Graph

The same loop can be drawn as two nodes: an agent node that calls the model, and a tools node that executes tool calls. After the agent node, a condition checks whether the model asked for tools. If it did, control goes to the tools node and back to the agent; if not, the run ends. Drawing the loop this way makes each part visible, testable and replaceable — which is exactly what graph frameworks such as LangGraph provide.

**💻 The Same Loop in LangGraph**

\`\`\`python
from typing import Annotated, TypedDict
from langchain_core.messages import ToolMessage
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages

class State(TypedDict):
    messages: Annotated[list, add_messages]

def agent(state: State):
    return {"messages": [llm_with_tools.invoke(state["messages"])]}

def run_tools(state: State):
    results = []
    for call in state["messages"][-1].tool_calls:
        output = TOOLS[call["name"]].invoke(call["args"])
        results.append(ToolMessage(content=str(output), tool_call_id=call["id"]))
    return {"messages": results}

def needs_tools(state: State):
    return "tools" if state["messages"][-1].tool_calls else END

builder = StateGraph(State)
builder.add_node("agent", agent)
builder.add_node("tools", run_tools)
builder.add_edge(START, "agent")
builder.add_conditional_edges("agent", needs_tools, ["tools", END])
builder.add_edge("tools", "agent")
graph = builder.compile()

graph.invoke({"messages": [("user", "Where is order SK-40211?")]},
             {"recursion_limit": 25})
\`\`\`

:::note
**Note to Remember**
In LangGraph, the \`recursion_limit\` setting caps the number of steps in one run, and exceeding it raises a \`GraphRecursionError\`. Set it deliberately for each graph rather than relying on the default, and catch the error so the user receives a clear message.
:::

## 1.4 Loop Failure Patterns

| Pattern | Symptom | Fix |
|---|---|---|
| Endless loop | The same tool is called again and again | Step limit; detect repeated identical calls |
| Early exit | Answers before gathering the facts | Instructions on what must be checked; required-tool rules |
| Context bloat | Each pass is slower and costlier | Summarise old tool results; cap result size |
| Error spiral | Tool errors fed back without guidance | Return clear error messages; limit retries per tool |

:::mistake
**Common Pitfall**
Treating the step limit as the only guard. A loop can stay under ten steps and still spend a large budget if each tool returns huge results. Combine step, token and time limits.
:::

:::insight
**Real-World Case Study — ReAct — Reasoning and Acting in a Loop**
In October 2022, researchers from Princeton University and Google published 'ReAct: Synergizing Reasoning and Acting in Language Models' (Yao et al.). The method had the model alternate between a written reasoning step, an action such as a search call, and an observation of the result, repeating until it could answer. On knowledge-intensive question answering and interactive decision-making benchmarks, interleaving reasoning with actions reduced hallucination compared with reasoning alone and improved success rates compared with acting alone. ReAct became the template for the tool-calling agent loop that most frameworks now implement.
:::

## Common Misconceptions

**✗ Misconception:** An agent is simply a smarter model.
**✓ Reality:** An agent is a loop around a model; the loop, the tools and the state do much of the work.
**✗ Misconception:** The model decides when to stop, so no limits are needed.
**✓ Reality:** Models can loop or stall; hard limits on steps, tokens and time are essential.
**✗ Misconception:** More loop iterations always give better answers.
**✓ Reality:** Beyond a point, extra passes add cost and noise; good tools and clear goals matter more.

## Topic Summary

- An agent loop repeats observe → think → act → update until a stop condition is met.
- The normal exit is a final answer with no tool calls.
- Protective exits: step limit, budget, deadline and no-progress detection.
- The loop maps directly onto a two-node graph with a conditional edge.
- Most loop failures are fixed with guards, compact results and clear tool errors.`,

2: `# TOPIC 2: Workflow Fundamentals

Not every task needs an agent that decides its own path. Many business processes have a known sequence of steps: read the document, extract the fields, check them, save them. A workflow encodes that sequence in code and uses a model only where judgement or language is needed.
This topic defines workflows, contrasts them with agents, introduces the common workflow patterns, and gives a simple test for choosing between them.

:::definition
**Workflow**
A workflow is a system in which language models and tools are orchestrated through predefined code paths — the steps, their order and the conditions for moving between them are specified by the developer rather than chosen by the model at run time.
:::

:::insight
**Why This Matters**
Choosing a workflow where it fits makes a system cheaper, faster, easier to test and easier to explain. Choosing an agent where a workflow would do adds cost and unpredictability; choosing a workflow where the path genuinely varies makes the system brittle.
:::

![Figure 2.1 — Workflows (code decides the path) and agents (the model decides) are two ends of a spectrum, with common patterns in between.](/agentic_workflows_langgraph_images/image_2.png)

**Figure 2.1** — Workflows (code decides the path) and agents (the model decides) are two ends of a spectrum, with common patterns in between.

:::scenario
**Example — Two Ways to Answer a GST Query**
A Chennai accounting firm first built a free-form agent to answer client GST questions. It sometimes searched the web, sometimes the firm's notes, and sometimes neither, and its cost varied tenfold between similar questions. The team replaced it with a workflow: classify the question, retrieve from the firm's approved notes, draft an answer, and check that the draft cites a rule. Quality became consistent, cost per answer became predictable, and the few questions that did not fit the categories were sent to a human.
:::

## 2.1 Workflow vs. Agent

| Aspect | Workflow | Agent |
|---|---|---|
| Who chooses the next step | The developer's code | The model at run time |
| Predictability | High | Lower |
| Cost per run | Stable | Varies with the path taken |
| Testing | Test each step and each path | Test outcomes over many runs |
| Best for | Known, repeatable processes | Open-ended tasks with unknown steps |

## 2.2 Common Workflow Patterns

| Pattern | How it works | Example |
|---|---|---|
| Prompt chaining | The output of one step is the input to the next | Extract → validate → summarise |
| Routing | Classify the input and send it to a specialised path | Refund vs. technical vs. billing |
| Parallelisation | Run independent steps at once, then combine | Check price, stock and reviews together |
| Orchestrator-workers | A model splits the work into subtasks for workers | Sections of a research report |
| Evaluator-optimiser | One step drafts, another critiques; loop until good | Draft email, check tone, revise |

:::note
**Note to Remember**
The last two patterns already give the model some control over the path. That is why workflows and agents are best seen as a spectrum, not as two separate categories.
:::

## 2.3 Choosing Where to Sit on the Spectrum

- Can you write the steps down in advance? Start with a workflow.
- Does the path vary with each input in ways you cannot list? Consider an agent.
- Is a mistake expensive or regulated? Prefer fixed paths with approval steps.
- Is speed or cost critical? Fewer model calls and fixed paths help.
- Mix them: a fixed workflow can contain one agentic step where flexibility is needed.

**💻 A Workflow with One Agentic Step**

\`\`\`python
def handle_ticket(ticket):
    category = classify(ticket)                   # LLM, fixed step
    if category == "refund":
        facts = fetch_order(ticket.order_id)      # code
        return draft_refund_reply(ticket, facts)  # LLM, fixed step
    if category == "technical":
        return troubleshooting_agent(ticket)      # agent: free to choose tools
    return route_to_human(ticket)
\`\`\`

## 2.4 What Makes a Good Workflow

- Each step has one job, clear inputs and clear outputs.
- Model outputs are structured (for example JSON) so the next step can check them.
- Validation steps sit between model steps and irreversible actions.
- Every path, including failures, ends somewhere sensible.
- Steps are logged so that a run can be traced afterwards.

:::mistake
**Common Pitfall**
Building an autonomous agent first 'because it is more powerful'. Start with the simplest design that meets the need, measure it, and add autonomy only where the measurements show the fixed path is failing.
:::

:::insight
**Real-World Case Study — 'Building Effective Agents'**
In December 2024, Anthropic published 'Building effective agents', drawing on its work with many teams building LLM systems. It distinguished workflows — systems in which models and tools follow predefined code paths — from agents, in which the model dynamically directs its own process and tool use. The article described prompt chaining, routing, parallelisation, orchestrator-workers and evaluator-optimiser as common patterns, and advised starting with simple, composable designs and adding complexity only when it demonstrably improves results. Its vocabulary has since been widely adopted in discussions of agent architecture.
:::

## Common Misconceptions

**✗ Misconception:** Workflows are old-fashioned; agents are the modern approach.
**✓ Reality:** Many production systems are workflows because they are reliable and cheap; agents suit a narrower set of tasks.
**✗ Misconception:** A workflow cannot use an LLM.
**✓ Reality:** Workflows often use models at several steps; what is fixed is the path, not the intelligence.
**✗ Misconception:** You must choose one or the other.
**✓ Reality:** Most real systems mix fixed steps with a few agentic ones.

## Topic Summary

- A workflow follows predefined code paths; an agent lets the model choose the path.
- Workflows are more predictable, cheaper and easier to test.
- Common patterns: chaining, routing, parallelisation, orchestrator-workers, evaluator-optimiser.
- Choose by how well the steps can be known in advance and how costly mistakes are.
- Mixed designs — fixed paths with a few agentic steps — are common and effective.`,

3: `# TOPIC 3: Sequential Workflows

The simplest workflow runs its steps one after another, each step using the results of the previous one. Sequential workflows are easy to reason about: at any moment the system is at exactly one step, and the order never changes.
This topic covers how to design the steps and the data passed between them, how to add validation gates, and how to handle a step that fails.

:::definition
**Sequential Workflow**
A sequential workflow is a workflow whose steps execute in a fixed linear order, where each step receives the accumulated state produced by earlier steps and adds its own result before passing control to the next step.
:::

:::insight
**Why This Matters**
Many valuable business processes — document processing, onboarding, report generation — are naturally sequential. Designed well, they are dependable and cheap; designed badly, one early mistake silently flows through every later step.
:::

![Figure 3.1 — A sequential invoice-processing workflow. The state grows at each step, and a validation gate stops the run when checks fail.](/agentic_workflows_langgraph_images/image_3.png)

**Figure 3.1** — A sequential invoice-processing workflow. The state grows at each step, and a validation gate stops the run when checks fail.

:::scenario
**Example — Supplier Invoices at a Pune Manufacturer**
A manufacturer receives about 400 supplier invoices a day as PDFs. The workflow in the diagram receives each file, uses a model to extract the vendor, GSTIN, line items and totals, validates the GSTIN format and checks that the line items add up to the total, matches the invoice to an open purchase order, and posts it to the ERP. In the first month, the validation gate caught 3% of invoices — mostly scanned documents where the model misread a digit — and sent them to the accounts team instead of posting wrong amounts.
:::

## 3.1 Designing the Steps

| Step type | Use it for | Example |
|---|---|---|
| Code | Deterministic work: parsing, arithmetic, format checks | Sum the line items |
| LLM | Reading, extracting, classifying, writing | Extract fields from a scanned PDF |
| Tool | Reading or writing external systems | Look up the purchase order |
| Gate | Deciding whether to continue | Stop if the totals don't match |

- Give each step a single responsibility and a clear name.
- Prefer code for anything that can be computed exactly.
- Put a gate before any step that changes an external system.

## 3.2 Passing Data Between Steps

Steps communicate through a shared state object rather than through ad-hoc variables. Each step reads the keys it needs and writes the keys it produces. Keeping the state explicit makes it possible to inspect a run, re-run a single step with saved inputs, and resume after a failure.

**💻 A Sequential Workflow in LangGraph**

\`\`\`python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class InvoiceState(TypedDict, total=False):
    file_path: str
    fields: dict
    valid: bool
    problem: str
    po_id: str
    erp_ref: str

def extract(state):
    return {"fields": llm_extract_invoice(state["file_path"])}

def validate(state):
    ok, problem = check_gstin_and_totals(state["fields"])
    return {"valid": ok, "problem": problem}

def match_po(state):  return {"po_id": find_purchase_order(state["fields"])}
def post(state):      return {"erp_ref": erp.post_invoice(state["fields"], state["po_id"])}
def flag(state):      review_queue.add(state["file_path"], state["problem"]); return {}

builder = StateGraph(InvoiceState)
for name, fn in [("extract", extract), ("validate", validate),
                 ("match_po", match_po), ("post", post), ("flag", flag)]:
    builder.add_node(name, fn)
builder.add_edge(START, "extract")
builder.add_edge("extract", "validate")
builder.add_conditional_edges("validate",
    lambda s: "match_po" if s["valid"] else "flag", ["match_po", "flag"])
builder.add_edge("match_po", "post")
builder.add_edge("post", END)
builder.add_edge("flag", END)
graph = builder.compile()
\`\`\`

## 3.3 Handling Failure

| Failure | Response |
|---|---|
| Temporary (timeout, rate limit) | Retry the step with backoff, a limited number of times |
| Bad model output (missing field) | Re-ask once with the error message; then flag |
| Validation failure | Stop and send to human review with the reason |
| External system down | Pause and resume later from the saved state |

:::note
**Note to Remember**
Always record why a run stopped. 'Stopped at validate: total ₹1,18,000 does not match line items ₹1,08,000' is useful; 'failed' is not.
:::

## 3.4 When Sequential Is Not Enough

A purely linear design becomes a limitation when steps are independent and could run at the same time, when different inputs need different steps, or when a step must be repeated until a condition is met. These cases call for parallel, conditional and looping structures — all of which a graph can express while keeping the simple sequential parts simple.

:::mistake
**Common Pitfall**
Letting a model step 'fix' problems silently. If extraction output is wrong and a later model step is asked to 'clean it up', errors become harder to see. Validate with code and flag, rather than asking another model to guess.
:::

:::insight
**Real-World Case Study — Pipelines in Unix**
In a 1964 internal memo at Bell Labs, Doug McIlroy suggested that programs should be connected like lengths of garden hose, adding another segment whenever data needed to be processed in another way. Ken Thompson added pipes to Unix in 1973, letting the output of one small program flow directly into the next — for example, sorting a file and then removing duplicate lines. The idea of small steps with one job each, connected in sequence through a simple shared format, became one of the most durable principles in software design and is a direct ancestor of the sequential workflow.
:::

## Common Misconceptions

**✗ Misconception:** Sequential workflows are too simple to need design.
**✓ Reality:** Step boundaries, state, gates and failure handling decide whether they work.
**✗ Misconception:** A later model step can correct an earlier one's mistakes.
**✓ Reality:** It often hides them; validate with code and stop.
**✗ Misconception:** Every step should use the LLM.
**✓ Reality:** Use code wherever the result can be computed exactly.

## Topic Summary

- A sequential workflow runs fixed steps in order over a shared, growing state.
- Step types: code, LLM, tool and gate — prefer code where results are exact.
- Put validation gates before any step that changes an external system.
- Handle failures by type: retry, re-ask, flag or pause.
- Move to branches, loops or parallel steps when a straight line no longer fits.`,

4: `# TOPIC 4: LangGraph Fundamentals

LangGraph is an open-source library, from the company behind LangChain, for building agents and workflows as graphs. A developer defines a shared state, adds nodes that do work, connects them with edges, and compiles the result into an object that can be run, streamed, paused and resumed.
This topic introduces the building blocks and the five steps to a working graph, explains what compiling adds, and shows how to run and inspect a graph.

:::definition
**LangGraph**
LangGraph is a low-level orchestration framework and runtime for building stateful, long-running LLM applications as graphs of nodes and edges over a shared state, with built-in support for cycles, persistence, streaming and human-in-the-loop control.
:::

:::insight
**Why This Matters**
Loops, branches, pauses and recovery are hard to write correctly in plain code once a system grows. LangGraph provides them as tested building blocks, so developers can focus on what each step does rather than on the machinery that connects, saves and resumes the steps.
:::

![Figure 4.1 — The five steps to build a LangGraph application, and what compile() adds.](/agentic_workflows_langgraph_images/image_4.png)

**Figure 4.1** — The five steps to build a LangGraph application, and what \`compile()\` adds.

:::scenario
**Example — A First Graph for ShopKart Support**
The team defines State with one key, \`messages\`. They add an agent node that calls the model and a tools node that runs order-lookup tools. They connect \`START\` to \`agent\`, add a conditional edge from agent to tools or \`END\`, and an edge from tools back to agent. They compile with a checkpointer so that each customer conversation can continue across messages. The whole graph is about forty lines, and the same compiled object serves every customer, kept apart by thread IDs.
:::

## 4.1 The Building Blocks

| Concept | What it is | In code |
|---|---|---|
| State | Shared data every node reads and updates | A \`TypedDict\`, dataclass or Pydantic model |
| Node | A unit of work | A Python function: state in, partial update out |
| Edge | Which node runs next | \`add_edge\` / \`add_conditional_edges\` |
| \`START\` / \`END\` | Entry and exit points | Imported constants |
| Compiled graph | A runnable application | \`builder.compile()\` |
| Checkpointer | Saves state after each step | \`InMemorySaver\`, \`SqliteSaver\`, \`PostgresSaver\` |
| Thread | One conversation's or task's history | \`thread_id\` in the run config |

## 4.2 Build, Compile, Run

**💻 A Complete Minimal Graph**

\`\`\`python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import InMemorySaver

class State(TypedDict):
    question: str
    answer: str

def answer_node(state: State):
    reply = llm.invoke(f"Answer briefly: {state['question']}")
    return {"answer": reply.content}

builder = StateGraph(State)                              # 1-2: state and nodes
builder.add_node("answer", answer_node)
builder.add_edge(START, "answer")                        # 3: edges
builder.add_edge("answer", END)
graph = builder.compile(checkpointer=InMemorySaver())    # 4: compile

config = {"configurable": {"thread_id": "cust-1042"}}
result = graph.invoke({"question": "What is your return window?"}, config)   # 5: run
print(result["answer"])
\`\`\`

## 4.3 Running and Watching

| Method | Returns | Use when |
|---|---|---|
| \`invoke(input, config)\` | The final state | Batch jobs, simple APIs |
| \`stream(input, config, stream_mode=...)\` | Events as the graph runs | Chat interfaces, progress displays |
| \`get_state(config)\` | The latest saved state for a thread | Debugging, resuming, dashboards |
| \`get_state_history(config)\` | All checkpoints for a thread | Audits, time travel |

:::note
**Note to Remember**
The stream modes used most often are 'updates' (what each node changed), 'values' (the full state after each step) and 'messages' (model tokens as they are generated). Several can be requested at once.
:::

## 4.4 Graph API and Functional API

LangGraph offers two ways to define the same runtime behaviour. The Graph API, used throughout most of this course, declares nodes and edges explicitly, which makes the structure visible and easy to draw. The Functional API lets developers write ordinary Python control flow — loops and if-statements — decorated with \`@entrypoint\` and \`@task\`, while still getting persistence and interrupts. Teams usually choose the Graph API for complex branching and the Functional API for adding durability to existing code.

**💻 The Functional API**

\`\`\`python
from langgraph.func import entrypoint, task
from langgraph.checkpoint.memory import InMemorySaver

@task
def summarise(text: str) -> str:
    return llm.invoke(f"Summarise: {text}").content

@entrypoint(checkpointer=InMemorySaver())
def report(docs: list[str]) -> str:
    futures = [summarise(d) for d in docs]      # tasks start in parallel
    return "\\n".join(f.result() for f in futures)
\`\`\`

:::mistake
**Common Pitfall**
Compiling with \`InMemorySaver\` in production. It keeps checkpoints in the process's memory, so every restart loses every conversation. Use a database-backed checkpointer such as \`PostgresSaver\` outside development.
:::

:::insight
**Real-World Case Study — From Cycles to Version 1.0**
LangChain introduced LangGraph in January 2024, alongside LangChain v0.1.0, after several months of alpha testing. The announcement described it as inspired by Google's Pregel and Apache Beam, with an interface modelled on the NetworkX graph library, and emphasised one capability above all: easily defining cycles, because agents are essentially models called in a loop. Over the following two years the library added persistence, human-in-the-loop interrupts and streaming, and was adopted by companies including Klarna, Uber and LinkedIn. LangGraph 1.0, released in October 2025, was a stability-focused release that kept the core graph APIs unchanged.
:::

## Common Misconceptions

**✗ Misconception:** LangGraph requires LangChain.
**✓ Reality:** It is built by the same company but can be used on its own with any model client.
**✗ Misconception:** A graph must be rebuilt for each user.
**✓ Reality:** One compiled graph serves many users; threads keep their states separate.
**✗ Misconception:** LangGraph is only for multi-agent systems.
**✓ Reality:** It suits single agents and plain workflows just as well.

## Topic Summary

- LangGraph builds agents and workflows as graphs over a shared state.
- Five steps: define state, add nodes, add edges, compile, run.
- Compiling validates the graph and attaches persistence and interrupts.
- Run with invoke or stream; inspect with \`get_state\` and \`get_state_history\`.
- The Graph API makes structure explicit; the Functional API wraps ordinary code.`,

5: `# TOPIC 5: Nodes & Edges

Nodes and edges are the two things a graph is made of. A node is a function that does one piece of work and returns an update to the state. An edge says what happens after a node finishes: always go to a particular node, or call a function that looks at the state and chooses.
This topic covers how to write good nodes, the kinds of edges, and the rules the runtime follows when edges lead out of or into a node.

:::definition
**Nodes and Edges**
A node is a named unit of computation that receives the current graph state and returns a partial state update. An edge is a connection that determines which node or nodes execute next — either unconditionally (a normal edge) or by evaluating a routing function over the state (a conditional edge).
:::

:::insight
**Why This Matters**
The quality of a graph depends on where node boundaries are drawn and how routing is expressed. Nodes that do too much are hard to test and retry; routing hidden inside nodes makes the graph impossible to read from its structure.
:::

![Figure 5.1 — Nodes do the work and edges decide what runs next; a conditional edge uses a function over the state to choose a path.](/agentic_workflows_langgraph_images/image_5.png)

**Figure 5.1** — Nodes do the work and edges decide what runs next; a conditional edge uses a function over the state to choose a path.

:::scenario
**Example — Reading the Graph Before Reading the Code**
A new engineer joins the ShopKart team and opens the support graph drawn in the diagram. Without reading any node code, she can see that every ticket is classified first, that a routing function sends it to refund, technical support or escalation, that the first two converge on a respond node, and that escalations end the run after handing off. Because routing is expressed as edges instead of being buried in if-statements inside nodes, the drawing is an accurate map of behaviour.
:::

## 5.1 Writing Good Nodes

- One job per node: \`fetch_order\`, \`check_policy\`, \`draft_reply\`.
- Return only the keys the node changes, not the whole state.
- Keep side effects (payments, emails) in their own nodes so they can be retried or approved separately.
- Make nodes deterministic where possible; isolate model calls.
- Name nodes as verbs that describe the work.

**💻 A Node Returns a Partial Update**

\`\`\`python
def check_policy(state: SupportState) -> dict:
    order = state["order"]
    days = (today() - order["delivered_on"]).days
    return {"eligible": days <= 10, "policy_note": f"{days} days since delivery"}
\`\`\`

## 5.2 Kinds of Edges

| Edge | Syntax | Behaviour |
|---|---|---|
| Normal | \`add_edge("a", "b")\` | After \`a\`, always run \`b\` |
| Entry | \`add_edge(START, "a")\` | \`a\` runs first |
| Exit | \`add_edge("a", END)\` | The run finishes after \`a\` |
| Conditional | \`add_conditional_edges("a", fn, path_map)\` | \`fn(state)\` returns the next node name(s) |
| Waiting fan-in | \`add_edge(["a", "b"], "c")\` | \`c\` runs only after both \`a\` and \`b\` finish |

**💻 A Conditional Edge with a Path Map**

\`\`\`python
def route(state: SupportState) -> str:
    if state["category"] == "refund":
        return "refund"
    if state["category"] == "technical":
        return "tech"
    return "other"

builder.add_conditional_edges(
    "classify", route,
    {"refund": "refund", "tech": "tech_support", "other": "escalate"},
)
\`\`\`

:::note
**Note to Remember**
The path map translates the routing function's return values into node names. It also lets LangGraph draw the graph correctly, because the possible destinations are declared in advance.
:::

## 5.3 How the Runtime Executes Edges

LangGraph runs in steps. In each step, every node that has been triggered runs; when they finish, their updates are applied to the state, and the edges leaving them decide which nodes are triggered in the next step. If a node has edges to two different nodes, both run in the next step, in parallel. A node with several ordinary incoming edges runs in the step after any one of them fires; to make a node wait for all of its predecessors, declare a single edge from a list of nodes.

## 5.4 Common Mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| Routing logic inside a node | The graph drawing misleads | Move decisions into conditional edges or \`Command\` |
| A node with no outgoing edge | The graph fails validation or ends unexpectedly | Every node leads somewhere, including \`END\` |
| Routing function returns an unknown name | Runtime error | Use a path map and a default branch |
| One giant node | Parts cannot be retried or inspected | Split at side effects and model calls |

:::mistake
**Common Pitfall**
Returning the whole state from every node. For list keys that use an appending reducer, returning existing items again duplicates them. Return only what the node changed.
:::

:::insight
**Real-World Case Study — Pregel and the Superstep**
In 2010, Google engineers published 'Pregel: A System for Large-Scale Graph Processing' (Malewicz et al., SIGMOD 2010). Pregel expressed computation as vertices that run in synchronised rounds called supersteps: in each superstep every active vertex runs its function and sends messages along its edges, and all vertices finish before the next round begins. The model built on Leslie Valiant's bulk synchronous parallel idea from 1990. LangGraph names Pregel as an inspiration, and its runtime follows the same pattern: nodes triggered in a step run together, their updates are applied at the end of the step, and edges determine what runs next.
:::

## Common Misconceptions

**✗ Misconception:** Edges carry data between nodes.
**✓ Reality:** Nodes share one state; edges only decide what runs next.
**✗ Misconception:** Conditional edges must use an LLM.
**✓ Reality:** Most routing functions are plain code that reads the state.
**✗ Misconception:** Two edges into one node always make it wait for both.
**✓ Reality:** Separate edges trigger it after either; a list-edge waits for all.

## Topic Summary

- Nodes are functions that read state and return partial updates.
- Edges decide what runs next: normal, entry, exit, conditional or waiting fan-in.
- Path maps and return-type hints declare the possible destinations.
- The runtime executes in steps; nodes triggered together run in parallel.
- Keep routing in edges, side effects in their own nodes, and nodes small.`,

6: `# TOPIC 6: Graph State

The state is the shared memory of a graph run. Every node receives it, and every node's return value is merged into it. Designing the state — which keys exist, their types, and how updates to each key are combined — is the most important design decision in a LangGraph application.
This topic explains state schemas, reducers, the special handling of message lists, and how to keep the state small and safe.

:::definition
**Graph State**
Graph state is the structured data object shared by all nodes in a graph run, defined by a schema of keys (channels), where each key has a type and optionally a reducer function that determines how updates from nodes are combined with the existing value.
:::

:::insight
**Why This Matters**
Many subtle graph bugs are state bugs: a list that gets overwritten when it should grow, a value that two parallel nodes both try to set, or a state so large that every step becomes slow. A well-designed state makes the graph predictable and easy to debug.
:::

![Figure 6.1 — Nodes return only the keys they change; each key's reducer decides how the update is merged into the new state.](/agentic_workflows_langgraph_images/image_6.png)

**Figure 6.1** — Nodes return only the keys they change; each key's reducer decides how the update is merged into the new state.

:::scenario
**Example — The Disappearing Findings**
A research graph ran three search nodes, each returning \`{'findings': [...]}\`. The \`findings\` key had no reducer. When the searches ran in parallel, LangGraph raised an error because several nodes had updated the same key in one step; when an engineer made them run one after another instead, each result silently overwrote the previous one. Declaring \`findings\` as \`Annotated[list, operator.add]\`, as in the diagram, made each update append, and all three sets of results appeared in the final state.
:::

## 6.1 Defining the Schema

**💻 State with Reducers**

\`\`\`python
import operator
from typing import Annotated, TypedDict
from langgraph.graph.message import add_messages

class ResearchState(TypedDict):
    messages: Annotated[list, add_messages]     # append; replace by message id
    findings: Annotated[list, operator.add]     # append lists together
    status: str                                 # no reducer: last write wins
    step_count: int
\`\`\`

| Reducer | Behaviour | Typical keys |
|---|---|---|
| None (default) | The new value replaces the old one | \`status\`, \`current_step\`, \`draft\` |
| \`operator.add\` | Concatenate lists or add numbers | \`findings\`, \`errors\`, \`costs\` |
| \`add_messages\` | Append; update a message with the same id | \`messages\` |
| Custom function | Any merge logic you define | Deduplicate by id, keep the maximum, merge dicts |

## 6.2 Custom Reducers

**💻 A Reducer That De-duplicates by ID**

\`\`\`python
def merge_by_id(old: list[dict], new: list[dict]) -> list[dict]:
    merged = {item["id"]: item for item in old}
    for item in new:
        merged[item["id"]] = item          # the newer version wins
    return list(merged.values())

class CatalogState(TypedDict):
    products: Annotated[list[dict], merge_by_id]
\`\`\`

:::note
**Note to Remember**
Reducers must be pure functions: given the same old value and update, they always return the same result, with no side effects. This is what allows LangGraph to replay and resume runs reliably.
:::

## 6.3 What Belongs in State

- Include: inputs, intermediate results later nodes need, decisions, counters and status.
- Keep it small: store IDs and summaries rather than whole documents or files.
- Keep it serialisable: plain data (strings, numbers, lists, dicts), so checkpoints can be saved.
- Exclude secrets, API clients and database connections — pass these through configuration or runtime context.
- Exclude large raw tool outputs once they have been summarised.

## 6.4 Messages as State

Chat-based agents keep the conversation in a \`messages\` key with the \`add_messages\` reducer. It appends new messages, but if a node returns a message with the same ID as an existing one, it replaces it — useful for editing a message. The prebuilt \`MessagesState\` class provides this key ready-made and can be extended with further keys.

**💻 Extending MessagesState**

\`\`\`python
from langgraph.graph import MessagesState

class SupportState(MessagesState):
    order_id: str
    category: str
    eligible: bool
\`\`\`

:::mistake
**Common Pitfall**
Storing the full text of every retrieved document in state. Each checkpoint then saves it again, storage grows quickly and every step slows down. Store document IDs and short extracts; fetch full text only in the node that needs it.
:::

:::insight
**Real-World Case Study — Reducers in Redux**
In 2015, Dan Abramov and Andrew Clark released Redux, a JavaScript library for managing application state in user interfaces. Redux kept the whole application state in a single object and allowed it to change only through reducers — pure functions that take the current state and an action and return the next state. Because every change passed through these functions, developers could log, replay and 'time-travel' through state changes while debugging. LangGraph applies the same idea key by key: one shared state, changed only by merging node updates through reducers, which is what makes replaying checkpoints possible.
:::

## Common Misconceptions

**✗ Misconception:** Nodes modify the state directly.
**✓ Reality:** Nodes return updates; the runtime merges them using reducers.
**✗ Misconception:** The state should hold everything the agent might need.
**✓ Reality:** Keep it small and serialisable; fetch large data when needed.
**✗ Misconception:** Reducers are only for messages.
**✓ Reality:** Any key that several nodes update, or that accumulates, benefits from one.

## Topic Summary

- The state is the shared, typed data that every node reads and updates.
- Each key can have a reducer: overwrite, append, \`add_messages\` or custom logic.
- Keys updated by parallel nodes must have reducers.
- Keep state small, serialisable and free of secrets and connections.
- \`MessagesState\` provides a ready-made \`messages\` key for chat agents.`,

7: `# TOPIC 1: Conditional Routing

Conditional routing sends each run down the path that suits it. A node records something about the input — a category, a score, a flag — and a routing function reads that value and names the next node. Routing is how a single graph handles many kinds of request without becoming one large, tangled node.
This topic covers routing functions, routing on model classifications, confidence thresholds and fallbacks, and combining routing with state updates using \`Command\`.

:::definition
**Conditional Routing**
Conditional routing is the mechanism by which a graph selects the next node or nodes at run time by evaluating a routing function over the current state, typically using values written by earlier nodes such as a classification label, a confidence score or a validation result.
:::

:::insight
**Why This Matters**
Specialised paths are more accurate and cheaper than one general path. But routing mistakes send requests to the wrong place with full confidence, so routing needs clear categories, thresholds and a safe fallback.
:::

![Figure 1.1 — A classifier writes a label and a confidence into state; the routing function sends each ticket to a specialised flow or to a human.](/agentic_workflows_langgraph_images/image_7.png)

**Figure 1.1** — A classifier writes a label and a confidence into state; the routing function sends each ticket to a specialised flow or to a human.

:::scenario
**Example — Routing ShopKart Tickets**
Every incoming ticket is classified by a small, fast model into refund, technical or billing, with a confidence score. The routing function in the diagram sends refunds to a flow that checks the order and policy, technical issues to a troubleshooting agent, and billing questions to a flow with invoice tools. Tickets classified with confidence below 0.7, and all tickets from customers flagged as VIP, go to a human agent. After launch, 81% of tickets were handled by a specialised flow, and misrouted tickets fell by more than half compared with the previous single-prompt assistant.
:::

## 1.1 Routing Functions

**💻 Routing on Label and Confidence**

\`\`\`python
from typing import Literal

def route_ticket(state: TicketState) -> Literal["refund", "technical", "billing", "human"]:
    if state.get("vip") or state["confidence"] < 0.7:
        return "human"
    return state["category"]        # node names: refund / technical / billing

builder.add_conditional_edges("classify", route_ticket)
\`\`\`

:::note
**Note to Remember**
Annotating the routing function's return type with \`Literal[...]\` tells LangGraph the possible destinations without a separate path map, so the graph can be validated and drawn.
:::

## 1.2 Getting a Reliable Label

- Use structured output so the classifier returns exactly one allowed label.
- Give short definitions and two or three examples for each category.
- Return a confidence score or an 'unsure' option instead of forcing a guess.
- Use code, not a model, when a rule is exact (for example, 'an order ID is present').
- Test the classifier on a labelled set before trusting the routes.

**💻 Structured Classification**

\`\`\`python
from typing import Literal
from pydantic import BaseModel

class Route(BaseModel):
    category: Literal["refund", "technical", "billing"]
    confidence: float

classifier = llm.with_structured_output(Route)

def classify(state: TicketState) -> dict:
    r = classifier.invoke(f"Classify this support ticket:\\n{state['text']}")
    return {"category": r.category, "confidence": r.confidence}
\`\`\`

## 1.3 Routing with Command

Sometimes a node should decide the next step and update the state at the same moment. Instead of writing to state and relying on a separate conditional edge, the node can return a \`Command\` object that contains both the update and the destination. This keeps the decision and its reason together.

**💻 A Node That Routes Itself**

\`\`\`python
from typing import Literal
from langgraph.types import Command

def check_refund(state) -> Command[Literal["issue_refund", "human"]]:
    amount = state["order"]["amount"]
    if amount <= 5000:
        return Command(update={"decision": "auto"}, goto="issue_refund")
    return Command(update={"decision": "needs review"}, goto="human")
\`\`\`

| Approach | Best when |
|---|---|
| Conditional edge | The decision is a simple read of state and routing should be visible in the graph definition |
| \`Command\` | The node computes the decision and must record it; routing and update belong together |

## 1.4 Fallbacks and Monitoring

- Always have a default route for unexpected values.
- Send low-confidence cases to a safe path: a human, a clarifying question or a general flow.
- Log the label, confidence and chosen route for every run.
- Review a sample from each route every week and watch for categories that drift.

:::mistake
**Common Pitfall**
Routing on a free-text model answer such as 'This looks like a refund issue'. Any change in wording breaks the route. Use structured output with a fixed set of labels.
:::

:::insight
**Real-World Case Study — Klarna's AI Assistant**
In February 2024, the Swedish payments company Klarna reported that its AI customer-service assistant had handled 2.3 million conversations in its first month — about two-thirds of its customer-service chats — doing work it estimated as equivalent to 700 full-time agents, and cutting average resolution time from 11 minutes to under 2. Handling that volume across many issue types depends on sending each conversation to the right handling, with a path to human agents. LangChain later published a customer story describing Klarna's assistant as built with LangGraph and LangSmith. In 2025, Klarna also said it would put renewed emphasis on making sure customers could always reach a human — a reminder that the fallback route is part of the design, not an afterthought.
:::

## Common Misconceptions

**✗ Misconception:** Routing needs a large model.
**✓ Reality:** Small, fast classifiers or plain rules usually suffice.
**✗ Misconception:** Every input must go to a specialised path.
**✓ Reality:** A human or general fallback for unclear cases is essential.
**✗ Misconception:** Routing is set up once and forgotten.
**✓ Reality:** Categories drift; routes need monitoring and periodic re-testing.

## Topic Summary

- Routing functions read state and return the name of the next node.
- Get labels from structured output, with a confidence score or 'unsure' option.
- \`Command\` combines a state update with the choice of next node.
- Always provide a default route and a human or general fallback.
- Log and review routing decisions; categories drift over time.`,

8: `# TOPIC 2: Branching Workflows

Real processes rarely run in a straight line. They split when conditions differ, loop back when something is missing, and join again when separate paths reach the same outcome. Branching workflows combine these three shapes — branch, loop and merge — in one graph.
This topic covers designing branches, loops with exit conditions, merge points, and how to keep branching graphs readable as they grow.

:::definition
**Branching Workflow**
A branching workflow is a workflow whose control flow includes decision points that select between alternative paths, cycles that repeat steps until a condition is met, and merge points where alternative paths converge on shared downstream steps.
:::

:::insight
**Why This Matters**
Branching lets one graph handle the normal case, the exceptions and the retries of a process in a single, visible structure. Without it, exceptions are handled by scattered code that nobody can see or test as a whole.
:::

![Figure 2.1 — A loan application workflow with a loop for missing documents, a branch on amount, and a merge before the decision letter.](/agentic_workflows_langgraph_images/image_8.png)

**Figure 2.1** — A loan application workflow with a loop for missing documents, a branch on amount, and a merge before the decision letter.

:::scenario
**Example — A Pune NBFC's Loan Workflow**
A non-banking finance company in Pune processes small business loans. As the diagram shows, documents are checked first; if any are missing, the workflow requests them and loops back when they arrive. Complete applications branch on amount: up to ₹5 lakh go to automated scoring with a model-written summary, and larger amounts go to manual underwriting. Both paths merge at a decision-letter step, so every applicant receives a letter in the same format regardless of which path decided the case.
:::

## 2.1 The Three Shapes

| Shape | Purpose | Graph construct |
|---|---|---|
| Branch | Choose one path among several | Conditional edge or \`Command\` |
| Loop | Repeat until a condition is met | An edge back to an earlier node plus an exit condition |
| Merge | Continue on a shared path | Several edges into one node |

## 2.2 Loops Need Exits

Every loop needs a condition that ends it and a limit in case the condition is never met. The condition belongs in state — for example, an attempts counter — so that it survives pauses and restarts.

**💻 A Revision Loop with a Limit**

\`\`\`python
def revise(state):
    new_draft = llm.invoke(revision_prompt(state["draft"], state["review"])).content
    return {"draft": new_draft, "attempts": state["attempts"] + 1}

def review_route(state) -> str:
    if state["review"]["approved"]:
        return "publish"
    if state["attempts"] >= 3:
        return "human_editor"          # give up gracefully
    return "revise"

builder.add_edge("draft", "review")
builder.add_conditional_edges("review", review_route,
                              ["publish", "revise", "human_editor"])
builder.add_edge("revise", "review")    # loop back
\`\`\`

## 2.3 Designing Merge Points

- Merge on a step whose input format is the same whichever path was taken.
- Make each branch write the same result keys (for example 'decision' and 'reason').
- Record which path was taken ('route': 'auto' or 'manual') for audit.
- If branches run at the same time and both must finish first, wait for all of them with a combined edge.

:::scenario
**Example — The Missing Reason**
In the first version of the loan workflow, the automated path wrote 'decision' and 'score', while the manual path wrote 'decision' and \`underwriter_notes\`. The decision-letter step expected 'reason' and produced letters with a blank explanation for every manual case. Defining a shared output — 'decision', 'reason' and 'route' — that both branches must write fixed the problem and made the letter step simple.
:::

## 2.4 Keeping Branching Graphs Readable

| Practice | Why it helps |
|---|---|
| Draw the graph, for example with \`graph.get_graph()\`.\`draw_mermaid()\` | Confirms that the structure matches the intention |
| Name branches after business outcomes | \`manual_underwriting\` says more than \`path_b\` |
| Group a complex branch into a subgraph | It becomes one box in the parent graph |
| Keep decision functions short and tested | Routing bugs are easy to unit-test |

:::note
**Note to Remember**
A graph that is hard to draw is usually hard to operate. If the diagram needs many crossing lines, consider moving parts into subgraphs.
:::

:::mistake
**Common Pitfall**
Loops whose only exit is the model saying 'done'. Add a counter and a hard limit to every cycle, and route to a human or a safe end when it is reached.
:::

:::insight
**Real-World Case Study — AWS Step Functions**
Amazon Web Services launched Step Functions at its re:Invent conference in December 2016: a service for coordinating application steps as visual workflows defined in a JSON-based Amazon States Language. Its building blocks included Task states for work, Choice states for branching on values in the data, Parallel states, Wait states and built-in retry and catch rules for errors. Step Functions showed at large scale that business processes are easier to build and operate when branches, loops and error paths are declared explicitly and drawn as a graph — a lesson that carries directly over to agent workflows.
:::

## Common Misconceptions

**✗ Misconception:** Branching makes graphs complicated.
**✓ Reality:** Branching makes existing complexity visible; hidden if-statements are worse.
**✗ Misconception:** Loops are only for agents.
**✓ Reality:** Workflows use loops for retries, revisions and waiting for input.
**✗ Misconception:** Merge points need no design.
**✓ Reality:** Branches must write the same output keys for a merge to work.

## Topic Summary

- Branching workflows combine three shapes: branch, loop and merge.
- Every loop needs an exit condition in state and a hard limit.
- Branches that merge must write the same result keys.
- Name branches after business outcomes and draw the graph to check it.
- Move complex branches into subgraphs to keep the parent readable.`,

9: `# TOPIC 3: Parallel Workflows

When steps do not depend on one another, there is no reason to run them one after another. Parallel workflows start several branches at the same time and combine their results when all have finished. They reduce waiting time, and they are the basis for patterns where the amount of work is only known at run time.
This topic covers static fan-out, dynamic fan-out with \`Send\`, combining results with reducers, and the limits and failure modes of parallel work.

:::definition
**Parallel Workflow**
A parallel workflow is a workflow in which multiple independent nodes or tasks execute concurrently within the same step — either as a fixed set of branches (static fan-out) or as a variable number of task instances created at run time (dynamic fan-out) — with their results combined through reducers at a fan-in point.
:::

:::insight
**Why This Matters**
Many agent tasks involve several independent lookups or analyses. Running them in parallel can cut response time from the sum of all the steps to roughly the longest one. Done carelessly, parallelism causes lost results, rate-limit errors and costs that grow with every input.
:::

![Figure 3.1 — Static fan-out runs a fixed set of branches; map-reduce with Send creates one task per item found at run time.](/agentic_workflows_langgraph_images/image_9.png)

**Figure 3.1** — Static fan-out runs a fixed set of branches; map-reduce with \`Send\` creates one task per item found at run time.

:::scenario
**Example — Comparing Supplier Quotes**
A procurement agent must compare quotes for 200 laptops. Price check, reviews and specifications for the chosen model are independent, so they run as a static fan-out (left side of the diagram) and finish in about four seconds instead of eleven. The number of suppliers varies — sometimes four, sometimes twelve — so quote requests use \`Send\` (right side): the split node creates one \`get_quote\` task per supplier, all of them run in the same step, and a reducer collects the quotes for ranking.
:::

## 3.1 Static Fan-Out

**💻 Three Branches and a Waiting Fan-In**

\`\`\`python
builder.add_edge("product_query", "price_check")
builder.add_edge("product_query", "reviews")
builder.add_edge("product_query", "specs")
builder.add_edge(["price_check", "reviews", "specs"], "compare")   # waits for all three
\`\`\`

## 3.2 Dynamic Fan-Out with Send

**💻 Map-Reduce over Suppliers**

\`\`\`python
import operator
from typing import Annotated, TypedDict
from langgraph.types import Send

class ProcState(TypedDict):
    suppliers: list[str]
    quotes: Annotated[list, operator.add]     # results from all workers
    ranking: list

def fan_out(state: ProcState):
    return [Send("get_quote", {"supplier": s}) for s in state["suppliers"]]

def get_quote(task: dict):
    return {"quotes": [request_quote(task["supplier"], qty=200)]}

builder.add_conditional_edges("split", fan_out, ["get_quote"])
builder.add_edge("get_quote", "rank")
\`\`\`

:::note
**Note to Remember**
Each \`Send\` carries its own small input — here just one supplier name — rather than the whole state. The worker's output is merged into the main state through the \`quotes\` reducer, and \`rank\` runs once, after all the workers have finished.
:::

## 3.3 Combining Results

- Any key written by parallel branches needs a reducer; otherwise LangGraph reports a conflicting update.
- Tag each result with its source (supplier, branch) so it can be traced.
- Decide how to treat missing results: wait, retry, or continue without them.
- Sort combined results explicitly; the order in which branches complete is not guaranteed.

## 3.4 Limits and Failures

| Risk | Mitigation |
|---|---|
| Rate limits from many simultaneous calls | Cap concurrency with \`max_concurrency\` in the run config; batch requests |
| One slow branch delays everything | Timeouts per branch; continue with partial results where acceptable |
| One failure fails the whole step | A retry policy per node; write errors into state as results |
| Cost grows with input size | Cap the number of \`Send\` tasks; sample or prioritise |

:::mistake
**Common Pitfall**
Parallelising steps that are not really independent. If one branch needs another's output, running them together gives it stale or missing data. Draw the dependencies first and parallelise only what has none.
:::

:::insight
**Real-World Case Study — MapReduce**
In 2004, Google engineers Jeffrey Dean and Sanjay Ghemawat published 'MapReduce: Simplified Data Processing on Large Clusters' at the OSDI conference. Programmers wrote two functions — map, applied independently to each piece of input, and reduce, which combined the intermediate results — and the system handled splitting the work across thousands of machines, running the pieces in parallel and re-running failed ones. The same split–work–combine shape reappears in agent workflows: a node splits the job, \`Send\` creates one task per piece, and a reducer combines the results.
:::

## Common Misconceptions

**✗ Misconception:** Parallel always means faster.
**✓ Reality:** Rate limits, slow branches and coordination overhead can erase the gain.
**✗ Misconception:** Results arrive in a fixed order.
**✓ Reality:** Order is not guaranteed; sort or key results explicitly.
**✗ Misconception:** \`Send\` is only for multi-agent systems.
**✓ Reality:** It is a general tool for any per-item work whose size is known only at run time.

## Topic Summary

- Independent steps can run in the same step to cut waiting time.
- Static fan-out uses ordinary edges; a list-edge waits for all branches.
- \`Send\` creates one task per item at run time, each with its own small input.
- Keys written by parallel branches need reducers; sort results explicitly.
- Control rate limits, slow branches, failures and cost growth.`,

10: `# TOPIC 4: State Management

As graphs grow, managing state becomes a discipline in its own right. Different parts of the graph need different views of the data; callers should see a clean input and output; and the state must stay correct as runs are paused, resumed, edited and upgraded.
This topic covers input, output and private schemas, reading and updating state from outside the graph, runtime context, and rules for changing the state schema safely.

:::definition
**State Management**
State management is the set of practices and mechanisms that govern how a graph's state is structured, scoped, updated, inspected and evolved over time — including separate input, output and private schemas, reducers, external state updates and schema versioning.
:::

:::insight
**Why This Matters**
Poorly managed state makes graphs fragile: nodes depend on keys they should not see, callers receive internal clutter, and a schema change breaks every paused run. Good state management keeps each part simple and lets the system change safely.
:::

![Figure 4.1 — Input and output schemas define the graph's contract; the overall state is shared inside; private state is visible only to the nodes that need it.](/agentic_workflows_langgraph_images/image_10.png)

**Figure 4.1** — Input and output schemas define the graph's contract; the overall state is shared inside; private state is visible only to the nodes that need it.

:::scenario
**Example — A Cleaner Contract**
A document-answering graph originally returned its whole state to the calling API: the question, forty retrieved passages, a draft, scratch notes and the answer. The front-end team started depending on internal keys, and every refactor broke the app. Introducing an \`InputState\` with only \`question\` and an \`OutputState\` with only \`answer\`, as in the diagram, made the graph's contract explicit; the internal state could then change freely.
:::

## 4.1 Input, Output and Private Schemas

**💻 Separate Schemas**

\`\`\`python
from typing import TypedDict
from langgraph.graph import StateGraph

class InputState(TypedDict):
    question: str

class OutputState(TypedDict):
    answer: str

class OverallState(InputState, OutputState):
    docs: list[str]
    draft: str

class PrivateState(TypedDict):
    scratch_notes: str

def draft(state: OverallState) -> PrivateState:
    return {"scratch_notes": plan_answer(state["question"], state["docs"])}

def finalise(state: PrivateState) -> OutputState:
    return {"answer": write_answer(state["scratch_notes"])}

builder = StateGraph(OverallState, input_schema=InputState, output_schema=OutputState)
\`\`\`

## 4.2 Reading and Changing State from Outside

| Operation | Code | Typical use |
|---|---|---|
| Read the latest state | \`graph.get_state(config)\` | Show progress; debug a run |
| Read the history | \`graph.get_state_history(config)\` | Audit what happened, step by step |
| Update | \`graph.update_state(config, values, as_node=...)\` | Correct a value; apply an admin decision |
| Continue | \`graph.invoke(None, config)\` | Resume from the saved point |

:::note
**Note to Remember**
\`update_state\` passes through the same reducers as node updates. Updating a list key that uses \`operator.add\` appends to it rather than replacing it.
:::

## 4.3 Runtime Context vs. State

Some values are needed by nodes but are not part of the run's evolving data: the user's ID, the model to use, feature flags, a database connection. These belong in runtime context, passed when the graph is invoked, not in state. Context is not saved in checkpoints, which keeps secrets and connections out of stored snapshots.

**💻 Passing Runtime Context**

\`\`\`python
from dataclasses import dataclass
from langgraph.runtime import Runtime

@dataclass
class Ctx:
    user_id: str
    model_name: str = "fast-model"

def answer(state: OverallState, runtime: Runtime[Ctx]):
    model = get_model(runtime.context.model_name)
    return {"answer": model.invoke(state["question"]).content}

builder = StateGraph(OverallState, context_schema=Ctx)
# add nodes and edges, then compile
graph.invoke({"question": "Is GST charged on delivery fees?"}, context=Ctx(user_id="u-77"))
\`\`\`

## 4.4 Evolving the Schema Safely

- Add new keys as optional, with sensible defaults; paused runs will not have them.
- Never rename or remove a key that paused runs still use; add the new key, migrate, then retire the old one.
- Record a schema version in state for long-lived runs.
- Test new code against saved checkpoints from real runs before deploying.

:::mistake
**Common Pitfall**
Putting configuration such as the model name or API keys into state. They are then saved in every checkpoint, can leak through state inspection, and cannot be changed for a resumed run without editing history.
:::

:::insight
**Real-World Case Study — Event Sourcing**
In 2005, software engineer Martin Fowler described 'event sourcing', a pattern in which an application stores every change to its state as an event in an append-only log, rather than storing only the current values. The current state can be rebuilt by replaying the events, earlier states can be reconstructed for audits, and mistakes can be corrected by adding new events instead of editing history. LangGraph's checkpoint history follows a similar philosophy: each step's update is recorded, earlier states remain available, and corrections are applied as new updates.
:::

## Common Misconceptions

**✗ Misconception:** One big state schema is simplest.
**✓ Reality:** Separate input, output and private schemas keep parts independent.
**✗ Misconception:** Anything a node needs belongs in state.
**✓ Reality:** Configuration and connections belong in runtime context.
**✗ Misconception:** Schema changes only affect new runs.
**✓ Reality:** Paused and long-running runs still hold the old shape; changes must be compatible.

## Topic Summary

- Input and output schemas define a clean contract with callers.
- Private schemas share data only between the nodes that need it.
- \`get_state\`, \`get_state_history\` and \`update_state\` let you inspect and correct runs.
- Runtime context carries configuration and connections without checkpointing them.
- Change schemas compatibly; paused runs still hold the old shape.`,

11: `# TOPIC 5: Checkpointing

A checkpoint is a saved snapshot of a graph's state, taken after a step. When a graph is compiled with a checkpointer, LangGraph saves one automatically after every step of every run, grouped by thread. Checkpoints are what let conversations continue, runs survive crashes, people review work mid-run, and developers replay the past.
This topic explains threads and checkpoints, the available checkpointers, how to resume, replay and fork, and how to manage checkpoint storage.

:::definition
**Checkpointing**
Checkpointing is the automatic persistence of a graph's state — its values, the next nodes to run and metadata — as a snapshot after each execution step, stored by a checkpointer under a thread identifier so that the run can be resumed, inspected, replayed or forked from any saved point.
:::

:::insight
**Why This Matters**
Without checkpoints, every conversation is forgotten after each call and every crash loses all progress. With them, the system gains memory within a thread, fault tolerance, human-in-the-loop pauses and a complete audit trail — all from one mechanism.
:::

![Figure 5.1 — A checkpoint is saved after every step of thread REF-4471; after a crash the run resumes from c3, and time travel forks a new path from c2.](/agentic_workflows_langgraph_images/image_11.png)

**Figure 5.1** — A checkpoint is saved after every step of thread REF-4471; after a crash the run resumes from c3, and time travel forks a new path from c2.

:::scenario
**Example — Resuming a Refund Thread**
Refund thread REF-4471 in the diagram completed input, \`fetch_order\`, \`check_policy\` and \`draft_reply\`, saving checkpoints c0 to c3. The worker then crashed before sending the email. On restart, invoking the graph with the same thread ID and no new input continued from c3 and ran \`send_email\`; nothing earlier was repeated. Later, a supervisor wanted to see how the reply would change under a more generous policy. She loaded c2, updated the policy value and replayed, creating fork c2' without altering the original history.
:::

## 5.1 Threads and Checkpoints

| Term | Meaning |
|---|---|
| Thread | The sequence of checkpoints for one conversation or task, identified by \`thread_id\` |
| Checkpoint | A snapshot of state after a step, with an ID, the next nodes to run and metadata |
| Step (super-step) | One round of the graph; a checkpoint is saved at each step boundary |
| Pending writes | Results of nodes that succeeded in a step where another node failed, kept so they are not re-run |

## 5.2 Choosing a Checkpointer

| Checkpointer | Storage | Use for |
|---|---|---|
| \`InMemorySaver\` | Process memory | Tests and notebooks |
| \`SqliteSaver\` | A local file | Development and single-machine tools |
| \`PostgresSaver\` | PostgreSQL | Production services |
| Managed persistence | Provided by the hosting platform | Deployments on LangGraph's own server platform |

**💻 A Postgres Checkpointer**

\`\`\`python
import os
from langgraph.checkpoint.postgres import PostgresSaver

with PostgresSaver.from_conn_string(os.environ["DATABASE_URL"]) as checkpointer:
    checkpointer.setup()                                   # create tables once
    graph = builder.compile(checkpointer=checkpointer)
    config = {"configurable": {"thread_id": "REF-4471"}}
    graph.invoke({"order_id": "SK-40211"}, config)
\`\`\`

## 5.3 Resume, Replay and Fork

**💻 Working with History**

\`\`\`python
config = {"configurable": {"thread_id": "REF-4471"}}

graph.invoke(None, config)                       # resume from the latest checkpoint

history = list(graph.get_state_history(config))  # newest first
c2 = next(s for s in history if s.next == ("draft_reply",))   # before draft_reply ran

fork_config = graph.update_state(c2.config, {"policy_days": 15})   # new branch from c2
graph.invoke(None, fork_config)                  # replay forward on the fork
\`\`\`

:::note
**Note to Remember**
Replaying from an old checkpoint re-executes the nodes after it, including their side effects. Fork and replay in a test environment, or make side-effect nodes check whether their action has already happened.
:::

## 5.4 Managing Checkpoint Storage

- Checkpoints accumulate with every step; plan retention (for example, 90 days).
- Keep state small — every checkpoint stores it again.
- Use short, stable thread IDs such as a ticket or order number.
- Index and back up the checkpoint database like any other production data.
- Delete a user's threads when their data must be erased.

:::mistake
**Common Pitfall**
Reusing one thread ID for unrelated tasks. The new task inherits the old state — earlier messages, flags and results — and behaves strangely. Use one thread per conversation or task.
:::

:::insight
**Real-World Case Study — Restarting a 175-Billion-Parameter Training Run**
When Meta AI trained OPT-175B, a large language model released in May 2022, the team published a logbook of the training process alongside the paper. The paper reported that hardware failures led to at least 35 manual restarts over roughly two months of training, with more than 100 machines cycled out. Each restart resumed from the most recent saved checkpoint rather than from the beginning. The lesson applies to agents at a smaller scale: long processes on real infrastructure will be interrupted, and progress is only as safe as the last checkpoint.
:::

## Common Misconceptions

**✗ Misconception:** Checkpoints are only for crash recovery.
**✓ Reality:** They also provide conversation memory, pauses for people, audits and time travel.
**✗ Misconception:** In-memory checkpointing is enough to start in production.
**✓ Reality:** It loses everything on restart; use a database.
**✗ Misconception:** Replaying a checkpoint is harmless.
**✓ Reality:** The nodes after it run again, including their side effects.

## Topic Summary

- A checkpointer saves state after every step, grouped by thread ID.
- Use \`InMemorySaver\` for tests and a database checkpointer in production.
- Resume with invoke(None, config); inspect with \`get_state_history\`.
- Fork from any checkpoint with \`update_state\` and replay forward.
- Plan retention, keep state small and use one thread per task.`,

12: `# TOPIC 6: Human-in-the-Loop

Some decisions should not be left to an agent alone: issuing a large refund, sending a message to a regulator, deleting records, publishing content. Human-in-the-loop design builds points into the graph where the run pauses, shows a person what it intends to do, and continues only with their decision.
This topic covers where to place human checkpoints, the approve, edit and reject patterns, how LangGraph pauses and resumes, and how to keep human review useful rather than a rubber stamp.

:::definition
**Human-in-the-Loop**
Human-in-the-loop (HITL) is a workflow design in which execution pauses at defined points so that a person can review, approve, edit or reject the agent's proposed action or output, with the run resuming from the saved state once a decision is provided.
:::

:::insight
**Why This Matters**
Human checkpoints let organisations use agents for valuable but risky actions, catch errors before they reach customers, and meet policy or regulatory requirements for accountability. Poorly placed checkpoints, though, add delay without adding safety.
:::

![Figure 6.1 — The graph pauses before issuing a refund; a reviewer approves, edits or rejects, and the run continues on the matching path.](/agentic_workflows_langgraph_images/image_12.png)

**Figure 6.1** — The graph pauses before issuing a refund; a reviewer approves, edits or rejects, and the run continues on the matching path.

:::scenario
**Example — Refund Approvals at ShopKart**
Refunds above ₹2,000 need a supervisor's approval. As the diagram shows, the agent gathers the order facts and proposes a refund of ₹4,500 with its reasoning. The graph then pauses: its state is saved and no process is running. The supervisor sees the proposal in a review queue, edits the amount to ₹4,000 because the accessories were not returned, and submits. The graph resumes, issues the edited refund and notifies the customer. The average wait for approval is 40 minutes, but the pause costs nothing while it lasts.
:::

## 6.1 Where to Put Human Checkpoints

| Place a checkpoint before | Example |
|---|---|
| Irreversible actions | Payments, deletions, emails to customers |
| High-value decisions | Refunds above a threshold, credit approvals |
| Regulated outputs | Medical, legal or financial statements |
| Low-confidence results | Classification or extraction below a confidence threshold |
| The first runs of a new workflow | Review everything until quality is proven |

## 6.2 The Review Patterns

| Pattern | Human action | The graph continues with |
|---|---|---|
| Approve or reject | Yes or no | The proposed action, or an alternative path |
| Edit | Change the proposed values | The edited values |
| Review a tool call | Check the tool name and arguments | The approved or edited call |
| Provide input | Answer a question the agent cannot | The person's answer as new state |

## 6.3 Pausing and Resuming in LangGraph

**💻 An Approval Step with interrupt()**

\`\`\`python
from typing import Literal
from langgraph.types import interrupt, Command

def approve_refund(state: RefundState) -> Command[Literal["issue_refund", "notify_no_refund"]]:
    decision = interrupt({                       # pauses here; payload goes to the reviewer
        "order_id": state["order_id"],
        "proposed_amount": state["amount"],
        "reason": state["reason"],
    })
    if decision["action"] == "reject":
        return Command(goto="notify_no_refund")
    amount = decision.get("amount", state["amount"])   # approve or edit
    return Command(update={"amount": amount}, goto="issue_refund")

graph = builder.compile(checkpointer=checkpointer)     # interrupts need a checkpointer
config = {"configurable": {"thread_id": "REF-5120"}}
result = graph.invoke({"order_id": "SK-40377"}, config)
print(result["__interrupt__"])                          # what the reviewer should see

# later, when the supervisor decides:
graph.invoke(Command(resume={"action": "edit", "amount": 4000}), config)
\`\`\`

:::note
**Note to Remember**
The value passed in \`Command(resume=...)\` becomes the return value of \`interrupt()\` when the node runs again. The payload passed to \`interrupt()\` must be JSON-serialisable, because it is saved with the checkpoint.
:::

## 6.4 Making Review Worthwhile

- Show the reviewer the evidence, not just the conclusion: order facts, the policy clause, the confidence.
- Make the safe choice the default; do not pre-select 'approve'.
- Track approval and edit rates; a 100% approval rate may mean the check adds nothing — or that no one is really reading.
- Set a timeout path: escalate or cancel if no one responds in time.
- Record who decided, when, and what they changed.

:::mistake
**Common Pitfall**
Asking for approval on everything. Reviewers facing hundreds of trivial approvals stop reading them. Reserve human checkpoints for decisions where a person adds real judgement.
:::

:::insight
**Real-World Case Study — Air Canada's Chatbot Ruling**
In February 2024, British Columbia's Civil Resolution Tribunal ruled against Air Canada in a claim brought by a passenger, Jake Moffatt, who had relied on the airline's website chatbot. The chatbot had told him he could apply for a bereavement fare discount retroactively after travelling, which contradicted the airline's actual policy. The tribunal rejected the argument that the chatbot was responsible for its own statements, held the airline liable for negligent misrepresentation, and ordered it to pay roughly CA$800 in damages and fees. The case is widely cited as a reminder that organisations answer for what their automated systems tell customers — and that policy-sensitive answers deserve firm grounding or review.
:::

## Common Misconceptions

**✗ Misconception:** Human-in-the-loop means a person checks everything.
**✓ Reality:** Checkpoints belong only where human judgement changes outcomes.
**✗ Misconception:** Pausing for a person keeps a process waiting.
**✓ Reality:** With checkpoints, state is saved and no process runs while waiting.
**✗ Misconception:** Approval makes an action safe.
**✓ Reality:** Only if reviewers see the evidence and have time to judge it.

## Topic Summary

- Human checkpoints pause the run before risky, costly or regulated actions.
- Patterns: approve or reject, edit, review a tool call, provide input.
- \`interrupt()\` pauses and saves; \`Command(resume=...)\` continues with the decision.
- Show evidence, default to the safe choice, set timeouts and record decisions.
- Too many approvals turn review into a rubber stamp.`,

13: `# TOPIC 1: Advanced LangGraph

Once the basics are in place, a handful of advanced features let graphs grow in size and sophistication: subgraphs for packaging reusable pieces, \`Command\` for combining routing with updates across graph boundaries, \`Send\` for creating tasks at run time, streaming for live progress, and per-node retry and cache policies.
This topic brings these features together and shows how they combine in larger systems.

:::definition
**Advanced LangGraph Constructs**
Advanced LangGraph constructs are the features used to compose and operate large graphs — subgraphs, \`Command\`-based navigation (including into a parent graph), dynamic \`Send\` tasks, multi-mode streaming, node retry and cache policies, deferred nodes and runtime context — beyond the basic state, node and edge primitives.
:::

:::insight
**Why This Matters**
Large agent systems need reuse, clear boundaries and operational control. Without these constructs, teams copy logic between graphs, build their own retry and streaming code, and end up with one enormous graph that nobody can change safely.
:::

![Figure 1.1 — A parent graph with a supervisor that routes with Command, a research subgraph with its own state, Send-created workers, and runtime features available to every node.](/agentic_workflows_langgraph_images/image_13.png)

**Figure 1.1** — A parent graph with a supervisor that routes with \`Command\`, a research subgraph with its own state, \`Send\`-created workers, and runtime features available to every node.

:::scenario
**Example — A Market-Research Assistant**
An analytics firm's research assistant uses the structure in the diagram. A supervisor node reads the request and returns a \`Command\` that sends control to a research subgraph — the same subgraph is also used by two other products — with an update noting the topic. For a request covering eight competitors, the supervisor also uses \`Send\` to start eight worker tasks. Streaming shows the client each finished section as it arrives, model calls retry automatically on timeouts, and repeated searches for the same query are served from the node cache.
:::

## 1.1 Subgraphs

A compiled graph can be added as a node in another graph. If the subgraph shares keys with the parent state, it can be added directly and those keys pass through. If it has a completely different state, call it from inside a node function and map the fields in and out explicitly.

**💻 Two Ways to Use a Subgraph**

\`\`\`python
# 1. Shared keys: add the compiled subgraph directly as a node
parent.add_node("research", research_graph)

# 2. Different schema: call it inside a node and map the fields
def run_research(state: ParentState):
    out = research_graph.invoke({"query": state["topic"]})
    return {"findings": out["summary"]}

parent.add_node("research", run_research)
\`\`\`

## 1.2 Command Across Graph Boundaries

**💻 Handing Control Back to the Parent**

\`\`\`python
from langgraph.types import Command

def escalate(state):                       # a node inside a subgraph
    return Command(
        graph=Command.PARENT,              # navigate in the parent graph
        goto="human_review",
        update={"escalation_reason": state["reason"]},
    )
\`\`\`

:::note
**Note to Remember**
When a subgraph node uses \`Command.PARENT\` to update a key that the parent and subgraph schemas share, the parent state must define a reducer for that key.
:::

## 1.3 Streaming Modes

| \`stream_mode\` | Emits | Use for |
|---|---|---|
| \`values\` | The full state after each step | Simple progress views |
| \`updates\` | Each node's changes | Step-by-step progress |
| \`messages\` | Model tokens with metadata | The typing effect in chat |
| \`custom\` | Anything a node writes through a stream writer | Progress bars, status text |
| \`debug\` | Detailed execution events | Development and troubleshooting |

**💻 Custom Progress Events**

\`\`\`python
from langgraph.config import get_stream_writer

def research_competitors(state):
    writer = get_stream_writer()
    findings = []
    for i, name in enumerate(state["competitors"], 1):
        writer({"progress": f"Researching {name} ({i}/{len(state['competitors'])})"})
        findings.append(research(name))
    return {"findings": findings}

for mode, chunk in graph.stream(inputs, config, stream_mode=["updates", "custom"]):
    print(mode, chunk)
\`\`\`

## 1.4 Retry, Cache and Deferred Nodes

**💻 Node Policies**

\`\`\`python
from langgraph.types import RetryPolicy, CachePolicy
from langgraph.cache.memory import InMemoryCache

builder.add_node("call_model", call_model,
                 retry_policy=RetryPolicy(max_attempts=3, initial_interval=1.0))
builder.add_node("web_search", web_search,
                 cache_policy=CachePolicy(ttl=3600))        # reuse results for an hour
builder.add_node("combine", combine, defer=True)           # run after pending branches finish
graph = builder.compile(checkpointer=checkpointer, cache=InMemoryCache())
\`\`\`

| Feature | Solves |
|---|---|
| \`RetryPolicy\` | Transient failures such as timeouts and rate limits |
| \`CachePolicy\` | Repeated identical work within a time window |
| \`defer=True\` | Fan-in when parallel branches have different lengths |
| Runtime context | Per-run settings without polluting state |

:::mistake
**Common Pitfall**
Nesting subgraphs many levels deep. Each level adds its own state mapping and checkpoint namespace, and debugging becomes hard. Keep nesting shallow and give each subgraph one clear purpose.
:::

:::insight
**Real-World Case Study — Uber's Developer Agents**
At LangChain's Interrupt conference in May 2025, Uber's Developer Platform team described agents built on LangGraph for its roughly 5,000 engineers. Validator flags best-practice and security issues in the IDE, combining model-based checks with deterministic linters, and AutoCover generates unit tests through specialised stages — scaffolding, generation, execution and validation — reusing Validator as a component and running many generation attempts in parallel. The team reported an estimated 21,000 developer hours saved. A later paper on AutoCover described it as a modular LangGraph pipeline with sub-graphs for each phase, and reported that it generated about 11% of the new tests added to Uber's codebase.
:::

## Common Misconceptions

**✗ Misconception:** Advanced features are needed from the start.
**✓ Reality:** Add them when a concrete need appears; many graphs never need subgraphs.
**✗ Misconception:** Subgraphs always share the parent's state.
**✓ Reality:** They can have their own schema, mapped in and out.
**✗ Misconception:** Retries fix model errors.
**✓ Reality:** Retries fix transient failures; wrong answers need better prompts or validation.

## Topic Summary

- Subgraphs package reusable pieces, sharing keys or mapping fields explicitly.
- \`Command\` combines routing and updates, including into a parent graph.
- Streaming modes serve different needs: values, updates, messages, custom, debug.
- Retry and cache policies are set per node; deferred nodes handle uneven fan-in.
- Keep nesting shallow and each subgraph focused on one purpose.`,

14: `# TOPIC 2: Dynamic Workflows

A dynamic workflow decides at run time how much work to do and in what shape: how many subtasks to create, which specialists to call, whether another round is needed. The graph's structure is fixed, but the path through it — and the number of parallel tasks — changes with each input.
This topic covers planner-driven workflows, dynamic fan-out, re-planning loops, and the controls that keep dynamic behaviour within budget.

:::definition
**Dynamic Workflow**
A dynamic workflow is a workflow in which the sequence, number or selection of steps is determined during execution — typically by a planning step whose output drives routing, run-time task creation and conditional repetition — within a graph structure and limits defined in advance.
:::

:::insight
**Why This Matters**
Many tasks have a shape that depends on their content: a question may need two searches or twenty; a document may have three sections or thirty. Dynamic workflows handle this variation efficiently, but without limits they can spend far more than intended.
:::

![Figure 2.1 — A planner writes a task list, Send creates one worker per task, results are synthesised, and a gap check can send the run back for another round of planning.](/agentic_workflows_langgraph_images/image_14.png)

**Figure 2.1** — A planner writes a task list, \`Send\` creates one worker per task, results are synthesised, and a gap check can send the run back for another round of planning.

:::scenario
**Example — A Due-Diligence Research Run**
An investment team asks for a due-diligence summary on a Bengaluru logistics start-up. The planner produces six tasks: funding history, founders, competitors, regulatory filings, customer reviews and news. \`Send\` starts six workers in parallel. The synthesiser finds a gap — no information about a pending legal case mentioned in the news — so the gap check sends the run back to the planner, which adds two tasks. The second round closes the gap, and the run ends well within its limits of three rounds and ₹150 of model spend.
:::

## 2.1 The Planner-Driven Pattern

**💻 Plan, Fan Out, Synthesise, Re-plan**

\`\`\`python
import operator
from typing import Annotated, TypedDict
from langgraph.graph import END
from langgraph.types import Send

class ResearchState(TypedDict):
    question: str
    tasks: list[str]
    results: Annotated[list, operator.add]
    report: str
    gaps: list[str]
    rounds: int

def plan(state):
    tasks = planner.invoke({"question": state["question"], "gaps": state.get("gaps", [])})
    return {"tasks": tasks[:8], "rounds": state.get("rounds", 0) + 1}   # cap tasks in code

def dispatch(state):
    return [Send("worker", {"task": t}) for t in state["tasks"]]

def check_gaps(state):
    if state["gaps"] and state["rounds"] < 3:
        return "plan"
    return END

builder.add_conditional_edges("plan", dispatch, ["worker"])
builder.add_edge("worker", "synthesise")          # synthesise writes report and gaps
builder.add_conditional_edges("synthesise", check_gaps, ["plan", END])
\`\`\`

## 2.2 Sources of Dynamism

| Decided at run time | Mechanism |
|---|---|
| Which path to take | Conditional edges, \`Command\` |
| How many parallel tasks | \`Send\` from a routing function |
| Whether to repeat | A loop with a condition in state |
| Which tools are available | A tool list chosen for each step |
| Which specialist handles a task | A router or supervisor node |

## 2.3 Keeping Dynamic Workflows Under Control

- Cap tasks per round and the total number of rounds.
- Track spend in state and stop when a budget is reached.
- Validate the plan before executing it: allowed task types, no duplicates, a sensible count.
- Give re-planning the specific gaps, not the whole history, so it adds work rather than repeating it.
- Log the plan for every round so behaviour can be reviewed.

:::note
**Note to Remember**
Validating the plan in code before dispatch is cheap and catches many problems: a planner that returns 40 tasks, repeats an earlier task, or asks for a tool the workflow does not have.
:::

## 2.4 Static or Dynamic?

| Choose static when | Choose dynamic when |
|---|---|
| The steps are the same for every input | The number or type of steps depends on the input |
| Latency and cost must be predictable | Coverage and quality matter more than predictability |
| Every path must be pre-approved | Reasonable limits can bound the variation |

:::mistake
**Common Pitfall**
Letting the planner decide the budget. Limits on rounds, tasks and spend must be set in code, not in the prompt, because the planner cannot be relied on to respect them.
:::

:::insight
**Real-World Case Study — A Multi-Agent Research System**
In June 2025, Anthropic published an engineering account of the multi-agent research feature in its Claude product. A lead agent analyses the query, plans an approach and creates several subagents that search in parallel, each with its own context, before combining their findings and deciding whether more research is needed. The number of subagents is scaled to the complexity of the question. Anthropic reported that on an internal research evaluation the multi-agent system outperformed a single-agent setup by 90.2%, and noted the cost: such systems used roughly 15 times more tokens than ordinary chat interactions, so they are worthwhile only for sufficiently valuable tasks.
:::

## Common Misconceptions

**✗ Misconception:** Dynamic means the graph changes shape at run time.
**✓ Reality:** The structure is fixed; the paths and task counts vary.
**✗ Misconception:** More tasks give better coverage.
**✓ Reality:** Beyond a point they add cost and duplication; cap and validate plans.
**✗ Misconception:** A good planner doesn't need limits.
**✓ Reality:** Limits in code are the only reliable control on cost and time.

## Topic Summary

- Dynamic workflows decide paths, task counts and repetition at run time.
- The planner-driven pattern: plan, fan out with \`Send\`, synthesise, check for gaps.
- The graph's structure stays fixed; only the route through it varies.
- Validate plans in code and cap tasks, rounds and spend.
- Choose dynamic designs when coverage matters more than predictability.`,

15: `# TOPIC 3: Persistent Workflows

Some workflows last minutes; others last days or weeks. A loan application waits for documents; a supplier onboarding waits for bank verification; an insurance claim waits for an inspector. A persistent workflow keeps its state in durable storage for its entire life, so it can wait for external events, survive restarts and deployments, and be picked up by any server.
This topic covers the requirements for persistent workflows, waiting for external events, deploying new code while workflows are in flight, and operating many workflows at once.

:::definition
**Persistent Workflow**
A persistent workflow is a workflow whose state and position are stored durably outside any running process for its whole lifetime, so that it can pause for external events, survive process restarts and code deployments, and be resumed later by any worker using its thread identifier.
:::

:::insight
**Why This Matters**
Business processes involve waiting — for people, documents and other systems. If a workflow lives only in a process's memory, every wait ties up resources and every restart loses work. Persistence turns waiting into a free, safe state.
:::

![Figure 3.1 — A loan workflow exists in the checkpointer for seven days; a process runs only in short bursts when there is work to do.](/agentic_workflows_langgraph_images/image_15.png)

**Figure 3.1** — A loan workflow exists in the checkpointer for seven days; a process runs only in short bursts when there is work to do.

:::scenario
**Example — Loan LOAN-2291 Over a Week**
The diagram follows one application at the Pune NBFC. On Day 1 it is submitted and checked, and the workflow pauses for KYC documents. Nothing runs on Days 2 and 3. On Day 4 the documents arrive: a webhook resumes the thread, and a worker loads the state and continues. On Day 5 the team deploys version 2 of the code — the paused workflow is unaffected, because its state is in the database and the new code accepts the old state shape. On Day 6 the manager approves, and on Day 7 the loan is disbursed. The workflow used about four minutes of compute across seven days.
:::

## 3.1 Requirements

- A database-backed checkpointer (for example PostgreSQL) with backups.
- A stable thread ID linked to the business record: LOAN-2291, CLAIM-8812.
- A way to resume from outside: a webhook, a queue message or a scheduled job.
- Timeouts for waits, with escalation paths.
- Compatibility between new code and state saved by old code.

## 3.2 Waiting for External Events

**💻 Pause Until Documents Arrive**

\`\`\`python
from langgraph.types import interrupt, Command

def wait_for_documents(state: LoanState):
    docs = interrupt({"waiting_for": "kyc_documents",
                      "application": state["application_id"]})
    return {"kyc_docs": docs}

# Webhook handler, called by the document service days later
def on_documents_uploaded(application_id: str, doc_ids: list[str]):
    config = {"configurable": {"thread_id": application_id}}
    graph.invoke(Command(resume=doc_ids), config)
\`\`\`

:::note
**Note to Remember**
The same interrupt mechanism serves both people and systems. Whether a person clicks 'approve' or a document service calls a webhook, the workflow resumes with \`Command(resume=...)\`.
:::

## 3.3 Deploying While Workflows Are Paused

| Change | Safe? | How |
|---|---|---|
| Add an optional state key | Yes | Give it a default; old runs will not have it |
| Change a node's internal logic | Usually | Resumed runs use the new logic from their next step |
| Rename or remove a node | Risky | Paused runs may be waiting to run it; keep it until they finish |
| Change a key's type or meaning | Risky | Add a new key and migrate; version the state |

:::scenario
**Example — The Renamed Node**
A team renamed the node \`await_docs\` to \`wait_for_documents\` and deployed. Forty paused applications had checkpoints pointing to \`await_docs\` as their next node, and they failed when resumed. The team restored the old name as an alias that called the new function, let the old runs finish, and removed it a month later. They now run a check before each deployment that lists the node names referenced by active checkpoints.
:::

## 3.4 Operating Many Workflows

- Keep a status table indexed by thread ID: \`status\`, \`waiting_for\`, \`since\` and \`owner\`.
- Scan for stalled workflows that have waited longer than the agreed limit.
- Provide admin actions: resume, cancel, reassign, correct a value.
- Measure the time spent in each wait state; long waits reveal process bottlenecks.
- Archive completed threads and apply retention rules.

:::mistake
**Common Pitfall**
Keeping the only record of a workflow's progress in the checkpoint. Keep key business status in your own database as well, so that operations teams can see it and act on it without reading graph internals.
:::

:::insight
**Real-World Case Study — Cadence at Uber**
In 2017, Uber open-sourced Cadence, a workflow orchestration engine developed by a team that included Maxim Fateev and Samar Abbas. Cadence let developers write long-running business processes as ordinary code while the platform recorded each step's history durably, so a workflow could wait for hours or months, survive machine failures and continue on another worker. Fateev and Abbas went on to found Temporal in 2019 to develop the approach further, and persistent, resumable workflows became a standard pattern for business processes that involve waiting.
:::

## Common Misconceptions

**✗ Misconception:** Long waits need long-running processes.
**✓ Reality:** The state waits in the database; processes run only when there is work.
**✗ Misconception:** Deployments restart workflows from the beginning.
**✓ Reality:** Persistent workflows continue from their saved state if the code stays compatible.
**✗ Misconception:** A checkpoint is a complete operational record.
**✓ Reality:** Keep business status in your own systems for monitoring and support.

## Topic Summary

- Persistent workflows keep state in durable storage for their whole life.
- They wait for people and systems without holding a running process.
- External events resume a thread with \`Command(resume=...)\`.
- Deploy compatibly: add optional keys; keep nodes that paused runs still need.
- Operate them with status tables, stall detection and admin actions.`,

16: `# TOPIC 4: Interrupts

Interrupts are the mechanism that pauses a LangGraph run. They power human approval, questions to users and waits for external systems. Using them well requires understanding exactly what happens when a run pauses and — especially — when it resumes.
This topic explains dynamic and static interrupts, how resuming works, handling several interrupts in one node, and the rules that keep interrupt-based code correct.

:::definition
**Interrupt**
An interrupt is a pause in graph execution — raised dynamically by calling \`interrupt()\` inside a node, or statically at configured points before or after nodes — which saves the current state to the checkpointer, returns a payload to the caller, and allows execution to continue later when the graph is invoked with a resume value.
:::

:::insight
**Why This Matters**
Interrupts are simple to add and easy to get subtly wrong. A node that charges a card and then interrupts will charge twice; an interrupt with a non-serialisable payload will fail; a changed order of interrupts will match answers to the wrong questions. Knowing the rules avoids these bugs.
:::

![Figure 4.1 — On resume, the interrupted node runs again from its first line, and interrupt() returns the person's answer.](/agentic_workflows_langgraph_images/image_16.png)

**Figure 4.1** — On resume, the interrupted node runs again from its first line, and \`interrupt()\` returns the person's answer.

:::scenario
**Example — The Double Summary**
An approval node first called a model to write a summary of the proposed refund, then called \`interrupt()\` with the summary. After the supervisor responded, the team noticed two summary calls per approval in their cost dashboard. The node had restarted from the top on resume, as step ③ in the diagram shows, and called the model again. Moving the summary into the previous node — so that the approval node did nothing but interrupt and act on the answer — halved the cost and made the summary the reviewer saw identical to the one stored.
:::

## 4.1 Dynamic and Static Interrupts

| Type | Declared | Typical use |
|---|---|---|
| Dynamic: \`interrupt(payload)\` | Inside node code; can be conditional | Approvals, questions, waits for events |
| Static: \`interrupt_before\` / \`interrupt_after\` | By node name, at compile time or run time | Debugging and stepping through a graph |

**💻 Static Breakpoints for Debugging**

\`\`\`python
graph = builder.compile(checkpointer=checkpointer,
                        interrupt_before=["send_email"])   # stop before this node
graph.invoke(inputs, config)            # runs until send_email is about to run
print(graph.get_state(config).values)   # inspect the state
graph.invoke(None, config)              # continue
\`\`\`

## 4.2 The Resume Rules

- The interrupted node restarts from its first line; \`interrupt()\` then returns the resume value.
- Code before \`interrupt()\` therefore runs again — keep it free of side effects, or move it to an earlier node.
- Payloads and resume values must be JSON-serialisable.
- Do not wrap \`interrupt()\` in a bare try/except; it works by raising a special exception that must reach the runtime.
- Resume with the same thread ID; a new thread starts a new run.

## 4.3 Several Interrupts in One Node

A node can call \`interrupt()\` more than once — for example, to ask two questions in turn. On resume, LangGraph matches resume values to interrupt calls by their order within the node. If that order changes between executions, or an interrupt sits inside a condition that evaluates differently on the re-run, answers can be matched to the wrong question.

**💻 Two Questions, Asked in Order**

\`\`\`python
def collect_details(state):
    city = interrupt({"question": "Which city should we deliver to?"})
    slot = interrupt({"question": f"Choose a delivery slot in {city}"})
    return {"city": city, "slot": slot}
\`\`\`

:::note
**Note to Remember**
Keep the sequence of \`interrupt()\` calls in a node deterministic. When questions depend on each other in complex ways, prefer one interrupt per node and let edges handle the order.
:::

## 4.4 Interrupts for Tool Review

**💻 Reviewing a Tool Call Before It Runs**

\`\`\`python
from langchain_core.messages import ToolMessage
from langgraph.types import interrupt, Command

def review_tool_call(state):
    last = state["messages"][-1]
    call = last.tool_calls[0]
    decision = interrupt({"tool": call["name"], "args": call["args"]})
    if decision["action"] == "approve":
        return Command(goto="run_tools")
    if decision["action"] == "edit":
        edited = {**call, "args": decision["args"]}
        msg = last.model_copy(update={"tool_calls": [edited]})   # same id: replaces
        return Command(update={"messages": [msg]}, goto="run_tools")
    reply = ToolMessage(content="Rejected by reviewer: " + decision.get("reason", ""),
                        tool_call_id=call["id"])
    return Command(update={"messages": [reply]}, goto="agent")
\`\`\`

:::mistake
**Common Pitfall**
Putting a payment, email or database write before \`interrupt()\` in the same node. On resume, it happens again. Place side effects after the interrupt or in a separate node.
:::

:::insight
**Real-World Case Study — The Andon Cord**
In the Toyota Production System, developed in Japan from the 1950s onwards, any worker on the assembly line can pull a cord — the andon — when they see a problem. The line stops at a defined point, a supervisor comes to help, and production resumes once the problem is resolved. The practice built quality into the process by making it normal to pause at the moment human judgement was needed, rather than passing defects downstream. Interrupts give agent workflows the same capability: a defined point where the process stops, a person decides, and work continues from where it left off.
:::

## Common Misconceptions

**✗ Misconception:** The run continues from the line where it paused.
**✓ Reality:** The node restarts from the top; \`interrupt()\` returns the resume value.
**✗ Misconception:** Interrupts are only for human approval.
**✓ Reality:** They also serve questions, waits for external systems and debugging.
**✗ Misconception:** Any Python object can be passed through an interrupt.
**✓ Reality:** Payloads and resume values must be JSON-serialisable.

## Topic Summary

- Dynamic interrupts pause inside node code; static interrupts pause around named nodes.
- On resume the node restarts from the top and \`interrupt()\` returns the resume value.
- Keep code before \`interrupt()\` free of side effects.
- Several interrupts in one node are matched by order; keep that order deterministic.
- Interrupts support approvals, questions, tool review, external waits and debugging.`,

17: `# TOPIC 5: Durable Execution

Durable execution means that a workflow's progress survives failures. If a process crashes halfway through, the workflow continues from where it was, without redoing completed steps and — critically — without repeating actions such as payments or emails. For agents that take real actions, durability is what makes automation trustworthy.
This topic explains how durable execution works in LangGraph, the rules of determinism and idempotency, durability modes, and when to add a dedicated durable-execution engine.

:::definition
**Durable Execution**
Durable execution is a technique in which a workflow saves its progress at defined points to durable storage so that, after a failure or pause, it can resume from the last saved point, reusing the recorded results of completed work instead of executing it again.
:::

:::insight
**Why This Matters**
Agent workflows call slow, unreliable services and perform actions with real consequences. Without durability, a crash forces a choice between losing progress and re-running everything — including actions that must not happen twice.
:::

![Figure 5.1 — After a crash at 'book courier', the restarted run reuses the saved results of earlier steps, so the card is not charged again. Durability modes trade speed for safety.](/agentic_workflows_langgraph_images/image_17.png)

**Figure 5.1** — After a crash at 'book courier', the restarted run reuses the saved results of earlier steps, so the card is not charged again. Durability modes trade speed for safety.

:::scenario
**Example — An Order That Survived a Crash**
A ShopKart fulfilment workflow validates an order, reserves stock, charges the card, books a courier, emails the customer and closes the order. During a festival-sale peak, the worker running order SK-51880 crashed while booking the courier. On restart, as in the diagram, the first three steps were not executed again: their results were loaded from the checkpoint, so the customer was not charged a second time. The workflow re-ran the courier booking, which used an idempotency key, and completed normally.
:::

## 5.1 How LangGraph Provides Durability

- Compile with a durable checkpointer and run with a thread ID.
- State is saved at each step boundary, and the writes of completed nodes are kept.
- On resume, execution continues from the last checkpoint.
- Within a node, wrap separate side-effecting operations in tasks so that each result is recorded.

**💻 Recording Side Effects as Tasks**

\`\`\`python
from langgraph.func import task

@task
def charge_card(order_id: str, amount: int) -> str:
    return payments.charge(order_id, amount, idempotency_key=f"charge-{order_id}")

@task
def reserve_stock(order_id: str) -> str:
    return inventory.reserve(order_id, idempotency_key=f"reserve-{order_id}")

def fulfil(state: OrderState):
    stock_ref = reserve_stock(state["order_id"]).result()
    payment_ref = charge_card(state["order_id"], state["amount"]).result()
    return {"stock_ref": stock_ref, "payment_ref": payment_ref}
\`\`\`

## 5.2 Determinism and Idempotency

| Rule | Why | Example |
|---|---|---|
| Deterministic control flow | A resumed run must take the same path | Don't branch directly on random numbers or the current time — record them first |
| Side effects in tasks or their own nodes | Their results are recorded, not repeated | Payment, email, file write |
| Idempotent external calls | A retried call must not act twice | Idempotency keys derived from IDs |
| Record non-deterministic values | The resumed run reuses the same value | Store generated IDs and timestamps in state |

## 5.3 Durability Modes

| Mode | Saves | Trade-off |
|---|---|---|
| \`exit\` | Only when the run finishes, errors or is interrupted | Fastest; a crash mid-run loses intermediate progress |
| \`async\` | In the background while the next step runs | Good balance; a small risk of losing the latest checkpoint in a crash |
| \`sync\` | Before the next step starts | Safest; a little overhead on every step |

**💻 Choosing a Mode per Run**

\`\`\`python
graph.invoke(inputs, config, durability="sync")    # payment workflows
graph.invoke(inputs, config, durability="exit")    # quick, cheap, re-runnable jobs
\`\`\`

:::note
**Note to Remember**
Choose the mode by the cost of repeating work. Where steps have side effects or are expensive, use 'sync'. Where a whole run is cheap and safe to repeat, 'exit' is sufficient.
:::

## 5.4 Checkpoints vs. a Durable-Execution Engine

A checkpointer preserves state, but something still has to notice that a run has died and resume it. In a simple deployment that is your own code — a job that finds unfinished threads and invokes them again. At larger scale, teams use a hosting platform that manages this, or a dedicated durable-execution engine that detects failures, retries steps according to policy and moves work to healthy workers.

| Approach | Who restarts failed runs |
|---|---|
| Checkpointer plus your own recovery job | Your code scans for unfinished threads |
| A managed agent server | The hosting platform |
| A durable-execution engine | The engine, with step-level retries and worker failover |

:::mistake
**Common Pitfall**
Assuming that saving checkpoints means runs recover automatically. Test recovery by killing workers mid-run in a staging environment and confirming that runs resume and no action is repeated.
:::

:::insight
**Real-World Case Study — Temporal and LangGraph**
Temporal, founded in 2019 by the creators of Uber's Cadence, is a durable-execution platform in which workflow code is replayed from a recorded event history after a failure, with external actions run as retryable 'activities'. In July 2026, Temporal announced a LangGraph plugin that runs each graph node as a Temporal activity, supporting both the Graph API and the Functional API along with interrupts and \`Send\`. Its announcement argued that a checkpoint preserves a run's data but not the run itself, and positioned the plugin as adding automatic failover to other workers and resource-free waits for people — illustrating the difference between saving state and guaranteeing that execution continues.
:::

## Common Misconceptions

**✗ Misconception:** Durable execution means nothing is ever repeated.
**✓ Reality:** The failed step may run again; idempotency makes that safe.
**✗ Misconception:** A checkpointer alone guarantees recovery.
**✓ Reality:** Something must detect failed runs and resume them.
**✗ Misconception:** Durability is only needed for long workflows.
**✓ Reality:** Any workflow with side effects benefits, even one that lasts seconds.

## Topic Summary

- Durable execution resumes from the last saved point and reuses completed results.
- Wrap side effects in tasks or separate nodes, and make external calls idempotent.
- Keep control flow deterministic; record random values and timestamps in state.
- Durability modes exit, async and sync trade speed for safety.
- Something must detect failed runs and resume them — your job, a platform or an engine.`,

18: `# TOPIC 6: Long-Running Workflows

Some agent tasks run for hours: reconciling thousands of records, migrating a codebase, researching a large topic. Long-running workflows face problems that short ones do not: context that fills up, costs that accumulate, partial failures, and users who need to know what is happening.
This topic covers splitting long work into batches, keeping context fresh, progress notes, guards and monitoring, and reporting progress to users.

:::definition
**Long-Running Workflow**
A long-running workflow is a workflow whose execution spans many steps over an extended period — from many minutes to days of active work — and which therefore needs batching, context renewal, persisted progress, budget and time limits, and progress reporting to remain reliable and affordable.
:::

:::insight
**Why This Matters**
Agents are being given longer and longer tasks. Without structure, long runs drift from their goal as context grows, fail late and lose everything, or overspend without anyone noticing. Structure turns a fragile marathon into a series of safe, checkable steps.
:::

![Figure 6.1 — A long job processed in batches, each starting with a fresh context and ending with a checkpoint and progress notes, under budget and deadline guards.](/agentic_workflows_langgraph_images/image_18.png)

**Figure 6.1** — A long job processed in batches, each starting with a fresh context and ending with a checkpoint and progress notes, under budget and deadline guards.

:::scenario
**Example — Reconciling 500 Supplier Records**
A finance team asks an agent to reconcile 500 supplier records against the quarter's bank statements. The first design ran one agent loop over all the records; by record 120 the context was full and quality fell. The redesigned workflow in the diagram processes 25 records per batch. Each batch starts with a fresh context containing only the goal, the reconciliation rules and a short progress note, then saves its results and a checkpoint and updates the note. When a network outage interrupted the run at record 330, it resumed with batch 14 once the network was back, and the full job finished in under three hours.
:::

## 6.1 Batching the Work

**💻 A Batch Loop with Progress in State**

\`\`\`python
import operator
from typing import Annotated, TypedDict

BATCH = 25

class ReconState(TypedDict):
    record_ids: list[str]
    cursor: int
    results: Annotated[list, operator.add]
    notes: str
    spend_inr: float

def process_batch(state: ReconState):
    batch = state["record_ids"][state["cursor"]: state["cursor"] + BATCH]
    out, cost = reconcile(batch, rules=RULES, notes=state["notes"])   # fresh context
    return {"results": out, "cursor": state["cursor"] + len(batch),
            "notes": update_notes(state["notes"], out),
            "spend_inr": state["spend_inr"] + cost}

def more_work(state: ReconState) -> str:
    if state["spend_inr"] > 2000:
        return "report_budget_stop"
    return "process_batch" if state["cursor"] < len(state["record_ids"]) else "summarise"
\`\`\`

:::note
**Note to Remember**
A loop over many batches counts every pass as a step. Set \`recursion_limit\` high enough for the largest expected job — and rely on the budget and cursor checks, not the recursion limit, as the real stopping conditions.
:::

## 6.2 Keeping Context Fresh

- Start each batch or phase with a new context built from state, not from the whole history.
- Carry forward a short progress note: what is done, decisions made, open issues.
- Keep full results in state or storage; pass summaries to the model.
- Restate the goal and the rules in every batch so they are never pushed out.

## 6.3 Guards and Monitoring

| Guard | Protects against | Example |
|---|---|---|
| Budget | Runaway cost | Stop at ₹2,000 of model spend |
| Deadline | Work finishing too late to be useful | Stop and report at 06:00 |
| Heartbeat | Silent hangs | Alert if there is no progress for 10 minutes |
| Error rate | Systematic failure | Pause if more than 10% of a batch fails |
| Sample review | Quality drift | A person checks 5 random results per batch |

## 6.4 Telling Users What Is Happening

- Stream progress updates: batch number, records done, issues found.
- Provide a status endpoint based on the latest checkpoint.
- Report partial results when a guard stops the run, together with what remains.
- Estimate completion from measured batch times, not guesses.

:::mistake
**Common Pitfall**
Running one continuous agent loop for a very long task. Context fills up, early instructions lose influence, and a failure late in the run is expensive. Break the task into batches or phases with explicit handovers.
:::

:::insight
**Real-World Case Study — Measuring How Long Agents Can Work**
In March 2025, the research organisation METR published a study measuring AI agents by the length of the tasks they could complete, calibrated by how long the same tasks took skilled humans. It found that the length of task that leading models could complete with 50% reliability had been doubling roughly every seven months over the previous six years. It also found that models were far more reliable on short tasks than on long ones. As agents are handed longer tasks, the structures in this topic — batching, fresh context, checkpoints and guards — are what turn partial capability into dependable results.
:::

## Common Misconceptions

**✗ Misconception:** Bigger context windows remove the need for batching.
**✓ Reality:** Quality still degrades in very long contexts; batching keeps each step focused.
**✗ Misconception:** Long runs only need a step limit.
**✓ Reality:** They need budget, deadline, heartbeat and quality checks.
**✗ Misconception:** Users only need the final result.
**✓ Reality:** Progress updates and partial results build trust and allow early correction.

## Topic Summary

- Long-running workflows need structure: batches, fresh context and checkpoints.
- Carry progress in state and in a short note, not in a growing conversation.
- Guard budget, deadline, heartbeat, error rate and quality.
- Stream progress and report partial results when a guard stops the run.
- Very long single loops are fragile; hand over explicitly between batches.`,

19: `# TOPIC 7: Complex State Management

In large systems, state is no longer one flat object. A parent graph coordinates subgraphs that keep their own private state; some information must persist across threads; and actions spread across several systems must be undone together if a later step fails. Complex state management brings these pieces together.
This topic covers nested state and mapping between graphs, combining thread state with a cross-thread store, compensation for multi-step actions, and concurrency on shared threads. It ends with a synthesis of the course.

:::definition
**Complex State Management**
Complex state management is the design of state across multiple levels and lifetimes — parent and subgraph schemas with explicit mappings, thread-scoped checkpoints alongside cross-thread stores, compensation records for multi-system actions, and controls for concurrent access — so that large workflows remain consistent, recoverable and understandable.
:::

:::insight
**Why This Matters**
As graphs grow, state errors multiply: subgraphs overwrite each other's data, facts needed across conversations are lost, and a failure halfway through a multi-system action leaves stock reserved and money taken for an order that will never ship. Deliberate state design prevents these failures.
:::

![Figure 7.1 — Subgraphs keep private state and exchange mapped fields with the parent; a store holds cross-thread data; a saga compensates earlier actions in reverse when a later step fails.](/agentic_workflows_langgraph_images/image_19.png)

**Figure 7.1** — Subgraphs keep private state and exchange mapped fields with the parent; a store holds cross-thread data; a saga compensates earlier actions in reverse when a later step fails.

:::scenario
**Example — An Order That Had to Be Unwound**
A ShopKart order passed through the flow in the diagram: stock reserved, card charged, courier booked. Updating the ERP then failed permanently because the product had been discontinued minutes earlier. The record of completed actions in state showed three steps done, so the workflow ran their compensations in reverse: it cancelled the courier booking, refunded the card and released the stock. The customer received an apology with a discount code, and no one had to repair records by hand.
:::

## 7.1 Nested State and Mapping

| Level | Holds | Visible to |
|---|---|---|
| Parent state | Order ID, customer, overall status, results | Parent nodes; mapped into subgraphs |
| Subgraph state | Private working data (tokens, quotes, retry counts) | That subgraph only |
| Mapped fields | Inputs passed in, results passed out | Both, through explicit code |

**💻 Explicit Mapping into a Subgraph**

\`\`\`python
def run_payment(state: OrderState):
    out = payment_graph.invoke({
        "order_id": state["order_id"],
        "amount": state["amount"],
    })                                             # private keys stay inside
    return {"payment_ref": out["payment_ref"],
            "completed": [("charge_card", out["payment_ref"])]}
\`\`\`

## 7.2 Thread State and the Store

Checkpoints hold state for one thread. Information that must be shared across threads — a customer's preferences, a supplier's verified details, organisation-wide settings — belongs in a store, which nodes can read and write under namespaces such as a customer ID.

**💻 Using a Store from a Node**

\`\`\`python
from langgraph.runtime import Runtime

def load_preferences(state: OrderState, runtime: Runtime[Ctx]):
    item = runtime.store.get(("customers", state["customer_id"]), "preferences")
    prefs = item.value if item else {}
    return {"delivery_pref": prefs.get("delivery", "standard")}

graph = builder.compile(checkpointer=checkpointer, store=store)
\`\`\`

## 7.3 Compensation: Undoing Multi-Step Actions

- Record each completed external action, and how to undo it, in state as it happens.
- On a permanent failure, run the compensations in reverse order.
- Make compensations idempotent; they may also be retried.
- Some actions cannot be undone (a sent email); follow them with a corrective action instead.
- Place irreversible actions as late in the flow as possible.

**💻 A Compensation Node**

\`\`\`python
UNDO = {"reserve_stock": inventory.release,
        "charge_card": payments.refund,
        "book_courier": courier.cancel}

def compensate(state: OrderState):
    for action, ref in reversed(state["completed"]):
        UNDO[action](ref, idempotency_key=f"undo-{action}-{ref}")
    return {"status": "cancelled", "compensated": True}
\`\`\`

## 7.4 Concurrency on Shared Threads

| Situation | Risk | Control |
|---|---|---|
| A user sends a new message while a run is active | Two runs update one thread | Reject, queue or interrupt the active run |
| Two workers resume the same thread | Duplicate steps | One active run per thread, enforced by the orchestration layer |
| Parallel branches write the same key | Conflicting updates | Reducers for every shared key |
| An administrator edits state during a run | The edit is overwritten | Pause the run before editing |

:::note
**Note to Remember**
LangGraph's hosted server lets you choose what happens when a new run arrives on a thread that is already busy — reject it, queue it, interrupt the current run or roll it back. In self-hosted deployments, the application must enforce one active run per thread itself.
:::

## 7.5 Course Synthesis

This course has moved from a single loop to large, durable systems. The same few ideas recur at every level: make the path explicit in a graph; keep state small, typed and merged through reducers; save progress at every step; pause deliberately where people or systems must act; make side effects idempotent and recorded; and bound every loop, fan-out and run with limits set in code.

| Level | Core question | Key tools |
|---|---|---|
| Basic | How do loops, workflows and graphs fit together? | Nodes, edges, state, reducers, compile and invoke |
| Intermediate | How do we route, branch, parallelise, save progress and involve people? | Conditional edges, \`Send\`, schemas, checkpointers, \`interrupt()\` |
| Advanced | How do we run large workflows reliably for days? | Subgraphs, \`Command\`, durability modes, batching, stores, compensation |

:::mistake
**Common Pitfall**
Treating the graph as the whole system. Monitoring, recovery jobs, status dashboards and data retention sit around the graph and need as much design as the nodes themselves.
:::

:::insight
**Real-World Case Study — Sagas**
In 1987, Hector Garcia-Molina and Kenneth Salem of Princeton University published 'Sagas' at the ACM SIGMOD conference. They addressed long-lived transactions that would block a database for too long if run as a single unit, proposing instead to split them into a sequence of smaller transactions, each paired with a compensating transaction. If a later step failed, the compensations for the completed steps would run in reverse order, restoring consistency without holding locks throughout. The saga pattern is now widely used in microservices and applies directly to agent workflows whose actions span payment, inventory and logistics systems.
:::

## Common Misconceptions

**✗ Misconception:** All state should live in the parent graph.
**✓ Reality:** Private subgraph state keeps parts independent; share only mapped fields.
**✗ Misconception:** A failed workflow can simply be retried from the start.
**✓ Reality:** Completed external actions must be compensated or made idempotent.
**✗ Misconception:** Concurrency is only a problem at high scale.
**✓ Reality:** A single user double-clicking can start two runs on one thread.

## Topic Summary

- Subgraphs keep private state and exchange only mapped fields with the parent.
- Checkpoints hold per-thread state; a store holds cross-thread data.
- Record completed actions and compensate them in reverse when a later step fails.
- Enforce one active run per thread and reducers for shared keys.
- Across the course: explicit paths, small state, saved progress, deliberate pauses, idempotent actions, limits in code.`,
}

export default agenticWorkflowsLanggraphContent
