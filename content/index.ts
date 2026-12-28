// Central registry for course lesson content.
// Add a new entry here when you create content/courses/<courseId>.ts
// Content is keyed by lesson order (1-based).
//
// SERVER ONLY. Importing this from a client component would put every course's
// text in the public JavaScript, readable without any access. Pages get it from
// /api/lesson-content/<courseId>, which checks the student's access first. The
// import below makes the build fail if that rule is broken.
import "server-only"

import pythonContent from "./courses/python"
import sqlContent from "./courses/sql-for-all"
import excelContent from "./courses/excel"
import dsaContent from "./courses/dsa"
import pandasContent from "./courses/pandas"
import numpyContent from "./courses/numpy"
import statisticsContent from "./courses/statistics"
import edaContent from "./courses/eda"
import genaiFundamentalsContent from "./courses/genai-fundamentals"
import llmTransformersContent from "./courses/llm-transformers"
import promptEngineeringContent from "./courses/prompt-engineering"
import embeddingsRagContent from "./courses/embeddings-vectordb-rag"
import llmAppDevContent from "./courses/llm-application-dev"
import pythonForGenAIContent from "./courses/python-for-ai"
import finetuningLLMContent from "./courses/finetuning-llm"
import multimodalGenAIContent from "./courses/multimodal-genai"
import genaiEvalProductionContent from "./courses/genai-evaluation-production"
import powerBIContent from "./courses/power-bi"
import htmlContent from "./courses/html"
import cssContent from "./courses/css"
import javascript1Content from "./courses/javascript-1"
import javascript2Content from "./courses/javascript-2"
import agenticAILLMFoundationsContent from "./courses/agentic-ai-llm-foundations"
import agenticAIFundamentalsContent from "./courses/agentic-ai-fundamentals"
import agenticPromptEngineeringContent from "./courses/agentic-prompt-engineering"
import agenticToolsFunctionCallingContent from "./courses/agentic-tools-function-calling"
import agenticReasoningPlanningContent from "./courses/agentic-reasoning-planning"
import agenticMemoryContextStateContent from "./courses/agentic-memory-context-state"
import agenticRagKnowledgeAgentsContent from "./courses/agentic-rag-knowledge-agents"
import agenticWorkflowsLanggraphContent from "./courses/agentic-workflows-langgraph"
import agenticAdvancedArchitecturesContent from "./courses/agentic-advanced-architectures"
import agenticMultiAgentSystemsContent from "./courses/agentic-multi-agent-systems"
import agenticSecurityEvaluationGuardrailsContent from "./courses/agentic-security-evaluation-guardrails"
import professionalCommunicationContent from "./courses/professional-communication"
import businessEnglishWritingContent from "./courses/business-english-writing"
import selfDevelopmentContent from "./courses/self-development"
import productivityProblemSolvingContent from "./courses/productivity-problem-solving"
import leadershipTeamworkContent from "./courses/leadership-teamwork"
import businessEntrepreneurshipContent from "./courses/business-entrepreneurship"
import publicSpeakingGdContent from "./courses/public-speaking-gd"
import resumeLinkedinCareerContent from "./courses/resume-linkedin-career"
import interviewCorporateReadinessContent from "./courses/interview-corporate-readiness"

const courseContent: Record<string, Record<number, string>> = {
  python: pythonContent,
  "sql-for-all": sqlContent,
  excel: excelContent,
  dsa: dsaContent,
  pandas: pandasContent,
  numpy: numpyContent,
  statistics: statisticsContent,
  eda: edaContent,
  "genai-fundamentals": genaiFundamentalsContent,
  "llm-transformers": llmTransformersContent,
  "prompt-engineering": promptEngineeringContent,
  "embeddings-vectordb-rag": embeddingsRagContent,
  "llm-application-dev": llmAppDevContent,
  "python-for-ai": pythonForGenAIContent,
  "finetuning-llm": finetuningLLMContent,
  "multimodal-genai": multimodalGenAIContent,
  "genai-evaluation-production": genaiEvalProductionContent,
  "power-bi": powerBIContent,
  html: htmlContent,
  css: cssContent,
  "javascript-1": javascript1Content,
  "javascript-2": javascript2Content,
  "agentic-ai-llm-foundations": agenticAILLMFoundationsContent,
  "agentic-ai-fundamentals": agenticAIFundamentalsContent,
  "agentic-prompt-engineering": agenticPromptEngineeringContent,
  "agentic-tools-function-calling": agenticToolsFunctionCallingContent,
  "agentic-reasoning-planning": agenticReasoningPlanningContent,
  "agentic-memory-context-state": agenticMemoryContextStateContent,
  "agentic-rag-knowledge-agents": agenticRagKnowledgeAgentsContent,
  "agentic-workflows-langgraph": agenticWorkflowsLanggraphContent,
  "agentic-advanced-architectures": agenticAdvancedArchitecturesContent,
  "agentic-multi-agent-systems": agenticMultiAgentSystemsContent,
  "agentic-security-evaluation-guardrails": agenticSecurityEvaluationGuardrailsContent,
  "professional-communication": professionalCommunicationContent,
  "business-english-writing": businessEnglishWritingContent,
  "self-development": selfDevelopmentContent,
  "productivity-problem-solving": productivityProblemSolvingContent,
  "leadership-teamwork": leadershipTeamworkContent,
  "business-entrepreneurship": businessEntrepreneurshipContent,
  "public-speaking-gd": publicSpeakingGdContent,
  "resume-linkedin-career": resumeLinkedinCareerContent,
  "interview-corporate-readiness": interviewCorporateReadinessContent,
}

export function getLessonContent(courseId: string, lessonOrder: number): string | null {
  // The JavaScript course was created with the id "javascript-1.ts"
  return courseContent[courseId.replace(/\.ts$/, "")]?.[lessonOrder] ?? null
}
