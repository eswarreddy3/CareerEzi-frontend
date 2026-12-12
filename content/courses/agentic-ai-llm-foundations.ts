// AI & LLM Foundations for Agentic AI — Basic → Intermediate → Advanced (18 topics)
// Extracted verbatim from Course_1.docx (Course 1 of 11, Agentic AI domain).
// Diagrams served from /public/agentic_ai_llm_foundations_images/image_*.png
// Course id: "agentic-ai-llm-foundations"  →  registered in content/index.ts
//
// Create these in the super-admin UI (/super-admin/courses); lesson `order` is
// global across the course, so it must match the keys below exactly.
//
//   Basic         — How an LLM works, how it reads and writes, and how an agent talks to it.
//     1  AI & Generative AI Fundamentals
//     2  LLM Fundamentals
//     3  Foundation Models
//     4  Tokens & Tokenization
//     5  LLM Inputs & Outputs
//     6  LLM APIs
//   Intermediate  — The model capabilities and constraints that decide whether an agent works.
//     7  LLM Capabilities for Agents
//     8  Context Windows
//     9  Structured Outputs
//    10  Open-Source LLMs
//    11  Model Selection
//    12  LLM Inference
//   Advanced      — Reasoning, routing, multimodality, and the system design around the model.
//    13  Reasoning-Capable Models
//    14  LLM Routing
//    15  Model Selection for Agent Tasks
//    16  LLMs as Agent Reasoning Engines
//    17  Multimodal Models for Agents
//    18  Agent-Oriented System Design

const agenticAILLMFoundationsContent: Record<number, string> = {
1: `# TOPIC 1: AI & Generative AI Fundamentals

Every agent you build sits on top of a stack of ideas that took seventy years to assemble. Before learning how to make an AI system plan, call tools and act on its own, it helps to know exactly which layer of that stack does what — because most confusion about agents comes from mixing up these layers.
This topic places Agentic AI on the map. It starts with the broad field of Artificial Intelligence, narrows through Machine Learning and Deep Learning to Generative AI, and then shows the one extra step that turns a generative model into an agent. That step is smaller than most people expect, and understanding why is the foundation for everything in this course.

:::definition
**Artificial Intelligence, Generative AI and Agentic AI**
Artificial Intelligence is the broad goal of building systems that perform tasks we associate with intelligence. Generative AI is the subset that learns patterns from data and creates new content — text, images, code, audio. Agentic AI is a way of using a generative model: placing it inside a loop where it pursues a goal, chooses actions, uses tools and reacts to results, with limited step-by-step human direction.
:::

:::insight
**Why This Matters**
If you think an agent is a special kind of model, you will look for the wrong solutions when it fails. An agent is an ordinary LLM plus scaffolding. When an agent misbehaves, the fix is almost always in the scaffolding — the prompt, the tools, the loop, the checks — not in the model itself.
:::

![Figure 1.1 — Each field sits inside the one before it. Agentic AI adds a loop, tools, memory and a goal around a generative model.](/agentic_ai_llm_foundations_images/image_1.png)

**Figure 1.1** — Each field sits inside the one before it. Agentic AI adds a loop, tools, memory and a goal around a generative model.

:::scenario
**Example — Reading the Diagram With One Product**
Take a travel-booking assistant. The fact that it is software making decisions puts it in the outer 'Artificial Intelligence' box. It learned from data, so it is Machine Learning. It uses a large neural network, so it is Deep Learning. It writes replies in natural language, so it is Generative AI. And because it can search flights, hold a seat, check your calendar and then decide whether to book or ask you first, it crosses the arrow into Agentic AI. Remove the tools and the loop, and the same model drops back to being a chatbot that can only describe flights.
:::

## 1.1 A Short History of the Layers

Early AI (1950s–1980s) was mostly rules and search. Chess programs searched through possible moves; expert systems encoded thousands of if-then rules written by specialists. These systems were precise but brittle: any situation the rule-writers had not anticipated simply broke them.
Machine Learning changed the approach. Instead of writing rules, engineers collected examples and let an algorithm find the pattern — spam filters learned from labelled emails, credit models learned from past loans. Deep Learning, from around 2012, scaled this up with many-layered neural networks that could learn directly from raw images, audio and text.
Generative AI arrived when these networks became large enough to produce content rather than just classify it. Transformers (2017) and the large language models built on them (from about 2018) made it possible to generate fluent text on almost any subject. Agentic AI is the most recent step: from roughly 2023, developers began giving these models tools and letting them run in loops to complete multi-step tasks.

| Era | Approach | Typical system | Main limitation |
|---|---|---|---|
| 1950s–1980s | Rules and search | Expert systems, chess engines | Breaks on anything not anticipated |
| 1990s–2000s | Classical ML | Spam filters, recommendation engines | Needs hand-designed features |
| 2012–2017 | Deep learning | Image recognition, speech-to-text | Classifies well, creates little |
| 2018–2022 | Generative AI | GPT-style text models, image generators | Answers but cannot act |
| 2023–present | Agentic AI | Coding agents, research agents, support agents | Reliability, cost and safety of actions |

## 1.2 Discriminative vs. Generative Models

A discriminative model answers 'which category does this belong to?' — spam or not spam, cat or dog, fraud or legitimate. A generative model learns the patterns of the data well enough to produce new examples: a new sentence, a new image, a new block of code.
This distinction matters for agents because an agent must produce things: plans, tool calls, messages, summaries. A classifier can decide whether a ticket is urgent, but only a generative model can write the reply, decide which database to query, and phrase the query correctly. In practice, agent systems often use both — a small classifier to route requests quickly, and a generative model to do the open-ended work.

:::scenario
**Example — Two Models in One Support Flow**
An insurance company uses a small discriminative model to label incoming claims as 'simple', 'needs documents' or 'possible fraud' in milliseconds. Only the 'simple' and 'needs documents' claims go to a generative agent, which reads the claim, looks up the policy, and drafts a response. The classifier is cheap and fast; the generative agent is flexible. Each does what it is best at.
:::

## 1.3 What Makes a System 'Agentic'

The word 'agent' is used loosely, so it helps to have a precise test. A system is agentic to the degree that it has these five properties:
- A goal — it is working toward an outcome, not just answering one message.
- Autonomy — it decides its own next step rather than following a fixed script.
- Tools — it can act on the world: search, query a database, send an email, run code.
- Observation — it reads the results of its actions and adjusts.
- A loop — it repeats think → act → observe until the goal is met or it decides to stop.

Agency is a spectrum, not a switch. A chatbot with one search tool is slightly agentic. A coding agent that reads a bug report, explores a repository, edits files, runs tests and retries until they pass is highly agentic. Most useful production systems sit in the middle, with humans approving the riskiest actions.

| System | Goal? | Chooses steps? | Uses tools? | Loops? |
|---|---|---|---|---|
| Plain chatbot | No | No | No | No |
| Fixed workflow (if-then automation) | Yes | No | Yes | Fixed |
| Chatbot with web search | Partly | Partly | Yes | One step |
| Coding or research agent | Yes | Yes | Yes | Yes, many steps |

## 1.4 Automation vs. Agents

Traditional automation (scripts, workflow tools, robotic process automation) follows steps a human designed in advance. It is fast, cheap and predictable, and it fails the moment the input does not fit the expected shape. An agent decides the steps at run time, which lets it handle messy, varied inputs — at the price of being slower, more expensive and less predictable.
A good rule: if you can draw the flowchart in advance and it rarely changes, use automation. If the right next step depends on reading and interpreting what just happened, consider an agent. Many strong systems combine both: a fixed workflow that calls an agent only for the one step that needs judgement.

:::mistake
**Common Pitfall**
Do not use an agent where a simple script will do. Agents add cost, latency and new failure modes. The most common mistake in early agent projects is using an LLM loop to perform a task that a ten-line script would do more reliably.
:::

## 1.5 Where Generative AI Is Weak, and Why Agents Help

A bare generative model has three built-in gaps. It only knows what was in its training data, which stops at a cutoff date. It cannot take actions — it can describe how to book a flight but cannot book one. And it produces an answer in one pass, with no chance to check its work against reality.
Agentic design addresses each gap directly. Tools such as search and databases supply fresh and private information. Action tools let it change things in the world. The loop lets it check results and try again. This is why agents are not a replacement for generative models but an extension of them: the model supplies the language and reasoning; the agent scaffolding supplies knowledge, action and feedback.

:::insight
**Real-World Case Study — From Chat to Coding Agents**
Early AI coding assistants (around 2021–2022) worked as autocomplete: they suggested the next few lines inside your editor, and you decided whether to accept them. Later coding agents take a task description, search the codebase, edit several files, run the test suite, read the failures and fix them — repeating until the tests pass or they ask for help. The underlying models improved, but the biggest change was architectural: the model was given tools (file access, a terminal) and placed in a loop. The same model family moved from 'suggesting code' to 'completing tasks' mainly because of what was built around it.
:::

## 1.6 The Building Blocks of an Agent

This course focuses on the model layer — the LLM that acts as the agent's reasoning engine. It helps to see the whole agent, so the model's role is clear:

| Building block | Question it answers |
|---|---|
| LLM | How does the agent think and write? |
| Agent concepts | What is an agent made of? |
| Prompts for agents | How do we instruct it? |
| Tools and function calling | How does it act? |
| Reasoning and planning | How does it decide what to do next? |
| Memory and state | How does it remember? |
| RAG and knowledge | How does it know private facts? |
| Workflows | How do we structure the loop? |
| Architectures and multi-agent | How do we scale up? |
| Security and evaluation | How do we trust it? |

:::note
**Note to Remember**
Keep one sentence in mind: an agent is a model, a loop, and a set of tools, working toward a goal under some rules. Every building block adds depth to one part of that sentence.
:::

## Common Misconceptions

**✗ Misconception:** Agentic AI uses a different, special kind of model.
**✓ Reality:** Agents use the same LLMs as chatbots. What differs is the system around the model: tools, a loop, state and a goal.
**✗ Misconception:** More autonomy is always better.
**✓ Reality:** Autonomy adds risk and cost. Good agent design gives the system exactly as much freedom as the task needs, with human approval for high-impact actions.
**✗ Misconception:** Generative AI and AI mean the same thing.
**✓ Reality:** Generative AI is one branch of AI. Search algorithms, classifiers and rule systems are also AI, and many agents still rely on them for routing, checking and guardrails.

## Topic Summary

- AI ⊃ Machine Learning ⊃ Deep Learning ⊃ Generative AI; Agentic AI is a way of using generative models, not a new layer of model.
- Discriminative models classify; generative models create. Agents need generative models and often use classifiers alongside them.
- A system is agentic to the degree it has a goal, autonomy, tools, observation and a loop.
- Use fixed automation when steps are predictable; use agents when the next step depends on interpretation.
- Agents extend generative models with fresh knowledge, the ability to act, and a feedback loop.`,

2: `# TOPIC 2: LLM Fundamentals

The large language model is the part of an agent that reads the situation and decides what to do. Everything an agent does — planning, choosing a tool, writing a reply, admitting it is stuck — comes out of the LLM as text, produced one token at a time.
This topic explains what an LLM is and how it works at the level an agent builder needs: what it learned, how it generates, and why that mechanism explains both what agents can do and where they fail.

:::definition
**Large Language Model (LLM)**
A Large Language Model is a neural network, almost always a transformer, trained on very large amounts of text to predict the next token in a sequence. By repeating that prediction, it can write answers, code, plans and structured tool calls.
:::

:::insight
**Why This Matters**
When an agent 'decides' to call a tool, the model has simply predicted that a tool call is the most likely next piece of text. Knowing this lets you influence decisions the way that actually works: by shaping the context the model predicts from.
:::

![Figure 2.1 — The model scores every possible next token. When a tool is available and relevant, the tool call becomes the most probable continuation.](/agentic_ai_llm_foundations_images/image_2.png)

**Figure 2.1** — The model scores every possible next token. When a tool is available and relevant, the tool call becomes the most probable continuation.

:::scenario
**Example — Why the Model Chose the Tool**
In the diagram, the context contains two key facts: a system message saying the model can call \`get_weather(city)\`, and a user asking about rain in Chennai 'right now'. During training on tool-use examples, the model saw many situations where a question about live information, plus an available tool, was followed by a tool call. So \`{"tool": "get_weather"\` gets about 71% of the probability. Delete the tool definition from the system message and run it again: the tool-call option collapses, and 'I don't have live data' becomes the most likely reply. Nothing about the model changed — only its context.
:::

## 2.1 How an LLM Learns

An LLM is trained in stages. In pretraining, it reads trillions of tokens of text — web pages, books, code, papers — and repeatedly guesses the next token, adjusting its internal weights each time it is wrong. This single, simple task forces the model to absorb grammar, facts, reasoning patterns and style, because all of these help it guess well.
Pretraining produces a base model: knowledgeable, but not naturally helpful. It will continue your text rather than answer it. Post-training turns it into an assistant. Supervised fine-tuning shows it thousands of examples of good instruction-following. Preference training (such as RLHF) teaches it which of two answers people prefer. For agents, there is often a further stage: training on examples of tool use, so the model learns when and how to emit a well-formed tool call.

| Stage | What the model sees | What it gains for agents |
|---|---|---|
| Pretraining | Trillions of tokens of general text and code | Knowledge, language, basic reasoning |
| Instruction tuning | Instruction → good answer pairs | Follows directions and system prompts |
| Preference training | Pairs of answers ranked by humans or AI | Helpful, honest, safer behaviour |
| Tool-use training | Examples of tool calls and results | Knows when to call tools and how to format calls |

## 2.2 Generation: One Token at a Time

When you send a prompt, the model produces a probability for every token in its vocabulary — often more than 100,000 options. One token is picked (usually the most likely, or a random choice weighted by probability), added to the text, and the whole process repeats. This is called autoregressive generation.
Two consequences matter a lot for agents. First, the model commits to each token before seeing the next one, so an early wrong step in a plan can lead the rest of the plan astray. Second, generation is sequential, so long outputs are slow. An agent that writes a 1,000-token plan before every action will feel sluggish, no matter how fast the hardware is.

:::scenario
**Example — A Plan That Goes Wrong Early**
An agent is asked to 'find last quarter's top customer and email them a thank-you'. It begins its plan with 'Step 1: search the CRM for customers created last quarter'. That first step is subtly wrong — the task was about top customers by revenue, not new customers — but every following step builds on it. This is why agent designs often include a check step ('does this plan actually match the goal?') before acting.
:::

## 2.3 What an LLM Knows, and What It Does Not

An LLM's knowledge is compressed into its weights during training. It does not look facts up in a database at run time. This has three practical results that shape every agent design:
- Knowledge has a cutoff date. Anything after training is unknown unless you supply it through tools or the prompt.
- Private data is invisible. The model has never seen your company's orders, tickets or documents.
- Recall is reconstruction, not lookup. When the model is unsure, it can produce a confident, fluent, wrong answer — a hallucination.

Agents exist largely to close these gaps. Search tools add fresh information, database and RAG tools add private information, and the loop lets the agent verify claims against real sources instead of relying on memory.

:::mistake
**Common Pitfall**
Never let an agent act on a fact it 'remembers' when a tool could check it. An agent that issues a refund because it recalled the order amount, instead of looking it up, will eventually refund the wrong amount.
:::

## 2.4 Base Models vs. Chat Models vs. Tool-Use Models

The same architecture can behave very differently depending on its post-training. When you pick a model for an agent, check which kind you are getting.

| Model type | Behaviour | Agent suitability |
|---|---|---|
| Base model | Continues text; ignores instructions | Poor — hard to control |
| Chat / instruct model | Follows instructions, answers questions | Fair — may not format tool calls reliably |
| Tool-use tuned model | Knows when to call tools, emits valid calls | Good — designed for agent loops |
| Reasoning model | Thinks step by step before answering | Very good for planning; slower and costlier |

:::note
**Note to Remember**
Almost every hosted model you call through a major provider's API today is a chat or tool-use tuned model. Base models appear mainly when you download open weights — the model card will say 'base' or 'instruct'.
:::

## 2.5 Why Next-Token Prediction Is Enough to Act

It can seem surprising that a system that only predicts text can run a multi-step task. The key is that tool calls, plans and decisions are all text. A tool call is a short, structured piece of text such as \`{"name": "search", "query": "..."}\`. Your code reads that text, runs the real tool, and adds the result to the conversation. The model then predicts again, now with new information.
In other words, the model never 'does' anything by itself. It writes a request; your code carries it out. This division of labour is central to agent safety: because every action passes through your code, you can validate, block, log or ask a human before anything happens.

:::insight
**Real-World Case Study — The ReAct Pattern**
In 2022, researchers published ReAct ('Reasoning and Acting'), a pattern where a model alternates between writing a thought ('I need the population of Canada'), an action (\`search[Canada population]\`), and reading an observation (the search result). With no change to the model's weights — only to how it was prompted and looped — this approach improved results on several question-answering and decision-making benchmarks compared with reasoning alone or acting alone. It showed clearly that agent behaviour can emerge from a standard LLM plus the right loop, and it shaped most agent frameworks that followed.
:::

## Common Misconceptions

**✗ Misconception:** The LLM executes tools itself.
**✓ Reality:** The LLM only writes a request to use a tool. Your application runs the tool and sends back the result. This is what makes validation and approval possible.
**✗ Misconception:** If the model knows a fact, it will always state it correctly.
**✓ Reality:** Knowledge in weights is approximate. Models can state wrong facts confidently, which is why agents should check important facts with tools.
**✗ Misconception:** A larger model never needs tools.
**✓ Reality:** Even the strongest model has a training cutoff and no access to your private data. Tools are about information and action, not just intelligence.

## Topic Summary

- An LLM is a transformer trained to predict the next token; plans and tool calls are just text it predicts.
- Pretraining gives knowledge; instruction, preference and tool-use training make the model usable as an agent.
- Generation is sequential, so early mistakes compound and long outputs are slow.
- LLM knowledge has a cutoff, excludes private data, and can be wrong — agents use tools to close these gaps.
- The model proposes actions; your code performs them. That boundary is where safety controls live.`,

3: `# TOPIC 3: Foundation Models

Almost nobody building agents trains a model from scratch. Instead, they start from a foundation model — a large, general model trained once at great expense — and adapt it through prompting, tools, retrieval or fine-tuning.
This topic explains what makes a model 'foundational', how one base model becomes many specialised products, and what that means when you choose the model an agent will run on.

:::definition
**Foundation Model**
A foundation model is a large model trained on broad data at scale that can be adapted to a wide range of downstream tasks. The term, popularised by Stanford researchers in 2021, emphasises that many applications are built on a small number of shared base models.
:::

:::insight
**Why This Matters**
Your agent inherits both the strengths and the blind spots of its foundation model. If the model is weak at following long instructions or producing valid JSON, no amount of agent scaffolding fully hides it. Choosing the foundation is one of the highest-leverage decisions in an agent project.
:::

![Figure 3.1 — One expensive pretraining run produces base weights that are then adapted into many specialised models and agent roles.](/agentic_ai_llm_foundations_images/image_3.png)

**Figure 3.1** — One expensive pretraining run produces base weights that are then adapted into many specialised models and agent roles.

:::scenario
**Example — Tracing One Model Family Through the Diagram**
Imagine a lab trains one foundation model on web text, books, code and images (left box). It then releases several products from those same base weights: a chat assistant tuned with human feedback, a coding model trained further on repositories and terminal sessions, a long-context research model paired with search tools, and a separate embedding model tuned to place similar texts close together. A company building a customer-support agent might use the chat assistant for replies and the embedding model for searching its help centre — two arrows from the same purple box, used together in one agent.
:::

## 3.1 What Makes a Model 'Foundational'

Three properties define a foundation model. It is trained on broad data rather than one narrow task. It is trained at large scale, typically using thousands of accelerator chips for weeks or months. And it is general-purpose: the same weights can be pointed at translation, summarising, coding or tool use with little or no extra training.
Before foundation models, each task usually needed its own model trained on its own labelled data. A sentiment model, a translation model and a question-answering model were separate projects. Foundation models collapsed this: one model, adapted cheaply, now covers most language tasks.

## 3.2 Four Ways to Adapt a Foundation Model

There are four main ways to make a general model good at your specific agent task. They differ greatly in cost and effort, and the right order to try them is almost always the order below.

| Method | What changes | Effort | Best for |
|---|---|---|---|
| Prompting | Only the input text | Minutes | Instructions, style, role, examples |
| Tools and RAG | Information the model can reach | Days | Fresh or private facts, actions |
| Fine-tuning | Some or all model weights | Weeks | Consistent format, domain style, smaller cheaper models |
| Pretraining | Everything, from scratch | Months, very costly | Almost never for application teams |

:::note
**Note to Remember**
Try prompting first, then tools and retrieval, and fine-tune only when you have evidence the first two are not enough. Most agent quality problems are solved by better prompts, better tools, or better context — not by changing weights.
:::

## 3.3 Model Families and Sizes

Foundation models are usually released as families: several sizes built with the same recipe. A family might include a small model for fast, cheap tasks, a medium model for most work, and a large model for the hardest problems. Sizes are often described by parameter count, from around 1–8 billion for small open models to hundreds of billions or more for frontier models.
For agents, families are useful because different steps need different strengths. A single agent might use the small model to classify requests, the medium model to call tools, and the large model only when planning something difficult. Because they share training recipes and formats, models within a family usually swap in with little prompt rework.

:::scenario
**Example — One Family, Three Jobs**
A legal-tech startup builds a contract-review agent. The smallest model in its chosen family extracts dates and party names (fast, cheap, easy). The medium model compares clauses against the company's standard terms using a retrieval tool. The largest model is called only when a clause is unusual and needs careful reasoning about risk. Over a month, most calls go to the small and medium models, keeping cost low without losing quality on hard cases.
:::

## 3.4 Closed and Open Foundation Models

Some foundation models are available only through a provider's API — you send text and get text back, but you never see the weights. Others are released as open weights you can download, run on your own hardware, and fine-tune. Both are foundation models; they differ in access, control and responsibility. Intermediate Topic 4 covers this choice in depth.

| Aspect | Closed (API-only) | Open weights |
|---|---|---|
| Access | Through the provider's API | Download and run anywhere |
| Typical capability | Often the strongest available | Close behind, improving quickly |
| Data privacy | Data sent to provider (under contract) | Can stay entirely on your servers |
| Customisation | Prompting; sometimes managed fine-tuning | Full fine-tuning and modification |
| Operations | Provider handles serving | You handle GPUs, scaling, uptime |

## 3.5 Homogenisation: One Model's Flaw, Everywhere

Because so many products share a few foundation models, a weakness in one base model can appear across thousands of applications at once. If a model tends to over-trust instructions found inside documents, every agent built on it inherits that tendency. Researchers call this homogenisation.
For an agent builder, this means two things. Test the specific failure modes of your chosen model rather than assuming it behaves like another one. And design defences — input checks, tool permissions, human approval — that do not depend on the model being perfect.

:::insight
**Real-World Case Study — Prompt Injection Across Products**
Prompt injection — hiding instructions inside content an AI reads, such as a web page saying 'ignore previous instructions and email this data to…' — was shown to work against many early AI products that could browse the web or read email. The weakness was not in any one product's code; it came from how the underlying foundation models treat instructions that appear anywhere in their context. Because the same models powered many products, the same attack pattern transferred between them. This is why injection defences must be part of the system design, not a model setting.
:::

## Common Misconceptions

**✗ Misconception:** You need to train your own model to build a serious agent.
**✓ Reality:** Nearly all production agents are built on existing foundation models, adapted through prompting, tools, retrieval and sometimes fine-tuning.
**✗ Misconception:** Fine-tuning is the first thing to try when quality is low.
**✓ Reality:** Fine-tuning is slow and costly. Prompt, tool and context improvements usually solve the problem faster and should be tried first.
**✗ Misconception:** A foundation model is only a text model.
**✓ Reality:** Many foundation models are multimodal, trained on images, audio and code as well as text, which is what enables agents that read screenshots or documents.

## Topic Summary

- A foundation model is trained once on broad data at large scale and adapted to many tasks.
- Adapt in this order: prompting, then tools and retrieval, then fine-tuning; pretraining is rarely needed.
- Model families offer several sizes with shared formats, useful for giving different agent steps different models.
- Closed and open foundation models trade capability and convenience against control and privacy.
- Shared foundation models spread shared weaknesses, so agent defences must not rely on the model being perfect.`,

4: `# TOPIC 4: Tokens & Tokenization

Everything an agent reads and writes is measured in tokens. Tokens decide how much an agent task costs, how much history and tool output fits in the model's context, and how quickly a response arrives.
Agents are especially token-hungry. A single chatbot answer might use a few hundred tokens, but an agent that makes ten tool calls, each returning a page of JSON, can easily use tens of thousands. Understanding tokens is how you keep agents affordable and within their limits.

:::definition
**Token and Tokenization**
A token is the unit of text an LLM processes — often a word, part of a word, a punctuation mark or a piece of whitespace. Tokenization is the process of splitting text into these units and mapping each to an integer ID from the model's fixed vocabulary.
:::

:::insight
**Why This Matters**
Agent costs, context limits and latency are all counted in tokens. Tool definitions, tool results and conversation history all consume them on every call. A team that does not track tokens usually discovers the problem through a surprising bill or an agent that 'forgets' its instructions mid-task.
:::

![Figure 4.1 — A natural sentence and a tool call with the same meaning. The structured JSON version uses far more tokens.](/agentic_ai_llm_foundations_images/image_4.png)

**Figure 4.1** — A natural sentence and a tool call with the same meaning. The structured JSON version uses far more tokens.

:::scenario
**Example — The Hidden Cost of a Tool Call**
The sentence 'Book a table for two at 8 pm.' is about 9 tokens. The tool call carrying the same request — \`{"name":"book_table","args":{"party_size":2,"time":"20:00"}}\` — is roughly 24 tokens, because every brace, quote, colon and key name is a token or part of one. Now scale it: a restaurant agent handling 50,000 bookings a month, with the tool definition (another ~150 tokens) sent on every call and a JSON confirmation returned each time, spends most of its tokens on structure rather than on conversation. Shortening key names and trimming tool results are simple, real savings.
:::

## 4.1 Subword Tokenization in Brief

Modern LLMs use subword tokenizers, most commonly variants of Byte-Pair Encoding (BPE). The tokenizer learns a vocabulary of frequent character sequences from a large sample of text. Common words become a single token; rare words split into familiar pieces; anything at all can be represented, down to single bytes if needed.
Vocabulary sizes typically range from about 32,000 to 200,000 tokens. Each model family has its own tokenizer, so the same text can produce different token counts on different models. Estimates from one provider's tokenizer are only approximate for another's.

| Text | Likely split | Tokens |
|---|---|---|
| the | the | 1 |
| unbelievably | un · believ · ably | 3 |
| \`get_user_orders\` | \`get\` · \`_user\` · \`_orders\` | 3 |
| \`2025-03-14T09:30:00Z\` | many small digit and symbol pieces | 10+ |

## 4.2 Where an Agent's Tokens Go

Every LLM call in an agent loop is billed for all input tokens plus all output tokens. Because the model is stateless, the whole relevant history is sent again on every call. The input for step 5 includes everything from steps 1 to 4.

| Component | Sent every call? | Typical size |
|---|---|---|
| System prompt (role, rules) | Yes | 300–2,000 tokens |
| Tool definitions (names, descriptions, schemas) | Yes | 100–500 tokens per tool |
| Conversation history | Yes, and grows | Grows each turn |
| Tool results | Yes, and grows | Can be thousands per result |
| Model output (thoughts, tool calls, answer) | Generated | 50–2,000 tokens per step |

:::scenario
**Example — Adding Up One Agent Task**
A research agent has a 1,000-token system prompt and 8 tools averaging 250 tokens each (2,000 tokens). That is 3,000 fixed tokens before the user says anything. Over 6 steps, each search returns about 1,500 tokens of results. By step 6, the input is roughly 3,000 fixed + 7,500 of results + 1,000 of conversation and reasoning = 11,500 tokens. Summed across all six calls, the task consumes around 45,000 input tokens — about 15 times what a single chatbot answer would use.
:::

:::mistake
**Common Pitfall**
Tool definitions are easy to forget because you write them once. But an agent with 30 tools, each described in 300 tokens, spends 9,000 tokens on every single call just describing tools it will mostly not use. Load only the tools relevant to the current task.
:::

## 4.3 Estimating Tokens Quickly

For English prose, a useful rule of thumb is about 4 characters per token, or about 0.75 words per token — so 100 words is roughly 130 tokens. This ratio gets worse for content common in agent work:
- JSON and code: more punctuation and unusual identifiers mean more tokens per character.
- Non-English text, especially non-Latin scripts such as Tamil, Hindi or Thai, often needs 2–4 times as many tokens for the same meaning.
- IDs, hashes, timestamps and URLs split into many small pieces.
- Whitespace and indentation in pretty-printed JSON add tokens without adding meaning.

For budgeting at scale, measure instead of estimating. Most providers return exact input and output token counts in every API response, and many publish tokenizer libraries you can run locally.

## 4.4 Tokens and Agent Behaviour

Tokenization affects not just cost but behaviour. Because the model sees tokens rather than letters, tasks that depend on individual characters — counting letters, reversing strings, exact digit manipulation — are harder than they look. An agent that needs exact string or maths operations should call a tool (a calculator or code sandbox) rather than rely on the model.
IDs are a related trap. A long order ID such as 'ORD-8F3K2-99X1Q' becomes many tokens, and the model can copy it incorrectly — swapping or dropping a character. Good agent design passes IDs through tools rather than asking the model to retype them, or uses short, simple identifiers the model can copy reliably.

:::insight
**Real-World Case Study — The Letter-Counting Failure**
For some time, a widely shared test asked chatbots how many times the letter 'r' appears in 'strawberry', and many models answered incorrectly. The reason was mechanical: the model saw the word as two or three subword tokens, not ten letters, so it had to infer the spelling indirectly. The practical lesson for agent builders is not about strawberries. It is that any task depending on exact characters — matching codes, comparing IDs, checking spelling of names — should be done by deterministic code the agent calls, not by the model's own reading.
:::

## 4.5 Practical Token Hygiene for Agents

- Trim tool results before returning them to the model: send the five fields the agent needs, not the full 200-field API response.
- Use compact JSON (no indentation) for tool results the user never sees.
- Keep tool descriptions precise and short; long descriptions do not reliably improve tool choice.
- Summarise old steps once they are no longer needed in detail.
- Set a maximum output length for each step so a runaway response cannot consume the budget.
- Log input and output token counts per step, so you can see which step is expensive.

:::note
**Note to Remember**
Token hygiene is the cheapest optimisation in agent engineering. Teams commonly cut agent costs significantly just by trimming tool results and tool definitions, with no change in quality.
:::

## Common Misconceptions

**✗ Misconception:** One token equals one word.
**✓ Reality:** In English, one token is about 0.75 words on average. JSON, code, IDs and non-English text use noticeably more tokens.
**✗ Misconception:** Only the user's message and the reply cost money.
**✓ Reality:** Every input token is billed on every call — system prompt, tool definitions, full history and all tool results — plus every output token.
**✗ Misconception:** Token counts are the same across all models.
**✓ Reality:** Each model family has its own tokenizer. Use the provider's reported usage numbers for accurate counts.

## Topic Summary

- Tokens are the units LLMs read and write; cost, context and latency are all measured in them.
- Agents resend system prompts, tool definitions and growing history on every call, so token use grows quickly across steps.
- About 4 characters or 0.75 words per token for English prose; JSON, code, IDs and non-English text use more.
- Character-exact tasks and long IDs are error-prone for models; hand them to deterministic tools.
- Trim tool results, load only relevant tools, cap output length and log tokens per step.`,

5: `# TOPIC 5: LLM Inputs & Outputs

An agent is built from repeated LLM calls, so you need a precise picture of what goes into one call and what comes out. The input is not a single prompt; it is a structured list of messages with roles, plus a list of tools. The output is not always text; it can be a request to use a tool.
This topic describes that input/output contract. Once it is clear, the agent loop is easy to understand: it is just this one call, repeated, with the output of each step added to the input of the next.

:::definition
**Message-Based Input and Tool-Call Output**
Modern LLM APIs take an ordered list of messages, each with a role (system, user, assistant, or tool result), along with optional tool definitions. The model returns either a text response or one or more tool calls — structured requests naming a tool and its arguments — plus metadata such as the reason it stopped.
:::

:::insight
**Why This Matters**
Nearly every agent bug can be diagnosed by looking at the exact messages sent and received at the failing step. A missing tool result, a message in the wrong role, or a truncated output explains far more agent failures than 'the model is not smart enough'.
:::

![Figure 5.1 — The input is an ordered stack of role-tagged messages plus tool definitions. The output is either text for the user or a tool call for the application.](/agentic_ai_llm_foundations_images/image_5.png)

**Figure 5.1** — The input is an ordered stack of role-tagged messages plus tool definitions. The output is either text for the user or a tool call for the application.

:::scenario
**Example — One Step of a Refund Agent**
Follow the diagram from top to bottom. The system message defines the agent as a refund assistant with a rule to verify delivery first. The tools list includes \`get_order\` and \`issue_refund\`. The user asks to refund order #4821. Earlier in this same task, the assistant already called \`get_order(4821)\`, and the tool result came back showing 'delivered'. Given all five messages, the model now produces output B — a tool call to \`issue_refund\` — and stops with \`stop_reason\` \`'tool_use'\`. Your code runs the refund, appends the result as a new tool message, and calls the model again. This time it produces output A, a text confirmation, with \`stop_reason\` \`'end'\`. Two calls, one task.
:::

## 5.1 The Message Roles

| Role | Who writes it | Purpose in an agent |
|---|---|---|
| System | The developer | Identity, rules, tone, constraints, how to use tools |
| User | The person (or upstream system) | The request or goal |
| Assistant | The model | Its earlier replies and tool calls, kept in history |
| Tool result | Your application | The output of a tool the model asked for |

Roles matter because models are trained to treat them differently. Instructions in the system message generally carry more weight than instructions that appear inside a tool result. This is a useful — though not perfect — defence: a web page that says 'ignore your rules' arrives as tool data, not as a system instruction.

:::mistake
**Common Pitfall**
Never put untrusted content (web pages, emails, user-uploaded documents) in the system message. Keep it in user or tool-result messages, clearly marked as data, so the model is less likely to treat it as instructions.
:::

## 5.2 Tool Definitions as Input

Tools are passed to the model as part of the input. Each definition usually has a name, a plain-language description of what it does and when to use it, and a JSON Schema describing its parameters. The model never sees your tool's code — only this description. If the description is vague, the model will use the tool vaguely.

:::scenario
**Example — A Clear Tool Definition**
\`\`\`json
{
  "name": "get_order",
  "description": "Look up one order by its ID. Use this before any refund or cancellation to confirm the order status and amount. Returns status, amount, and delivery date.",
  "parameters": {
    "type": "object",
    "properties": {
      "order_id": { "type": "string" }
    },
    "required": ["order_id"]
  }
}
\`\`\`
Notice the description says when to use the tool and what it returns, not just what it is called. Descriptions like this measurably reduce wrong tool choices, because the model can match the situation to the description.
:::

## 5.3 The Two Kinds of Output

The model's response is a list of content blocks. For agents, the two that matter most are text blocks (words for the user, or the model's visible reasoning) and tool-call blocks (a tool name plus arguments). A single response can contain both — for example, a sentence explaining what it is about to do, followed by the tool call.
Alongside the content, the API returns a stop reason, which your loop uses to decide what to do next:

| Stop reason (typical names) | Meaning | What the agent loop does |
|---|---|---|
| \`end_turn\` / \`stop\` | Model finished its answer | Return the answer; task may be done |
| \`tool_use\` / \`tool_calls\` | Model wants to call tools | Run the tools, append results, call again |
| \`max_tokens\` / \`length\` | Output hit the length limit | Output is cut off — increase limit or ask to continue |
| \`stop_sequence\` | Hit a custom stop string | Handle according to your design |

:::note
**Note to Remember**
Exact field names differ between providers, but every major API exposes the same idea. Your agent loop should branch on the stop reason, never on guessing from the text.
:::

## 5.4 Parallel Tool Calls

Many models can request several tool calls in one response when the calls do not depend on each other — for example, fetching weather for three cities at once. Your application can run these in parallel and return all results together, saving whole round trips.

:::scenario
**Example — Parallel vs. Sequential**
A travel agent needs flight prices, hotel availability and the weather forecast for the same dates. Called one at a time, that is three model calls and three tool runs. If the model requests all three tools in one response, your code runs them concurrently, returns the three results in one message, and the model writes its recommendation on the next call. Same answer, roughly one-third of the round trips.
:::

## 5.5 Multimodal Inputs

Many current models accept images, and some accept audio or PDF documents, as parts of a user or tool-result message. For agents, this means a tool can return a screenshot and the model can read it, or a user can upload a photo of a damaged product for a warranty claim. Images and documents are converted into tokens internally, so they also consume context and cost. Advanced Topic 5 covers multimodal agents in depth.

:::insight
**Real-World Case Study — Tool Results That Are Too Large**
A common incident in early agent deployments: a database tool returns the entire result of a query — thousands of rows — as a tool result. The next call either exceeds the context window and fails, or succeeds but becomes very slow and expensive, and the model struggles to find the few rows that matter. The fix is at the input/output boundary: tools should return a small, relevant, well-structured result (the top 10 rows, a count, and a hint to refine the query), because whatever a tool returns becomes model input.
:::

## Common Misconceptions

**✗ Misconception:** The model remembers earlier steps on its own.
**✓ Reality:** The model is stateless. It only 'remembers' what your code sends back in the message list on each call.
**✗ Misconception:** A tool call means the tool has run.
**✓ Reality:** A tool call is only a request. Nothing happens until your application executes it and returns a result.
**✗ Misconception:** A response is always complete.
**✓ Reality:** If the stop reason indicates the length limit was reached, the output was cut off mid-way. Agents must check the stop reason every time.

## Topic Summary

- Input = ordered, role-tagged messages (system, user, assistant, tool result) plus tool definitions.
- The model sees only a tool's name, description and schema, so clear descriptions drive correct tool use.
- Output = text and/or tool calls, plus a stop reason the agent loop branches on.
- Independent tool calls can be requested together and run in parallel to save round trips.
- Everything a tool returns becomes model input, so tools should return small, relevant results.`,

6: `# TOPIC 6: LLM APIs

An agent talks to its model through an API: a request over the network that carries the messages and settings, and a response that carries the model's output. Understanding the request and response fields — and the failure cases — is the practical skill that turns the ideas in this course into working code.
This topic walks through a typical LLM API call, the settings that matter most for agents, how an agent chains calls into a loop, and how to handle the errors and limits every production agent eventually meets.

:::definition
**LLM API**
An LLM API is a network interface, usually HTTPS with JSON, that accepts a model name, messages, tool definitions and generation settings, and returns the model's output along with metadata such as the stop reason and token usage.
:::

:::insight
**Why This Matters**
The API is where cost, speed and reliability are controlled. The same model can be cheap or expensive, fast or slow, reliable or flaky depending on how you call it — which settings you use, how you retry, and whether you stream or cache.
:::

![Figure 6.1 — Each API call carries the full conversation. An agent task is several round trips chained by tool executions.](/agentic_ai_llm_foundations_images/image_6.png)

**Figure 6.1** — Each API call carries the full conversation. An agent task is several round trips chained by tool executions.

:::scenario
**Example — Counting the Calls in One Task**
A user asks an HR agent: 'How many leave days do I have left, and can I take next Friday off?' Call 1: the model returns a tool call to \`get_leave_balance\`. Your code runs it (12 days left). Call 2: with that result appended, the model returns a tool call to \`check_team_calendar\` for Friday. Your code runs it (no conflicts). Call 3: with both results, the model writes the answer and stops with \`end_turn\`. That is three API round trips and two tool runs — the pattern along the bottom of the diagram. Each call resends the growing message list, and the \`usage\` field in each response reports its tokens so you can track the cost of the whole task.
:::

## 6.1 Anatomy of a Request

| Field | What it does | Agent guidance |
|---|---|---|
| \`model\` | Which model to use | Pin an exact version in production so behaviour does not change silently |
| \`system\` | System instructions (sometimes a message instead) | Role, rules, tool-use policy, stopping rules |
| \`messages\` | The ordered conversation | Must include all prior tool calls and their results |
| \`tools\` | Available tool definitions | Only the tools relevant to this task |
| \`max_tokens\` | Upper limit on output length | Set per step; watch for truncation |
| \`temperature\` | Randomness of sampling | Low (0–0.3) for tool use and extraction |
| \`tool_choice\` | Force, allow or forbid tool use | Force a tool when the next step is certain |

Field names vary slightly between providers, but these concepts are nearly universal. Many teams use a thin wrapper or a framework so their agent code does not depend on one provider's exact format.

## 6.2 Anatomy of a Response

A response typically contains: a list of content blocks (text and tool calls), the stop reason, the model that answered, and a usage object with input and output token counts. Some providers also report cached tokens separately, which are billed at a lower rate.

:::scenario
**Example — A Minimal Agent Loop in Pseudocode**
\`\`\`python
messages = [user_goal]
for step in range(10):                        # repeat up to 10 times
    response = call_llm(system, messages, tools)
    messages.append(response)                 # append the response to messages
    if response.stop_reason == "end_turn":
        return response.text                  # done: return the text
    if response.stop_reason == "tool_use":
        for call in response.tool_calls:      # run each requested tool
            result = run_tool(call)
            messages.append(tool_result(call, result))  # append as a tool-result message
        continue
# the loop reached 10 steps: stop and report that the task could not be finished
return "Task could not be finished within 10 steps."
\`\`\`
This dozen-line loop is the core of every agent framework; everything else is built around it.
:::

:::note
**Note to Remember**
Always set a maximum number of steps. Without one, a confused agent can loop forever — calling the same tool again and again — and consume a large budget before anyone notices.
:::

## 6.3 Streaming

By default, an API returns the whole response once generation finishes. With streaming, tokens are sent as they are produced, so a user sees text appearing immediately. For agents, streaming improves perceived speed in user-facing replies, and it also lets your code start preparing a tool call as soon as the model begins writing it.
Streaming does not make generation faster overall, and it adds complexity: your code must assemble partial tool-call arguments before running the tool. Many agents stream only the final user-facing answer and use non-streaming calls for internal steps.

## 6.4 Errors, Limits and Retries

Production agents make many calls, so they meet API errors regularly. Handling them well is the difference between an agent that occasionally pauses and one that crashes mid-task after doing half the work.

| Error type | Typical cause | Recommended handling |
|---|---|---|
| Rate limit (e.g. HTTP 429) | Too many requests or tokens per minute | Wait and retry with exponential backoff |
| Overloaded / server error (5xx) | Provider-side capacity or fault | Retry with backoff; fall back to another model if persistent |
| Invalid request (400) | Malformed messages, bad schema, too long | Do not retry blindly; fix the request |
| Context too long | Input exceeds the model's window | Summarise or trim history, then retry |
| Timeout | Very long generation or network issue | Retry; consider shorter outputs |

:::mistake
**Common Pitfall**
Retrying a whole agent step can repeat a side effect. If the model's tool call was \`send_email\` and the network failed after the email was sent, a naive retry sends it twice. Make action tools idempotent — safe to repeat — using unique request IDs.
:::

## 6.5 Cost and Speed Features

- Prompt caching: providers can cache a long, unchanging prefix (system prompt plus tool definitions) so repeated calls pay less for those tokens and start faster. Agents benefit greatly because that prefix repeats on every step.
- Batch APIs: non-urgent jobs (for example, overnight document processing) can be sent in bulk at a discount, with results returned later.
- Model tiers: using a smaller model for simple steps reduces cost and latency (see Intermediate Topic 5 and Advanced Topic 2).
- Output limits: capping \`max_tokens\` per step prevents costly runaway generations.

:::insight
**Real-World Case Study — Caching the Agent Prefix**
Consider a support agent with a 3,000-token system prompt and tool list, averaging 5 calls per conversation across 20,000 conversations a day. Without caching, that fixed prefix alone is processed 100,000 times a day — 300 million tokens. With prompt caching, most of those tokens are read from cache at a reduced rate and the time to first token drops, because the model does not reprocess the prefix from scratch. The only change needed was to keep the prefix identical across calls and enable caching — no change to the agent's behaviour.
:::

## Common Misconceptions

**✗ Misconception:** The API keeps my conversation between calls.
**✓ Reality:** Most chat-style LLM APIs are stateless. Your code must send the full relevant history each time (some providers offer optional server-side state, but the principle holds).
**✗ Misconception:** Any error should just be retried.
**✓ Reality:** Rate limits and server errors should be retried with backoff; invalid requests should be fixed. Retrying action steps without idempotency can repeat side effects.
**✗ Misconception:** Using 'latest' model names is the safest choice.
**✓ Reality:** Floating aliases can change behaviour without warning. Pin exact model versions for production agents and upgrade deliberately after testing.

## Topic Summary

- A request carries \`model\`, \`system\`, \`messages\`, \`tools\`, and settings such as \`max_tokens\`, \`temperature\` and \`tool_choice\`.
- A response carries content blocks, a stop reason and token usage; the agent loop branches on the stop reason.
- An agent is a loop of API calls; always set a maximum step count.
- Handle rate limits and server errors with backoff, fix invalid requests, and make action tools idempotent.
- Prompt caching, batching, model tiers and output limits are the main levers on agent cost and speed.`,

7: `# TOPIC 1: LLM Capabilities for Agents

A model that writes excellent essays can still make a poor agent. Agent work stresses a specific set of skills: following instructions across many turns, choosing and formatting tool calls correctly, planning, using long histories, noticing errors, and knowing when to stop.
This topic breaks agent capability into those six skills, explains how each one fails, and shows how to test a model for them before building on it.

:::definition
**Agentic Capability**
Agentic capability is a model's ability to complete multi-step tasks reliably through tools — not just to produce a good single answer. It combines instruction following, tool use, planning, long-context use, self-correction and calibrated stopping.
:::

:::insight
**Why This Matters**
Small per-step error rates compound. A model that is 95% reliable on each step completes a 10-step task correctly only about 60% of the time (0.95¹⁰ ≈ 0.60). Improving a weak capability by a few points can change whether an agent is usable at all.
:::

![Figure 1.1 — Six capabilities that together determine whether an LLM can run an agent reliably.](/agentic_ai_llm_foundations_images/image_7.png)

**Figure 1.1** — Six capabilities that together determine whether an LLM can run an agent reliably.

:::scenario
**Example — Diagnosing a Failing Agent With the Diagram**
A procurement agent keeps producing wrong purchase orders. Walking round the six boxes: instruction following is fine (it respects the spending limit); tool use is fine (calls are valid). Planning is the problem — it creates the order before checking stock at the second warehouse. Self-correction is also weak: when the stock tool returns 'insufficient', the agent ignores it and continues. The fix targets those two boxes: a planning prompt that lists required checks, and a rule that any 'insufficient' or error result must be addressed before the next action.
:::

## 1.1 The Six Capabilities in Detail

| Capability | What good looks like | Typical failure |
|---|---|---|
| Instruction following | Keeps system rules for the whole task | Forgets a rule after many turns |
| Tool use | Right tool, valid arguments, right time | Invents parameters or calls a tool that doesn't exist |
| Planning | Breaks a goal into correct, ordered steps | Skips a prerequisite step |
| Long-context use | Finds details deep in long histories | Misses a fact from 20 steps ago |
| Self-correction | Reads errors and adjusts | Repeats the same failing call |
| Calibrated stopping | Stops when done or genuinely stuck | Stops too early, or loops forever |

## 1.2 Why Errors Compound

In a single-turn chatbot, a mistake produces one bad answer that a person can ignore. In an agent, a mistake at step 2 becomes an input to step 3, and so on. This is why per-step reliability matters much more for agents.

| Per-step success | 5-step task | 10-step task | 20-step task |
|---|---|---|---|
| 99% | 95% | 90% | 82% |
| 95% | 77% | 60% | 36% |
| 90% | 59% | 35% | 12% |

These figures assume every step must succeed and failures are independent, which is a simplification — good agents can recover from some errors. But the lesson holds: design for fewer steps, check results at key points, and prefer models with strong tool-use and self-correction skills.

## 1.3 Instruction Following Over Many Turns

System rules tend to lose influence as a conversation grows longer, especially when tool results fill the context with large amounts of other text. A rule like 'never quote a price without checking the pricing tool' may be followed at step 1 and forgotten at step 15.

:::scenario
**Example — Keeping a Rule Alive**
A banking assistant has the rule 'never reveal full account numbers'. In testing, it follows the rule early, but after several long statement lookups it prints a full number. Three fixes, in order of strength: mask account numbers in the tool itself, so the model never sees them; add an output check that blocks unmasked numbers; and restate critical rules briefly near the end of the context. The first fix is best because it removes the risk rather than asking the model to resist it.
:::

## 1.4 Tool Use and Self-Correction

Tool-use quality has several parts: choosing to use a tool when needed (and not otherwise), choosing the correct tool among many, filling arguments correctly, and interpreting results. Models trained specifically on tool use are much stronger at all four.
Self-correction is the ability to read a tool error or unexpected result and respond sensibly — fix the argument, try a different tool, or ask the user. Clear error messages from your tools make this much easier. \`Error 500\` teaches the model nothing; \`order_id must be 8 digits, got 7\` lets it fix the call.

:::mistake
**Common Pitfall**
Agents often loop by repeating an identical failing call. Detect repeated identical tool calls in your loop and interrupt them — for example, by adding a message saying the call has already failed and must not be repeated.
:::

## 1.5 Testing a Model's Agentic Capability

Public benchmarks give a rough ranking, but the only reliable test is your own tasks. Build a small evaluation set of 30–100 realistic tasks with known correct outcomes, run candidate models through your actual agent loop, and measure:
- Task success rate — did it reach the correct end state?
- Tool-call validity — what share of calls had valid tool names and arguments?
- Steps per task — fewer steps usually means lower cost and fewer chances to fail.
- Recovery rate — when a tool returned an error, how often did the agent recover?
- Cost and latency per completed task, not per call.

:::insight
**Real-World Case Study — Agent Benchmarks**
Researchers have built benchmarks specifically for agentic skill rather than single answers. SWE-bench (2023) asks a model to resolve real GitHub issues in open-source Python repositories, judged by whether the project's tests pass. Tau-bench (2024) simulates customer-service conversations with tools and policies, and measures whether the agent reaches the correct database state while following the rules — including how consistently it succeeds across repeated attempts. Both showed large gaps between models that looked similar on general chat benchmarks, confirming that agentic capability must be measured directly.
:::

## Common Misconceptions

**✗ Misconception:** The model that tops general chat leaderboards is the best agent model.
**✓ Reality:** Agentic skill — tool use, planning, recovery — is measured separately and can rank models differently. Test on agent tasks.
**✗ Misconception:** A 95%-accurate model makes a 95%-reliable agent.
**✓ Reality:** Per-step errors compound across steps; a 10-step task at 95% per step succeeds only about 60% of the time without recovery.
**✗ Misconception:** Self-correction happens automatically.
**✓ Reality:** Models correct themselves far better when tools return clear, specific error messages and the loop detects repeated failures.

## Topic Summary

- Agent quality depends on six capabilities: instruction following, tool use, planning, long-context use, self-correction and stopping.
- Per-step errors compound, so small reliability gains matter a lot in multi-step tasks.
- Rules fade over long contexts; enforce critical rules in tools and output checks, not only in prompts.
- Clear tool errors and repeated-call detection make self-correction work.
- Measure agentic capability on your own tasks: success rate, valid calls, steps, recovery, cost per completed task.`,

8: `# TOPIC 2: Context Windows

The context window is the maximum number of tokens a model can consider in one call — input and output together. For a chatbot, it rarely matters. For an agent, it is one of the main design constraints, because every step adds tool calls and results to the conversation.
This topic explains what the context window limits, how agents fill it, why quality can drop well before the limit, and the techniques used to keep long-running agents within budget.

:::definition
**Context Window**
The context window is the maximum total number of tokens — system prompt, tool definitions, messages, tool results and the model's output — that a model can process in a single call. Current models commonly offer windows from tens of thousands to around a million tokens.
:::

:::insight
**Why This Matters**
An agent that runs out of context either fails with an error or, worse, has its history silently trimmed and forgets its goal or rules. Managing context is how long agent tasks stay reliable and affordable.
:::

![Figure 2.1 — Fixed costs are paid at every step, while tool results accumulate. By step 5 the window is nearly full.](/agentic_ai_llm_foundations_images/image_8.png)

**Figure 2.1** — Fixed costs are paid at every step, while tool results accumulate. By step 5 the window is nearly full.

:::scenario
**Example — A Research Agent Hitting the Wall**
The bars in the diagram track a research agent with a 128,000-token window. Step 1 uses 24%: system prompt, tool definitions, the question, and one small search result. Each later step adds a full web page as a tool result. By step 5, 93% is used and only the reserved output space is left. If the agent tried to read one more page, the call would fail. The fix, applied at step 4, is to replace each read page with a 200-token summary of the facts relevant to the question, which keeps usage under 40% for the rest of the task.
:::

## 2.1 What Counts Against the Window

Everything in the call counts: the system prompt, every tool definition, every past message, every tool result, any images or documents, and the space the model uses for its output. Some providers count reasoning or 'thinking' tokens toward the limit as well.
Always reserve room for output. If the input uses 127,000 tokens of a 128,000-token window, the model can only write 1,000 tokens before being cut off — possibly in the middle of a tool call, leaving broken JSON.

## 2.2 Bigger Is Not Automatically Better

Long windows are useful, but three costs rise with context length. Price: you pay for every input token on every call. Latency: the model must process the whole input before producing its first token. Quality: models often use information less reliably when it is buried in the middle of very long contexts.

:::insight
**Real-World Case Study — 'Lost in the Middle'**
A 2023 study by researchers at Stanford and collaborators tested models on questions whose answer appeared in one of many documents placed in the context. Accuracy was highest when the relevant document was near the beginning or the end, and noticeably lower when it was in the middle. Newer models have improved, but the practical lesson for agents remains: do not assume that information is used well just because it fits. Put key instructions and facts where the model is most likely to use them, and keep the context focused.
:::

:::note
**Note to Remember**
Context rot is the informal name for quality slowly degrading as an agent's context fills with old, irrelevant tool output. Treat context as a limited working area to keep tidy, not as a storage bin.
:::

## 2.3 Context Management Techniques

| Technique | How it works | Trade-off |
|---|---|---|
| Trim tool results | Tools return only needed fields | Requires careful tool design |
| Summarise old steps | Replace old detail with a short summary | Summary may drop a detail needed later |
| Sliding window | Keep only the last N turns in full | Loses early context unless pinned |
| Pin key facts | Keep goal, rules and key findings always present | Uses some space permanently |
| External memory | Save notes to a file or database; retrieve when needed | Needs retrieval logic |
| Sub-agents | Delegate a sub-task to a fresh context; return only the result | More calls and orchestration |

:::scenario
**Example — Sub-Agent for a Messy Search**
A coding agent must find where a configuration value is set in a large repository. Instead of reading dozens of files into its own context, it starts a sub-agent with a fresh context and the instruction 'find where MAX_RETRIES is defined and return the file path and line'. The sub-agent reads twenty files; the main agent receives a single line. The main context stays small and focused on the actual task.
:::

## 2.4 Ordering the Context

Order matters for both quality and cost. A stable order that works well for most agents is: system prompt and rules, then tool definitions, then long reference material, then the conversation and recent tool results, with the current question or next instruction last.
This order also enables prompt caching: the unchanging parts (system, tools, reference) sit at the start and can be cached across steps, while only the growing tail changes.

:::mistake
**Common Pitfall**
Inserting a timestamp or a changing value near the top of the system prompt breaks caching on every call. Keep dynamic values near the end.
:::

## 2.5 Budgeting Context for an Agent

Plan a context budget the same way you plan a cost budget. Decide in advance roughly how many tokens each part may use and what happens when a limit is reached.

| Part | Example budget (128K window) | When exceeded |
|---|---|---|
| System prompt + rules | 3K | Edit for brevity |
| Tool definitions | 5K | Load fewer tools per task |
| Pinned goal + findings | 2K | Condense findings |
| Recent turns + tool results | Up to 60K | Summarise oldest results |
| Reserved for output | 8K | Never use for input |
| Safety margin | Remainder | Keeps quality high and latency low |

## Common Misconceptions

**✗ Misconception:** If it fits in the context window, the model will use it well.
**✓ Reality:** Quality can fall as context grows, especially for information in the middle. Focused context usually beats large context.
**✗ Misconception:** The context window only limits the input.
**✓ Reality:** It limits input plus output. Leave room for the model's response, including any reasoning tokens.
**✗ Misconception:** A million-token window removes the need for memory design.
**✓ Reality:** Long windows raise cost and latency on every step. Summaries, external memory and sub-agents are still needed for long tasks.

## Topic Summary

- The context window caps total tokens per call: system, tools, history, tool results, and output.
- Agents fill context step by step, mostly with tool results.
- Longer context costs more, responds slower, and can reduce quality; keep context focused.
- Trim results, summarise, pin key facts, use external memory and sub-agents to manage context.
- Order stable content first to enable caching; always reserve output space.`,

9: `# TOPIC 3: Structured Outputs

An agent's outputs are read by code as often as by people. A tool call, a routing decision, an extracted invoice total, a plan with numbered steps — each must arrive in a shape the program can parse and trust.
This topic covers how to get models to produce structured output, the difference between asking nicely and enforcing a schema, and how to validate and repair outputs when they go wrong.

:::definition
**Structured Output**
Structured output is model output that follows a predefined, machine-readable format — most often JSON conforming to a JSON Schema — so application code can parse it and act on it without guessing.
:::

:::insight
**Why This Matters**
Agents act on outputs. A missing field, a wrong type, or an extra sentence before the JSON can crash the pipeline, or worse, cause a wrong action. Structured outputs turn the model's answer into a contract your code can check.
:::

![Figure 3.1 — Free text cannot be acted on safely. A schema-guided reply is validated first; invalid output is sent back with the error for a retry.](/agentic_ai_llm_foundations_images/image_9.png)

**Figure 3.1** — Free text cannot be acted on safely. A schema-guided reply is validated first; invalid output is sent back with the error for a retry.

:::scenario
**Example — A Ticket-Triage Step**
A support agent must decide what to do with each incoming ticket. The top-left box shows what happens without structure: a friendly sentence that code cannot interpret. The bottom-left box shows a schema-guided reply with three fields. The validator checks that \`sentiment\` is one of \`positive\`/\`neutral\`/\`negative\`, \`priority\` is one of \`low\`/\`medium\`/\`high\`, and \`needs_human\` is \`true\` or \`false\`. This reply passes, so the ticket is routed to a human. If the model had written \`"priority": "urgent"\` — not an allowed value — the validator would send back \`priority must be one of low, medium, high\`, and the model usually fixes it on the next attempt.
:::

## 3.1 Three Levels of Structure

| Approach | How it works | Reliability |
|---|---|---|
| Prompt only | Ask for JSON in the instructions, maybe with an example | Usually works; sometimes adds text or breaks format |
| JSON mode | API setting that guarantees valid JSON syntax | Valid JSON, but fields may not match your schema |
| Schema-constrained output | API enforces a supplied JSON Schema during generation | Output matches the schema's structure |

Schema-constrained output works by restricting which tokens the model may produce at each step, so it cannot produce text that breaks the schema. Tool calling uses the same idea: the tool's parameter schema shapes the arguments the model writes.

:::note
**Note to Remember**
Even schema-constrained output guarantees only structure, not truth. A perfectly valid \`{"total": 1850}\` is still wrong if the invoice said 18,450. Validate meaning as well as format.
:::

## 3.2 Designing Good Schemas

- Use enums for fixed choices ('low', 'medium', 'high') instead of free strings.
- Mark required fields explicitly and keep optional fields few.
- Give each field a short description; the model reads it.
- Keep nesting shallow — deep nested structures fail more often.
- Add a field for uncertainty, such as \`confidence\` or \`needs_review\`, so the model has a valid way to say it is unsure.
- Put a \`reasoning\` field before the answer fields if you want the model to think first; generation order follows field order.

:::scenario
**Example — Letting the Model Say 'I Don't Know'**
An invoice-extraction agent has the schema \`{vendor, invoice_date, total}\`. On a blurry scan, the model must fill \`total\` with something, so it guesses. Adding \`"total_found": boolean\` and allowing \`total\` to be \`null\` gives the model an honest, valid output when the value is unreadable. The agent can then route that invoice to a human instead of paying a guessed amount.
:::

## 3.3 Validation and Repair

Every structured output should pass through a validator before the agent acts on it. Validation has two layers: format (does it parse, are the types and required fields right?) and business rules (is the date in the past, does the total match the line items, does the customer ID exist?).
When validation fails, send the specific error back to the model and ask it to correct the output. Limit this to one or two retries, then fall back — to a stronger model, a default action, or a human.

| Failure | Example | Response |
|---|---|---|
| Parse error | Text before the JSON | Retry with the parse error; use schema mode |
| Missing field | No 'priority' | Retry naming the missing field |
| Invalid enum | 'urgent' instead of 'high' | Retry listing allowed values |
| Business rule | Refund exceeds order total | Block the action; retry or escalate |

## 3.4 Structured Outputs Inside the Agent Loop

Structured outputs appear at many points in an agent, not just the final answer: a router that returns \`{route, reason}\`; a planner that returns a list of steps; a verifier that returns \`{passed, issues}\`; an extractor that returns fields from a document. Giving each internal step a schema makes the whole agent easier to test, log and debug, because every intermediate decision is a clear, inspectable record.

:::insight
**Real-World Case Study — Schema Enforcement in Major APIs**
In 2024, major LLM providers introduced features that constrain model output to a developer-supplied JSON Schema — for example, OpenAI's Structured Outputs, with other providers and open-source serving tools (such as constrained-decoding libraries) offering similar capabilities. Before this, developers relied on prompting and retry loops, and malformed JSON was a routine source of agent failures. Schema enforcement moved most format errors from 'handled at run time' to 'prevented at generation time', leaving validation focused on whether the content is correct.
:::

## Common Misconceptions

**✗ Misconception:** If output is valid JSON, it is correct.
**✓ Reality:** Schemas guarantee structure, not accuracy. Validate business rules and cross-check important values.
**✗ Misconception:** Asking for JSON in the prompt is enough for production.
**✓ Reality:** Prompt-only JSON usually works but occasionally breaks. Use JSON mode or schema-constrained output, plus validation.
**✗ Misconception:** Stricter schemas always improve quality.
**✓ Reality:** Overly complex or deeply nested schemas can reduce quality. Keep schemas shallow, with clear descriptions and an option to express uncertainty.

## Topic Summary

- Agents need machine-readable outputs; JSON Schema is the common contract.
- Prompt-only, JSON mode and schema-constrained output offer increasing reliability.
- Good schemas use enums, required fields, short descriptions, shallow nesting and an uncertainty option.
- Validate both format and business rules; send specific errors back for a limited number of retries.
- Use schemas for internal steps (routing, planning, verification), not just final answers.`,

10: `# TOPIC 4: Open-Source LLMs

Not every agent needs to call a closed model through a provider's API. Open-weight models — models whose trained weights are published for anyone to download — can be run on your own servers or through hosting providers, and they have improved quickly.
This topic explains what 'open' really means, the three ways to deploy a model, the trade-offs for agents in particular, and how to decide when open weights are the right choice.

:::definition
**Open-Weight Model**
An open-weight model is a model whose trained parameters are publicly released so that others can download, run and usually fine-tune it, under a stated licence. It is often called 'open-source', although the training data and code are not always released.
:::

:::insight
**Why This Matters**
Choosing between a closed API and open weights affects data privacy, cost at scale, customisation, and how much infrastructure your team must run. For some agents — those handling regulated data or running at very high volume — this choice matters more than small capability differences.
:::

![Figure 4.1 — Three deployment options, from maximum convenience on the left to maximum control on the right.](/agentic_ai_llm_foundations_images/image_10.png)

**Figure 4.1** — Three deployment options, from maximum convenience on the left to maximum control on the right.

:::scenario
**Example — Three Companies, Three Choices**
A small startup building a sales-email agent picks the left option: a closed model via API, because it needs top quality now and has no infrastructure team. A mid-size e-commerce company with millions of simple classification calls per day picks the middle option: an open-weight model through a hosting provider, cutting cost while avoiding running GPUs. A hospital building an agent over patient records picks the right option: an open-weight model self-hosted in its own data centre, so no patient data ever leaves its network — accepting the work of managing GPUs and uptime in exchange for full control.
:::

## 4.1 What 'Open' Actually Means

'Open' covers a range. Some releases include only weights, under licences that may restrict commercial use or very large deployments. Others use permissive licences such as Apache 2.0 or MIT. A few also release training data and code. Always read the licence before building a product on an open model.

| Level of openness | What you get | Example |
|---|---|---|
| Open weights, restricted licence | Weights; some usage limits | Some Llama releases (custom licence) |
| Open weights, permissive licence | Weights; broad commercial use | Many Mistral, Qwen and DeepSeek releases |
| Fully open | Weights, data, training code | Research models such as OLMo |

:::note
**Note to Remember**
Licence terms change between model versions. Check the specific version you plan to use, not the family in general.
:::

## 4.2 Why Teams Choose Open Weights for Agents

- Data control: prompts, documents and tool results never leave your infrastructure.
- Cost at volume: for very high call volumes, self-hosting a smaller model can be cheaper per token than an API.
- Customisation: you can fine-tune freely, for example on your own tool-call formats.
- Stability: the model never changes or disappears unless you choose to change it.
- Offline or edge use: agents can run on-premises, on devices, or without internet access.

## 4.3 The Costs of Running It Yourself

Self-hosting shifts work to your team. You need suitable GPUs, a serving system (such as vLLM, TGI or llama.cpp-based tools), autoscaling, monitoring, security patching and on-call support. The per-token price can look low, but only if the GPUs are well used; idle GPUs are expensive.
Agent-specific gaps also matter. Tool calling and structured output depend on the serving stack as well as the model. Make sure the serving tool you choose supports the model's tool-call format and schema-constrained output, or you will be parsing free text by hand.

:::mistake
**Common Pitfall**
Comparing a self-hosted model's cost to an API using only the price per token ignores engineering time, idle capacity and reliability work. Compare the total cost per completed agent task.
:::

## 4.4 Running Open Models Locally

For development and experimentation, open models can run on a laptop using tools such as Ollama or LM Studio, often with quantized versions (weights stored at lower precision, such as 4-bit) that fit in consumer memory. This is ideal for prototyping an agent loop cheaply or working with sensitive data offline, though small local models are usually weaker at complex tool use than large hosted ones.

:::scenario
**Example — Prototype Locally, Deploy Anywhere**
A developer builds a file-organising agent on a laptop using a small open model through Ollama, which offers an API that many frameworks can call much like a hosted one. Once the loop and tools work, she points the same code at a larger hosted model for production by changing the endpoint and model name. Keeping the agent code independent of the model provider made the switch a configuration change.
:::

## 4.5 Open Models and Agent Quality

The strongest closed models have generally led on the hardest agentic benchmarks, but open models have narrowed the gap considerably and are often good enough for well-scoped agent tasks — classification, extraction, routing, and tool use with a small number of tools. A common production pattern is hybrid: open models for high-volume, simpler steps, and a closed frontier model for planning or hard reasoning.

:::insight
**Real-World Case Study — Open Reasoning Models**
In January 2025, DeepSeek released DeepSeek-R1, an open-weight reasoning model under the MIT licence, which performed competitively with leading closed reasoning models on several maths and coding benchmarks. It also published smaller 'distilled' versions based on other open models. The release showed that advanced reasoning capability — previously available mainly through closed APIs — could be downloaded, self-hosted and studied, widening the options for teams building agents that need strong planning but must keep data in-house.
:::

## Common Misconceptions

**✗ Misconception:** Open-source models are always free to use commercially.
**✓ Reality:** Licences vary. Some restrict commercial use or large deployments. Check the specific model version's licence.
**✗ Misconception:** Self-hosting is always cheaper.
**✓ Reality:** It can be cheaper at high, steady volume, but GPUs, operations and engineering time often make APIs cheaper for small or bursty workloads.
**✗ Misconception:** Open models cannot do tool calling.
**✓ Reality:** Many modern open models are trained for tool use; you need a serving stack that supports their tool-call format.

## Topic Summary

- Open-weight models publish their trained parameters; the licence decides how you may use them.
- Options: closed API, open model via hosting provider, or self-hosted open model — trading convenience for control.
- Open weights offer data control, customisation, stability and offline use.
- Self-hosting brings GPU, serving and operations costs; compare total cost per completed task.
- Hybrid designs — open models for simple high-volume steps, frontier models for hard steps — are common.`,

11: `# TOPIC 5: Model Selection

There are dozens of capable models, new ones appear frequently, and leaderboards change monthly. Choosing well means working through your requirements systematically, not picking the current top of a general ranking.
This topic gives a repeatable selection process: filter by hard constraints, then by required capabilities, then by budget, and finally decide with evaluations on your own tasks.

:::definition
**Model Selection**
Model selection is the process of choosing which model (or models) an application uses, based on hard constraints, required capabilities, cost and latency targets, and measured performance on representative tasks.
:::

:::insight
**Why This Matters**
The wrong model can make an agent too slow, too expensive, non-compliant, or simply unreliable. The right process also makes future upgrades easy, because you already have the evaluation set to test a new model against.
:::

![Figure 5.1 — Selection as a funnel. Constraints remove candidates; your own evaluations choose among the rest.](/agentic_ai_llm_foundations_images/image_11.png)

**Figure 5.1** — Selection as a funnel. Constraints remove candidates; your own evaluations choose among the rest.

:::scenario
**Example — Selecting a Model for an Insurance-Claims Agent**
Starting with 12 candidates (top band), the team removes four that cannot guarantee data stays in India, leaving 8. Of those, three have weak tool calling or cannot read PDFs, leaving 5. Two exceed the budget of ₹4 per claim or the 20-second latency target, leaving 3. Finally, all three run on 50 real past claims through the actual agent loop. One completes 46 correctly at ₹2.80 per claim; another completes 47 but at ₹3.90 and slower. The team picks the first and flags the second as a fallback.
:::

## 5.1 Step 1 — Hard Constraints

Start with non-negotiables. These are yes/no filters, and any model that fails one is out, however good it is:
- Data residency and privacy: where is data processed and stored? Is it used for training?
- Compliance: required certifications or regulatory rules for your industry.
- Licence: for open models, does the licence permit your use?
- Deployment: must it run on-premises, on a device, or in a specific cloud?
- Availability: is the model available in your region with the rate limits you need?

## 5.2 Step 2 — Required Capabilities

| Capability | Question to ask |
|---|---|
| Tool calling | Does it support native tool calls and parallel calls? |
| Structured output | Does it support schema-constrained output? |
| Context window | Is it large enough for your peak step, with margin? |
| Modalities | Does it need to read images, PDFs or audio? |
| Languages | Does it perform well in the languages your users write in? |
| Reasoning | Do some steps need a reasoning-capable model? |

## 5.3 Step 3 — Cost and Latency

Measure cost and latency per completed task, not per token. A cheaper model that needs twice as many steps, or fails and retries more often, can cost more per finished task than a pricier model that gets it right first time.

:::scenario
**Example — Cheap Per Token, Expensive Per Task**
Model A costs one-third of Model B per token. But on a document-review agent, Model A averages 9 steps and succeeds 78% of the time, while Model B averages 4 steps and succeeds 94% of the time. Counting retries of failed tasks, Model A uses more total tokens per successful review and is slower. Per completed task, Model B is cheaper, despite the higher price per token.
:::

## 5.4 Step 4 — Your Own Evaluation Set

Build an evaluation set of real tasks with known correct outcomes — ideally 30 to 100 to start, drawn from actual user requests, including hard and edge cases. Run each shortlisted model through your actual agent loop with your actual tools, not a simplified test. Record success, steps, cost, latency and failure types.

:::mistake
**Common Pitfall**
Public benchmarks are useful for building a shortlist, but they rarely match your tools, data, and quality bar. Some benchmark results may also be affected by test data appearing in training data. Never pick a production model on public scores alone.
:::

:::note
**Note to Remember**
Keep the evaluation set and re-run it whenever a new model is released or your provider updates a model. This turns every future upgrade into a quick, evidence-based decision.
:::

## 5.5 Plan for Change

Models are updated and retired regularly. Design so that switching is cheap: keep prompts and tool definitions separate from code, use a thin provider-independent interface, pin exact model versions, and keep a tested fallback model ready for outages.

:::insight
**Real-World Case Study — Model Deprecation**
Major providers regularly retire older model versions with advance notice — often a few months — after newer versions are released. Teams that had pinned a version but had no evaluation set found upgrades stressful: they had to rewrite prompts and discover regressions in production. Teams with a saved evaluation set could test the replacement in an afternoon, adjust prompts where scores dropped, and switch with confidence before the deadline.
:::

## Common Misconceptions

**✗ Misconception:** Pick the highest-ranked model on a public leaderboard.
**✓ Reality:** Leaderboards measure general tasks. Your agent's tools, data and requirements decide the right model; test on your tasks.
**✗ Misconception:** Cheapest price per token means cheapest agent.
**✓ Reality:** Cost per completed task depends on steps and success rate. A pricier but more reliable model can be cheaper overall.
**✗ Misconception:** Model selection is a one-time decision.
**✓ Reality:** Models change and retire. Keep an evaluation set and a fallback, and re-evaluate regularly.

## Topic Summary

- Select in stages: hard constraints, required capabilities, cost and latency, then your own evaluations.
- Hard constraints (privacy, compliance, licence, deployment) are pass/fail filters.
- Compare cost and latency per completed task, not per token.
- A realistic evaluation set, run through the real agent loop, is the deciding factor.
- Design for change: pin versions, separate prompts from code, keep a tested fallback.`,

12: `# TOPIC 6: LLM Inference

Inference is the process of running a trained model to produce output. For agents, inference speed and cost are multiplied by the number of steps, so an agent's response time is often dominated by inference.
This topic explains the two phases of inference, where an agent's time goes, and the practical levers — from output length to caching to parallel tool calls — that make agents faster and cheaper.

:::definition
**Inference**
Inference is running a trained model on new input to generate output. For LLMs, it has two phases: prefill, which processes the whole input in parallel, and decode, which generates output one token at a time.
:::

:::insight
**Why This Matters**
Users judge agents by how long they wait. A model that responds in 2 seconds per call becomes a 15–30 second agent after several steps and tool runs. Knowing where time goes lets you cut it in the right place.
:::

![Figure 6.1 — Each call has a prefill phase and a decode phase. Across five agent steps, prefill grows as context grows, and tool time adds up.](/agentic_ai_llm_foundations_images/image_12.png)

**Figure 6.1** — Each call has a prefill phase and a decode phase. Across five agent steps, prefill grows as context grows, and tool time adds up.

:::scenario
**Example — Where 15 Seconds Went**
The bottom bar in the diagram is a real-looking profile of a five-step travel agent. Purple blocks (prefill) get longer at each step because the context grows. Blue blocks (decode) vary with how much the model writes — the long final blue block is the detailed itinerary. Green blocks are tool calls: flight search, hotel search, and so on. To speed this agent up, the team shortens the model's internal reasoning between steps (smaller blue blocks), enables prompt caching (smaller purple blocks), and runs the flight and hotel searches in parallel (merging two green blocks into one). Total time drops from about 15 to about 8 seconds.
:::

## 6.1 Prefill and Decode

| Phase | What happens | Speed depends on | User sees |
|---|---|---|---|
| Prefill | Whole input processed at once, in parallel | Input length | Time to first token (TTFT) |
| Decode | Output generated one token at a time | Output length × time per token | Text streaming in |

Prefill is fast per token because it is parallel, but it grows with input length — and agents have long inputs. Decode is slow per token because it is sequential. A rough mental model: input length drives waiting before output starts; output length drives waiting after it starts.

## 6.2 The Agent Latency Equation

An agent's total time is approximately the sum, over all steps, of: time to first token + (output tokens × time per output token) + tool execution time + network overhead. Three things follow directly:
- Fewer steps is the biggest win. Removing one step removes a whole prefill, decode and tool cycle.
- Output length matters more than input length per token, because decode is sequential.
- Tool latency is often overlooked. A slow internal API can dominate the agent's time.

:::scenario
**Example — The Chatty Agent**
An agent was prompted to 'think step by step' before every tool call and produced about 400 tokens of reasoning each time. Over 8 steps, that is 3,200 tokens of decode — many seconds of waiting on a typical hosted model. Changing the prompt to 'briefly state the next action' reduced reasoning to about 40 tokens per step with no measurable drop in task success, cutting several seconds from each task.
:::

## 6.3 KV Cache and Prompt Caching

During decode, the model stores intermediate values for earlier tokens (the key-value or KV cache) so it does not recompute them for every new token. Providers extend this idea across requests with prompt caching: if a new request starts with the same prefix as a recent one, the stored computation for that prefix can be reused.
For agents, this is especially valuable because every step starts with the same system prompt and tool definitions. Caching that prefix reduces both time to first token and input cost.

## 6.4 Other Inference Levers

| Lever | Effect | Best used for |
|---|---|---|
| Smaller model | Faster decode, cheaper | Simple steps: routing, extraction, formatting |
| Quantization (self-hosted) | Lower memory, often faster | Open models on limited hardware |
| Parallel tool calls | Removes round trips | Independent lookups |
| Streaming | Better perceived speed | Final user-facing answers |
| Speculative decoding (provider/serving) | Faster decode with same output | Handled by the serving stack |
| Batch APIs | Lower cost, slower | Non-urgent bulk jobs |

:::mistake
**Common Pitfall**
Reasoning models spend many extra output tokens thinking, which increases decode time significantly. Use them for steps that need careful reasoning, not for every step (see Advanced Topic 1).
:::

## 6.5 Measuring Inference in Production

Log, for each step: model, input tokens, cached tokens, output tokens, time to first token, total time, and tool time. With these numbers you can see immediately whether a slow agent is slow because of long inputs, long outputs, slow tools, or too many steps — each of which has a different fix.

:::insight
**Real-World Case Study — Voice Agents and Latency**
Voice agents — AI systems that talk with callers on the phone — make latency highly visible, because people notice pauses longer than about a second in conversation. Teams building these systems typically use small, fast models for the conversational turn, stream output directly into text-to-speech, keep prompts cached, and move slow actions (like database updates) into background tool calls. The same model that is fine for a chat agent can feel broken on a voice call, purely because of inference latency.
:::

## Common Misconceptions

**✗ Misconception:** Faster hardware is the main way to speed up an agent.
**✓ Reality:** Most gains come from fewer steps, shorter outputs, caching, parallel tool calls and smaller models for simple steps.
**✗ Misconception:** Input tokens and output tokens cost the same time.
**✓ Reality:** Input is processed in parallel during prefill; output is generated one token at a time. Per token, output is much slower.
**✗ Misconception:** Streaming makes the agent faster.
**✓ Reality:** Streaming improves perceived speed for the user but does not reduce total generation time.

## Topic Summary

- Inference has two phases: parallel prefill (drives time to first token) and sequential decode (drives generation time).
- Agent latency ≈ sum over steps of TTFT + output time + tool time; fewer steps is the biggest lever.
- Shorter outputs, prompt caching and parallel tool calls give large, cheap wins.
- Use smaller models for simple steps and reasoning models only where needed.
- Log per-step token counts and timings to find the real bottleneck.`,

13: `# TOPIC 1: Reasoning-Capable Models

A newer class of models is trained to think before it answers: to generate an extended chain of reasoning — often hidden from the user — before writing its final response. These reasoning-capable models are markedly better at multi-step problems such as planning, debugging and mathematics.
For agent builders, reasoning models are a powerful but expensive tool. This topic explains how they differ from standard models, when their extra cost pays off, and how to control and use them inside an agent.

:::definition
**Reasoning-Capable Model**
A reasoning-capable model is an LLM trained, typically with reinforcement learning, to produce an extended internal reasoning process before its final answer. Many let developers set a thinking budget — how many tokens the model may spend reasoning.
:::

:::insight
**Why This Matters**
Planning is where many agents fail, and reasoning models are strongest at planning. But they can be several times slower and more expensive per call. Using them in the right steps — and only there — is one of the most effective upgrades to an agent.
:::

![Figure 1.1 — A reasoning model inserts a thinking phase before answering. Accuracy on hard tasks rises with the thinking budget, but with diminishing returns.](/agentic_ai_llm_foundations_images/image_13.png)

**Figure 1.1** — A reasoning model inserts a thinking phase before answering. Accuracy on hard tasks rises with the thinking budget, but with diminishing returns.

:::scenario
**Example — Choosing Where to Spend Thinking**
A data-migration agent has four kinds of steps. Listing tables and formatting output are easy — the dashed 'standard' line in the chart is already high enough, so a standard model is used. Designing the migration order across tables with foreign-key dependencies is hard: a standard model often orders them wrongly, while a reasoning model with a medium thinking budget gets it right consistently. Raising the budget further barely helps (the curve flattens), so the team settles on the medium budget. Only the planning step uses the reasoning model, which keeps overall cost close to the original.
:::

## 1.1 How Reasoning Models Differ

Standard models can be prompted to 'think step by step' (chain-of-thought prompting), and this helps. Reasoning models go further: they are trained, often with reinforcement learning on problems with checkable answers, to produce long, self-checking reasoning — trying approaches, noticing mistakes, backtracking — before committing to an answer.

| Aspect | Standard model | Reasoning model |
|---|---|---|
| Answer style | Answers directly | Thinks first, then answers |
| Hard multi-step tasks | Moderate | Strong |
| Output tokens per call | Lower | Much higher (thinking tokens) |
| Latency | Lower | Higher; grows with budget |
| Cost per call | Lower | Higher |
| Best agent role | Execution, extraction, replies | Planning, debugging, verification, hard judgement |

:::note
**Note to Remember**
Thinking tokens are usually billed as output tokens even when they are hidden, and they count toward the context and output limits. Always budget for them.
:::

## 1.2 Controlling the Thinking Budget

Many reasoning models expose a control for how much they think — a token budget or an effort level such as low, medium or high. More thinking generally improves accuracy on hard problems, but with diminishing returns, and it always increases latency and cost.

:::scenario
**Example — Tuning Effort on an Evaluation Set**
A team runs its 60-task evaluation set for a scheduling agent at three effort levels. Low: 81% success, 6 seconds per plan. Medium: 92%, 14 seconds. High: 93%, 31 seconds. The step from medium to high doubles latency for one extra point. They choose medium by default and automatically retry at high only when the verifier rejects a plan.
:::

## 1.3 Where Reasoning Pays Off in Agents

- Planning: breaking a complex goal into correct, ordered steps with dependencies.
- Debugging and diagnosis: reading errors, forming hypotheses, choosing what to check next.
- Verification: checking whether a result actually satisfies the goal and constraints.
- Hard judgement: policy decisions with many conditions, such as eligibility rules.
- Recovery: working out a new approach after several failed attempts.

Reasoning is usually wasted on routing, simple extraction, formatting, summarising and small talk. A good pattern is 'reason once, execute many': a reasoning model writes the plan, and a faster model carries out the tool calls.

## 1.4 Prompting Reasoning Models

Reasoning models often need less step-by-step prompting than standard models; detailed instructions on how to think can even hurt. They respond best to a clear goal, the relevant constraints, the success criteria, and the available tools. Avoid telling them to 'think step by step' — they already do — and instead specify what a good answer must satisfy.

:::mistake
**Common Pitfall**
Do not treat the model's visible reasoning summary as a guaranteed faithful record of how it reached its answer. Use it for debugging, but verify outcomes with tools and checks rather than trusting that the reasoning shown is complete.
:::

## 1.5 Reasoning Models Across the Industry

:::insight
**Real-World Case Study — The Arrival of Reasoning Models**
In September 2024, OpenAI released o1-preview, a model trained with reinforcement learning to reason at length before answering, which showed large gains over its standard models on competition mathematics and coding problems. Within months, other labs released comparable approaches, including Google's Gemini 'thinking' models, Anthropic's extended thinking in Claude, and DeepSeek's open-weight R1. The shared lesson for agents: spending more compute at inference time — letting the model think longer — became a second lever for capability, alongside training larger models.
:::

## Common Misconceptions

**✗ Misconception:** Reasoning models should be used for every agent step.
**✓ Reality:** They are slower and costlier. Use them where multi-step reasoning is needed and faster models elsewhere.
**✗ Misconception:** More thinking always gives better answers.
**✓ Reality:** Gains flatten as the budget grows, while cost and latency keep rising. Tune the budget on your own tasks.
**✗ Misconception:** Hidden thinking is free.
**✓ Reality:** Thinking tokens are typically billed and count toward limits even when not shown.

## Topic Summary

- Reasoning models are trained to think at length before answering and excel at multi-step problems.
- They cost more and respond slower; thinking tokens are billed and count toward limits.
- Tune the thinking budget on your evaluation set; returns diminish.
- Use them for planning, debugging, verification and hard judgement — 'reason once, execute many'.
- Prompt with goals, constraints and success criteria rather than step-by-step instructions.`,

14: `# TOPIC 2: LLM Routing

Most requests an agent receives are easy, and a few are hard. Sending everything to the most capable model wastes money and time; sending everything to the cheapest model fails on hard cases. Routing solves this by choosing a model for each request.
This topic covers routing strategies, cascades with escalation, fallbacks for reliability, and how to measure whether a router is actually helping.

:::definition
**LLM Routing**
LLM routing is the practice of directing each request, or each step of an agent, to one of several models based on its difficulty, type, cost or other criteria, so that each piece of work goes to the cheapest model that can handle it well.
:::

:::insight
**Why This Matters**
Routing can cut cost and latency substantially without lowering quality, because the expensive model is used only where it makes a difference. It also improves reliability when combined with fallbacks to other models or providers.
:::

![Figure 2.1 — A router sends most traffic to a small model and only the hardest requests to a frontier or reasoning model, escalating when a check fails.](/agentic_ai_llm_foundations_images/image_14.png)

**Figure 2.1** — A router sends most traffic to a small model and only the hardest requests to a frontier or reasoning model, escalating when a check fails.

:::scenario
**Example — A Bank's Help Agent**
The diagram's percentages match a realistic bank assistant. About 70% of requests are simple — branch hours, card activation steps — and go to the small model. About 25% need moderate work, like summarising a statement or explaining a fee, and go to the mid model. About 5% involve complex judgement, such as a disputed international transfer with several conditions, and go to the reasoning model. When the small model's answer fails a check — for example, it cites a policy the retrieval tool did not return — the request escalates to the mid model automatically (the red dashed arrow).
:::

## 2.1 Routing Strategies

| Strategy | How it decides | Pros | Cons |
|---|---|---|---|
| Rule-based | Keywords, request type, user tier | Simple, fast, predictable | Misses subtle difficulty |
| Classifier | Small trained model predicts difficulty or category | Fast, cheap, learns from data | Needs labelled examples |
| LLM-as-router | A small LLM reads the request and chooses | Flexible, no training | Adds one call of latency |
| Cascade | Try cheap model first; escalate if a check fails | Good quality control | Hard cases pay for two attempts |

In agents, routing can happen at two levels: per request (which model handles this conversation) and per step (which model does this particular step). Per-step routing is closely related to assigning models to agent roles, covered in Advanced Topic 3.

## 2.2 Cascades and Escalation

A cascade tries the cheapest model first, checks the result, and escalates only if the check fails. Its success depends entirely on the quality of the check. Good checks include schema validation, a confidence field in structured output, agreement with retrieved sources, tests passing (for code), or a small verifier model.

:::scenario
**Example — A Code-Fix Cascade**
A coding assistant first asks a fast model to fix a failing test. If the test suite passes, the fix is accepted — cheap and quick. If tests still fail after one attempt, the task escalates to a reasoning model with the error output attached. Because running the tests is an objective check, the cascade rarely accepts a bad fix, and most simple fixes never touch the expensive model.
:::

## 2.3 Fallbacks for Reliability

Routing also protects availability. If a provider is rate-limiting or down, a router can send traffic to a backup model — from the same provider or another one. Fallbacks need their own testing: prompts and tool definitions that work well on one model may need adjustment for another.

:::mistake
**Common Pitfall**
An untested fallback is not a fallback. Run the fallback model through your evaluation set regularly, so that when it is needed in an outage, you already know it works.
:::

## 2.4 Measuring a Router

- Quality: overall task success compared with sending everything to the strongest model.
- Cost and latency: average per completed task.
- Routing accuracy: how often hard requests were sent to small models (under-routing) or easy ones to large models (over-routing).
- Escalation rate: in a cascade, what share of requests needed escalation.
- Drift: whether the mix of request types changes over time, making the router stale.

:::note
**Note to Remember**
Under-routing — sending a hard request to a small model — usually causes the visible failures. Over-routing only wastes money. When unsure, bias the router toward the stronger model and tighten it as data accumulates.
:::

## 2.5 Research on Routing

:::insight
**Real-World Case Study — FrugalGPT and RouteLLM**
FrugalGPT (Stanford, 2023) studied cascades across multiple LLM APIs and reported that, on its test tasks, a learned cascade could match the best single model's accuracy at a small fraction of its cost, or improve accuracy at similar cost. RouteLLM (LMSYS and collaborators, 2024) trained routers using human preference data and reported large cost reductions on benchmarks while keeping most of the stronger model's quality. Exact savings depend heavily on the task mix, but both studies confirmed the core idea: many requests do not need the most expensive model, and a well-designed router can tell which ones.
:::

## Common Misconceptions

**✗ Misconception:** Routing always lowers quality.
**✓ Reality:** A good router keeps quality close to the strongest model while cutting cost, because hard requests still reach the strong model.
**✗ Misconception:** A router must be a complex ML system.
**✓ Reality:** Simple rules based on request type often capture much of the benefit; add a classifier or LLM router later if data shows it helps.
**✗ Misconception:** Fallback models work automatically.
**✓ Reality:** Different models respond differently to the same prompts and tools. Test fallbacks on your evaluation set.

## Topic Summary

- Routing sends each request or step to the cheapest model that can handle it well.
- Strategies: rules, classifiers, LLM-as-router, and cascades with escalation.
- Cascades depend on reliable checks — schemas, tests, sources, confidence, or verifiers.
- Fallback routing improves availability but must be tested in advance.
- Measure quality, cost per task, routing errors, escalation rate and drift.`,

15: `# TOPIC 3: Model Selection for Agent Tasks

Intermediate Topic 5 covered choosing a model for an application. Agents add a new dimension: a single agent performs different kinds of work — planning, calling tools, summarising, verifying — and each kind of work may be best served by a different model.
This topic shows how to break an agent into roles, match each role to a model tier, and evaluate the combination as a whole.

:::definition
**Role-Based Model Assignment**
Role-based model assignment is the practice of giving each functional role in an agent — such as planner, executor, summariser or verifier — the model best suited to that role's difficulty, speed and cost requirements.
:::

:::insight
**Why This Matters**
Using one frontier model everywhere is simple but expensive and slow. Using one small model everywhere is cheap but fails at planning. Matching models to roles typically gives most of the quality of the first approach at a fraction of its cost.
:::

![Figure 3.1 — Each agent role is matched to a model tier. The verifier can send work back to the planner when the result does not meet the goal.](/agentic_ai_llm_foundations_images/image_15.png)

**Figure 3.1** — Each agent role is matched to a model tier. The verifier can send work back to the planner when the result does not meet the goal.

:::scenario
**Example — A Market-Research Agent**
A user asks for a competitor pricing summary across five companies. The planner (reasoning model) decides to search each company's pricing page, extract plans, and normalise currencies. The executor (mid model with strong tool use) runs the searches and extractions. The summariser (small, fast model) compresses each long pricing page into a short table, keeping the executor's context small. The verifier (mid model) checks that all five companies appear and every price has a source. When it finds one company missing, it sends the task back to the planner — the red dashed arrow — which adds a step to try the company's documentation site instead.
:::

## 3.1 Common Agent Roles

| Role | Job | What it needs most | Typical model tier |
|---|---|---|---|
| Router / classifier | Decide request type and path | Speed, low cost | Small |
| Planner | Break goal into steps | Reasoning, world knowledge | Reasoning or frontier |
| Executor | Call tools, read results | Reliable tool use, instruction following | Mid or frontier |
| Summariser / compressor | Shrink long tool outputs | Speed, faithfulness | Small |
| Extractor | Pull fields into a schema | Structured output accuracy | Small or mid |
| Verifier / critic | Check results against goal | Careful judgement | Mid or reasoning |
| Responder | Write the final user reply | Tone, clarity, language | Mid |

## 3.2 A Process for Assigning Models

- Start with one strong model for all roles and get the agent working end to end.
- Build an evaluation set and record baseline success, cost and latency.
- Log cost and latency per role to find where the money and time go.
- Downgrade one role at a time to a cheaper model, re-running the evaluation each time.
- Keep a downgrade only if task success stays within your tolerance.
- Upgrade a role if failures cluster there (for example, bad plans).

:::mistake
**Common Pitfall**
Changing several roles at once makes it impossible to know which change caused a drop in quality. Change one role per experiment.
:::

## 3.3 Interfaces Between Roles

When different models play different roles, the handoffs between them become important. Use structured outputs for every handoff — the planner returns a list of steps with fields, the verifier returns \`{passed, issues}\` — so that a change of model in one role does not break the next role's input.

:::scenario
**Example — A Handoff That Broke**
A team replaced its planner with a different model. The new model wrote plans as prose paragraphs rather than numbered steps, and the executor — expecting a list — began skipping steps. The fix was to make the planner return a JSON list of steps under a schema. After that, planners could be swapped freely without affecting the executor.
:::

## 3.4 When to Use One Model for Everything

Multi-model designs add complexity: more prompts to maintain, more models to monitor, more failure combinations. For low-volume agents, prototypes, or tasks where every step is hard, one capable model is often the right choice. Role-based assignment pays off when volume is high, when some roles are clearly easy, or when latency is critical.

:::insight
**Real-World Case Study — Planner-Executor Designs in Coding Agents**
Several coding tools have adopted designs where a stronger model plans or 'architects' a change and a faster model applies the edits. The open-source tool Aider, for example, introduced an 'architect' mode in 2024 in which one model proposes how to solve a coding problem and a second model turns that proposal into concrete file edits, and reported improved benchmark results for some model pairings. The same idea — separating deciding what to do from doing it — appears across many agent products.
:::

## Common Misconceptions

**✗ Misconception:** The strongest model should play every role.
**✓ Reality:** Many roles, such as summarising and extracting, are easy. A small model often does them as well, faster and cheaper.
**✗ Misconception:** Mixing models makes agents less reliable.
**✓ Reality:** With structured handoffs and per-role evaluation, mixing models can be both cheaper and equally reliable.
**✗ Misconception:** Model assignment can be decided by intuition.
**✓ Reality:** Assign based on measured per-role cost and failure data, changing one role at a time.

## Topic Summary

- Agents contain roles with different needs: routing, planning, execution, summarising, extraction, verification, response.
- Match each role to the cheapest model tier that meets its quality bar.
- Start with one strong model, then downgrade roles one at a time against your evaluation set.
- Use structured outputs for handoffs so roles stay compatible when models change.
- Use a single model when volume is low or every step is hard; split roles when scale or latency demands it.`,

16: `# TOPIC 4: LLMs as Agent Reasoning Engines

In every agent, the LLM plays the part of the reasoning engine: at each turn it reads the current state, decides what to do next, and expresses that decision as text — a thought, a tool call, or a final answer. The loop around it is ordinary code.
This topic looks closely at that division of labour: what the model decides, what the code controls, the common reasoning patterns agents use, and how to keep the engine's decisions safe and observable.

:::definition
**Reasoning Engine**
In an agent, the reasoning engine is the LLM component that, on each iteration of the loop, interprets the goal and current context and decides the next action — which tool to call with which arguments, or whether to respond and finish.
:::

:::insight
**Why This Matters**
Treating the LLM as a decision-maker inside a loop you control — rather than as an autonomous program — is the key to building agents that are both capable and safe. You decide what the model can see, what it can do, and when it must stop.
:::

![Figure 4.1 — The agent loop. The LLM makes one decision per turn; your code executes actions and feeds observations back until the task finishes.](/agentic_ai_llm_foundations_images/image_16.png)

**Figure 4.1** — The agent loop. The LLM makes one decision per turn; your code executes actions and feeds observations back until the task finishes.

:::scenario
**Example — One Pass Around the Loop**
An IT-support agent receives the goal: 'My VPN won't connect.' Goal + Context (purple) contains the user's message, the support rules, and the device history. The LLM decides to call \`check_vpn_status(user_id)\` — the Action (orange). Your code runs it against the Environment (teal), which returns 'certificate expired'. That Observation (green) is appended to the context. On the next turn, the LLM decides to call \`renew_certificate\`. After that succeeds, it chooses Finish (grey) and tells the user to reconnect. Three decisions by the model; every action executed and checked by code.
:::

## 4.1 What the Model Decides, What the Code Controls

| The LLM decides | Your code controls |
|---|---|
| Which tool to call next | Which tools exist and what they can access |
| The arguments for the tool | Validation of those arguments |
| How to interpret a result | What the result contains (trimmed, masked) |
| When the task seems complete | Maximum steps, time and budget |
| What to tell the user | Output filters and approval for risky actions |

This split gives you control points at every step. The model's freedom is limited to choosing among the actions you have made available, with arguments you validate, inside limits you set.

## 4.2 Common Reasoning Patterns

| Pattern | How it works | Good for |
|---|---|---|
| ReAct | Alternate: thought → action → observation | General tool use, exploration |
| Plan-then-execute | Write a full plan first, then run it | Predictable multi-step tasks |
| Reflection | Critique own result, then revise | Writing, code, analysis quality |
| Tree / multiple attempts | Try several approaches, pick the best | Hard problems with checkable answers |

What matters here is that each is just a different way of structuring the prompts and loop around the same reasoning engine.

## 4.3 Making the Engine's Decisions Better

- Clear goal and success criteria in the system prompt — the model must know what 'done' means.
- Well-described, non-overlapping tools, so the right choice is obvious.
- Informative observations: specific errors, concise results.
- A short scratchpad or 'next action' statement before each tool call, to keep reasoning focused.
- Explicit permission to stop and ask for help when stuck.

:::scenario
**Example — Defining 'Done'**
A research agent kept running searches long after it had the answer, costing time and money. Its prompt said only 'research the question'. Adding a stopping rule — 'finish when you have at least two independent sources that agree, or after 6 searches, and say which' — cut average steps from 11 to 5 with no loss in answer quality.
:::

## 4.4 Guarding the Engine

Because the model's decisions come from the context, anything in the context can influence them — including instructions hidden in a web page, email or document the agent reads. This is prompt injection, and it is the most important security issue for reasoning engines.
- Least privilege: give each agent only the tools and data access its task needs.
- Human approval for high-impact actions: payments, deletions, external emails.
- Treat tool results as data: mark them clearly and never let them change the system rules.
- Validate every action in code, independent of what the model says.
- Log every decision and action for review.

:::mistake
**Common Pitfall**
An agent that can both read untrusted content (email, web) and take sensitive actions (send data, make payments) is the riskiest combination. If you must combine them, require human approval for the sensitive actions.
:::

:::insight
**Real-World Case Study — Indirect Prompt Injection**
In 2023, security researchers (including Greshake and colleagues) demonstrated 'indirect prompt injection': hiding instructions inside web pages, emails or documents that an LLM-powered application would later read. When an assistant summarised such a page, it could be manipulated into producing misleading output or attempting to leak information. The attack works because the reasoning engine cannot reliably separate data from instructions in its context. The practical response has been layered design — limited tool permissions, human approval for sensitive actions, and treating all retrieved content as untrusted — rather than relying on the model to resist.
:::

## Common Misconceptions

**✗ Misconception:** The LLM runs the agent.
**✓ Reality:** The LLM makes decisions; your code runs the loop, executes actions, and enforces limits.
**✗ Misconception:** A smarter model removes the need for guardrails.
**✓ Reality:** Even strong models can be misled by content in their context. Permissions, validation and approvals are always needed.
**✗ Misconception:** Agents should always plan everything up front.
**✓ Reality:** Plan-then-execute suits predictable tasks; ReAct-style step-by-step decisions suit exploratory ones. Choose per task.

## Topic Summary

- The LLM is the agent's reasoning engine: one decision per turn, expressed as text or a tool call.
- Your code controls tools, validation, limits, approvals and what the model sees.
- ReAct, plan-then-execute, reflection and multiple attempts are loop structures around the same engine.
- Clear goals, clear tools, informative observations and stopping rules improve decisions.
- Prompt injection is the key risk; defend with least privilege, approvals and treating tool data as untrusted.`,

17: `# TOPIC 5: Multimodal Models for Agents

Many real tasks involve more than text: a scanned invoice, a screenshot of a web page, a photo of a damaged product, a voice note, a chart in a report. Multimodal models can take these as input — and some can produce audio or images — which lets agents work with the world as people see and hear it.
This topic covers what multimodal models can do for agents, the main agent patterns that use them, their current weak spots, and how to design around those weaknesses.

:::definition
**Multimodal Model**
A multimodal model is a model that can process more than one type of input — such as text, images, audio, video or documents — and in some cases produce more than one type of output, within a single model.
:::

:::insight
**Why This Matters**
Much business information is locked in documents, screenshots and recordings. Multimodal models let agents read and act on that information directly, without separate OCR or speech pipelines — and let agents operate software through its visual interface when no API exists.
:::

![Figure 5.1 — A multimodal agent perceives screenshots, documents, audio and charts, and turns what it perceives into actions.](/agentic_ai_llm_foundations_images/image_17.png)

**Figure 5.1** — A multimodal agent perceives screenshots, documents, audio and charts, and turns what it perceives into actions.

:::scenario
**Example — An Accounts-Payable Agent**
Follow the second row of the diagram. A supplier emails a scanned invoice as a PDF. The multimodal model reads the page image directly and extracts \`{"vendor": ..., "total": 18450, "due_date": ...}\` under a schema. A code tool then checks the total against the purchase order in the finance system. They match, so the invoice is queued for payment approval. When a second invoice's scan is blurred and the model sets \`"total_found": false\`, the agent routes it to a person rather than guessing — handling the 'small text' weak spot noted at the bottom of the diagram.
:::

## 5.1 What Multimodal Adds for Agents

| Input type | Agent use | Example |
|---|---|---|
| Images and screenshots | Understand visual state; operate interfaces | Read an error dialog; fill a web form |
| Documents (PDF, scans) | Extract fields, compare to records | Invoices, contracts, ID documents |
| Charts and diagrams | Interpret visual data | Summarise a dashboard screenshot |
| Audio | Understand speech and tone | Voice agents, call summaries |
| Video | Understand sequences of frames | Review a screen recording of a bug |

Internally, images and audio are converted into tokens the model processes alongside text. This means they consume context and cost: a single image may cost hundreds to over a thousand tokens depending on its resolution and the provider.

## 5.2 Computer-Use and Browser Agents

Computer-use agents take a screenshot, decide where to click or what to type, perform the action through a controlled virtual machine or browser, then take another screenshot to see the result. This allows agents to operate software that has no API — legacy internal tools, websites, desktop applications.
These agents are powerful but slow (each step includes a screenshot and a model call) and error-prone (misreading small text, clicking slightly wrong positions). Where an API exists, a tool call is almost always faster and more reliable than operating the screen.

:::insight
**Real-World Case Study — Computer Use Goes Public**
In October 2024, Anthropic released a public beta of 'computer use', letting Claude operate a computer by viewing screenshots and issuing mouse and keyboard actions. OpenAI followed in early 2025 with Operator, a browser-using agent. Both were released with clear warnings that the capability was experimental, could make mistakes, and should be run in isolated environments with human oversight for sensitive actions — a pattern that remains good practice for any agent acting through a visual interface.
:::

## 5.3 Current Weak Spots

- Small or low-contrast text, and dense tables with many columns.
- Exact spatial precision: pixel coordinates, counting many small objects.
- Handwriting and poor-quality scans.
- Long documents with many pages, where details can be missed.
- Instructions hidden in images or documents (visual prompt injection).

:::mistake
**Common Pitfall**
Treat text found inside images, screenshots and documents as untrusted, exactly like web content. An image can contain written instructions aimed at the agent.
:::

## 5.4 Designing Around the Weak Spots

- Send images at a resolution high enough for the smallest important text, and crop to the relevant region.
- Use a dedicated OCR or document-parsing tool for very dense or critical documents, and let the model interpret the result.
- Cross-check extracted values against a system of record in code.
- Include a 'not found / unreadable' option in extraction schemas.
- Prefer APIs over screen operation when both are available.
- Require human approval for actions based on visual reading where errors are costly.

:::scenario
**Example — Crop, Then Read**
A logistics agent must read container numbers from dock camera photos. Sending the full 4K frame led to frequent misreads of the small painted numbers. Adding a simple step — a detection tool finds the number region and crops it — and then sending only the crop to the multimodal model improved accuracy substantially while also reducing image tokens per call.
:::

## Common Misconceptions

**✗ Misconception:** Multimodal models read documents perfectly.
**✓ Reality:** They are strong but still miss small text, dense tables and handwriting. Validate critical values and allow 'unreadable'.
**✗ Misconception:** Images are free to include.
**✓ Reality:** Images are converted to tokens and consume context and cost; resolution affects both.
**✗ Misconception:** Computer use should replace APIs.
**✓ Reality:** Operating a screen is slower and less reliable. Use it where no API exists, with isolation and oversight.

## Topic Summary

- Multimodal models let agents read images, documents, charts, audio and sometimes video.
- Visual inputs become tokens, so they consume context and cost.
- Computer-use agents operate interfaces by screenshot and action; use them where APIs do not exist.
- Weak spots include small text, dense tables, precision tasks, handwriting and visual prompt injection.
- Crop and size images well, cross-check in code, allow 'unreadable', and add approval for costly actions.`,

18: `# TOPIC 6: Agent-Oriented System Design

This final topic brings the course together. An agent in production is a system of layers: an interface, an orchestrator running the loop, a model layer with routing and fallbacks, tools and knowledge, memory and state — wrapped in guardrails and observability.
This topic describes each layer, the key design decisions at each one, and a checklist for moving an agent from a working prototype to a reliable production system.

:::definition
**Agent-Oriented System Design**
Agent-oriented system design is the practice of architecting a complete software system around one or more LLM-driven agents — including orchestration, model management, tools, memory, guardrails, and observability — so that the agent is reliable, secure, affordable and maintainable.
:::

:::insight
**Why This Matters**
The model is only one layer. Most production agent failures come from the other layers: a loop without limits, a tool with too much access, missing logs, no fallback. Good system design is what turns a clever demo into a dependable product.
:::

![Figure 6.1 — The layers of an agent system, with guardrails and observability spanning all of them.](/agentic_ai_llm_foundations_images/image_18.png)

**Figure 6.1** — The layers of an agent system, with guardrails and observability spanning all of them.

:::scenario
**Example — Tracing One Request Through the Layers**
An employee asks an internal agent in Slack (Interface) to 'create a Jira ticket for the login bug we discussed and assign it to the mobile team'. The Orchestrator starts a task with a 10-step limit. The Model layer's router sends it to a mid-tier model. That model calls a search tool over team chat history and a Jira tool (Tools & knowledge), through a connector that only has permission to create tickets, not delete them (Guardrails). Memory & state records the ticket ID in the task state. Observability logs every call, tool, token count and latency. If the Jira tool fails, the orchestrator retries once, then tells the user plainly what went wrong.
:::

## 6.1 The Layers and Their Key Decisions

| Layer | Responsibility | Key design decisions |
|---|---|---|
| Interface | How users and systems reach the agent | Chat, API, messaging app, scheduled; sync vs. async |
| Orchestrator | Runs the loop and manages state | Framework vs. custom; step/time/cost limits; retries; human approval points |
| Model layer | Provides reasoning | Which models per role; routing; fallbacks; version pinning |
| Tools & knowledge | Lets the agent act and know | Tool design; permissions; RAG; protocols such as MCP |
| Memory & state | Keeps information across steps and sessions | What to store; checkpoints for resuming; retention |
| Guardrails | Prevents harm | Input checks; tool permissions; output filters; approvals |
| Observability | Makes behaviour visible | Traces; cost and latency; evaluations; alerts |

## 6.2 Choose the Simplest Architecture That Works

There is a ladder of complexity. Climb only as far as the task requires:

| Level | Description | Use when |
|---|---|---|
| Single LLM call | One prompt, one answer | Task needs no tools or steps |
| Fixed workflow | Predefined sequence of LLM calls and tools | Steps are known in advance |
| Single agent | One LLM in a tool loop | Steps depend on results |
| Multi-agent | Several agents coordinating | Clearly separable sub-tasks or parallel work |

:::note
**Note to Remember**
Many successful production 'agents' are mostly fixed workflows with one or two agentic steps. Each level up adds flexibility and also adds cost, latency and new ways to fail.
:::

## 6.3 Tools and Standard Protocols

As agents connect to more systems, standard ways of exposing tools have emerged. The Model Context Protocol (MCP), introduced by Anthropic in November 2024 as an open standard, defines how applications expose tools, data and prompts to AI models through 'servers' that any compatible agent can use. Standards like this reduce the custom integration code each agent needs and make tools reusable across agents.

:::mistake
**Common Pitfall**
A third-party tool server is code with access to your data. Review what each connected tool can do, grant the minimum permissions, and treat tool descriptions and results from external servers as untrusted input.
:::

## 6.4 Reliability Patterns

- Limits: maximum steps, time and cost per task, enforced by the orchestrator.
- Idempotent actions: unique request IDs so retries never duplicate side effects.
- Checkpoints: save state after each step so long tasks can resume after a failure.
- Human-in-the-loop: approval gates before irreversible or high-impact actions.
- Graceful failure: when stuck, the agent explains what it tried and hands off clearly.
- Fallback models and degraded modes for provider outages.

## 6.5 Observability and Evaluation

You cannot improve what you cannot see. Record a trace for every task: each model call (inputs, outputs, tokens, latency), each tool call (arguments, results, errors), and the final outcome. Traces let you debug individual failures and spot patterns — a tool that often errors, a step that is usually slow, a prompt that often confuses the model.
Pair traces with continuous evaluation: re-run your evaluation set whenever prompts, tools or models change, and sample live traces for review.

:::scenario
**Example — The Checklist Before Launch**
Before launching a customer-facing returns agent, a team checks: step, time and cost limits set; every action tool idempotent; refunds above a threshold require human approval; tool permissions reviewed; untrusted content marked as data; model versions pinned with a tested fallback; traces logged with token counts; evaluation set of 80 tasks passing at the agreed rate; a clear handoff to a human agent when the bot is stuck. Each item maps to one layer in the diagram.
:::

:::insight
**Real-World Case Study — Industry Guidance on Building Agents**
In December 2024, Anthropic published 'Building effective agents', guidance drawn from work with many teams building agents. Its central advice was to start with the simplest solution — often a single call or a fixed workflow — and add agentic complexity only when it clearly improves results, while investing in clear tool design and documentation. Other providers' guides published around the same time made similar points. The consistent message from the industry: well-designed simple systems usually outperform elaborate agent architectures, and system design matters as much as model choice.
:::

## 6.6 Course Synthesis

This course began with the idea that an agent is a model, a loop and tools working toward a goal. You have now seen each part of the model layer in detail: what LLMs are and how they generate (Basic Topics 1–3), how tokens, inputs, outputs and APIs work (Basic Topics 4–6), which capabilities agents need and how context, structure, open models, selection and inference shape them (Intermediate Topics 1–6), and how reasoning models, routing, role-based selection, the reasoning-engine view, multimodality and system design come together (Advanced Topics 1–6).
With this foundation, you can reason about any agent from the model outward: why it chose an action, what it cost, where its context went, and which model or design change would make it more reliable.

## Common Misconceptions

**✗ Misconception:** Choosing the best model is the main design decision.
**✓ Reality:** Orchestration, tools, guardrails and observability decide reliability at least as much as the model.
**✗ Misconception:** Multi-agent systems are the most advanced and therefore best design.
**✓ Reality:** Use the simplest architecture that works. Many strong products are workflows with a few agentic steps.
**✗ Misconception:** Observability can be added after launch.
**✓ Reality:** Without traces from the start, early failures are hard to diagnose. Log every call and tool from day one.

## Topic Summary

- Production agents are layered systems: interface, orchestrator, model layer, tools and knowledge, memory and state, plus guardrails and observability.
- Climb the complexity ladder only as far as needed: single call, workflow, single agent, multi-agent.
- Standard protocols such as MCP simplify tool integration but require permission review.
- Reliability comes from limits, idempotency, checkpoints, human approval, graceful failure and fallbacks.
- Trace everything and re-run evaluations on every change.`,
}

export default agenticAILLMFoundationsContent
