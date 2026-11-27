// The resume templates. They only render a ResumeData (lib/resume.ts) — the
// builder (/resume) and the public resume page (/u/<username>/resume) share them.

import { Mail, Phone, MapPin, Linkedin, Github, Globe } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { ResumeData, TemplateId } from "@/lib/resume"
import { AtsTemplate } from "@/components/resume/ats-template"
import { ResumeLink, hrefOf, contactItems, ProjectLinks, CertLink, projectLinks } from "@/components/resume/links"
import { AzurillTemplate, DitgarTemplate, PikachuTemplate, PorygonTemplate, Photo } from "@/components/resume/more-templates"

export const TEMPLATES: { id: TemplateId; label: string; accent: string }[] = [
  { id: "ats",     label: "ATS",     accent: "#111111" },   // real-text PDF — the one to upload to job portals
  { id: "modern",  label: "Modern",  accent: "#0E7070" },
  { id: "classic", label: "Classic", accent: "#1a1a1a" },
  { id: "minimal", label: "Minimal", accent: "#6366f1" },
  { id: "sharp",   label: "Sharp",   accent: "#059669" },
  { id: "elegant", label: "Elegant", accent: "#d97706" },
  { id: "azurill", label: "Timeline", accent: "#0f766e" },
  { id: "ditgar",  label: "Bold",     accent: "#7155a0" },
  { id: "pikachu", label: "Banner",   accent: "#9b4f68" },
  { id: "porygon", label: "Boxed",    accent: "#8c5852" },
]

// ─── Template 1: Modern (teal sidebar) ───────────────────────────────────────
function ModernTemplate({ data }: { data: ResumeData }) {
  const { personal, objective, summary, experience, education, projects, skills, strengths, languages, hobbies, certifications, achievements } = data
  const skillList      = skills.split(",").map(s => s.trim()).filter(Boolean)
  const strengthList   = strengths.split(",").map(s => s.trim()).filter(Boolean)
  const languageList   = languages.split(",").map(s => s.trim()).filter(Boolean)
  const hobbyList      = hobbies.split(",").map(s => s.trim()).filter(Boolean)

  return (
    <div style={{ width: 794, minHeight: 1123, display: "flex", fontFamily: "Arial, Helvetica, sans-serif", background: "white", fontSize: 12 }}>
      {/* Sidebar */}
      <div style={{ width: 230, background: "#18181b", color: "white", padding: "36px 18px", display: "flex", flexDirection: "column", gap: 20, flexShrink: 0 }}>
        <div style={{ textAlign: "center" }}>
          {data.photo !== null && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <Photo data={data} size={72} radius="50%" color="#18181b" bg="#0E7070" />
            </div>
          )}
          <div style={{ marginTop: data.photo === null ? 0 : 10, fontSize: 15, fontWeight: 700, color: "#0E7070", lineHeight: 1.3 }}>{personal.name || "Your Name"}</div>
          {experience[0]?.role && <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 3 }}>{experience[0].role}</div>}
        </div>

        <SideSection title="Contact" color="#0E7070">
          {/* SVG icons, not emoji: emoji turn into stray characters in the PDF's text layer.
              Links are printed in full (linkedin.com/in/…) so ATS software recognises them. */}
          {personal.email    && <SideRow icon={Mail} text={<ResumeLink href={`mailto:${personal.email}`} style={{ textDecoration: "none" }}>{personal.email}</ResumeLink>} />}
          {personal.phone    && <SideRow icon={Phone} text={personal.phone} />}
          {personal.location && <SideRow icon={MapPin} text={personal.location} />}
          {personal.linkedin && <SideRow icon={Linkedin} text={hrefOf(personal.linkedin) ? <ResumeLink href={hrefOf(personal.linkedin)}>LinkedIn</ResumeLink> : personal.linkedin} />}
          {personal.github   && <SideRow icon={Github} text={hrefOf(personal.github) ? <ResumeLink href={hrefOf(personal.github)}>GitHub</ResumeLink> : personal.github} />}
          {personal.website  && <SideRow icon={Globe} text={hrefOf(personal.website) ? <ResumeLink href={hrefOf(personal.website)}>{personal.website}</ResumeLink> : personal.website} />}
        </SideSection>

        {skillList.length > 0 && (
          <SideSection title="Skills" color="#0E7070">
            {skillList.map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#0E7070", flexShrink: 0 }} />
                <span style={{ fontSize: 11, color: "#cbd5e1" }}>{s}</span>
              </div>
            ))}
          </SideSection>
        )}

        {certifications.length > 0 && (
          <SideSection title="Certifications" color="#0E7070">
            {certifications.map(c => c.name ? (
              <div key={c.id} style={{ marginBottom: 7 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#e2e8f0" }}>{c.name}</div>
                <div style={{ fontSize: 10, color: "#94a3b8" }}>{[c.issuer, c.year].filter(Boolean).join(" · ")}<CertLink cert={c} prefix={c.issuer || c.year ? " · " : ""} /></div>
              </div>
            ) : null)}
          </SideSection>
        )}

        {strengthList.length > 0 && (
          <SideSection title="Strengths" color="#0E7070">
            {strengthList.map((s, i) => <div key={i} style={{ fontSize: 11, color: "#cbd5e1", marginBottom: 3 }}>· {s}</div>)}
          </SideSection>
        )}

        {languageList.length > 0 && (
          <SideSection title="Languages" color="#0E7070">
            {languageList.map((l, i) => <div key={i} style={{ fontSize: 11, color: "#cbd5e1", marginBottom: 3 }}>· {l}</div>)}
          </SideSection>
        )}

        {hobbyList.length > 0 && (
          <SideSection title="Interests" color="#0E7070">
            <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.7 }}>{hobbyList.join(" · ")}</div>
          </SideSection>
        )}
      </div>

      {/* Body */}
      <div style={{ flex: 1, padding: "36px 28px", background: "white", color: "#1e293b" }}>
        {objective && (
          <BodySection title="Objective" borderColor="#0E7070">
            <p style={{ fontSize: 12, lineHeight: 1.75, color: "#475569" }}>{objective}</p>
          </BodySection>
        )}
        {summary && (
          <BodySection title="Summary" borderColor="#0E7070">
            <p style={{ fontSize: 12, lineHeight: 1.75, color: "#475569" }}>{summary}</p>
          </BodySection>
        )}

        {experience.length > 0 && (
          <BodySection title="Experience" borderColor="#0E7070">
            {experience.map(exp => !exp.company && !exp.role ? null : (
              <div key={exp.id} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{exp.role || "Role"}</div>
                    <div style={{ fontSize: 11, color: "#0E7070", fontWeight: 600 }}>{exp.company}</div>
                  </div>
                  <div style={{ fontSize: 10, color: "#64748b", flexShrink: 0, marginLeft: 8 }}>
                    {exp.start}{(exp.start && (exp.end || exp.current)) ? " – " : ""}{exp.current ? "Present" : exp.end}
                  </div>
                </div>
                {exp.description && <DescLines text={exp.description} />}
              </div>
            ))}
          </BodySection>
        )}

        {education.length > 0 && (
          <BodySection title="Education" borderColor="#0E7070">
            {education.map(edu => !edu.school ? null : (
              <div key={edu.id} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{edu.school}</div>
                  <div style={{ fontSize: 10, color: "#64748b" }}>{edu.start}{edu.start && edu.end ? " – " : ""}{edu.end}</div>
                </div>
                <div style={{ fontSize: 11, color: "#475569" }}>
                  {[edu.degree, edu.field ? `in ${edu.field}` : "", edu.gpa ? `GPA: ${edu.gpa}` : ""].filter(Boolean).join(" ")}
                </div>
              </div>
            ))}
          </BodySection>
        )}

        {projects.length > 0 && (
          <BodySection title="Projects" borderColor="#0E7070">
            {projects.map(proj => !proj.name ? null : (
              <div key={proj.id} style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{proj.name}</div>
                  {projectLinks(proj).length > 0 && <div style={{ fontSize: 9.5, color: "#0E7070" }}><ProjectLinks proj={proj} /></div>}
                </div>
                {proj.tech && <div style={{ fontSize: 10, color: "#0E7070", fontWeight: 600, marginBottom: 2 }}>{proj.tech}</div>}
                {proj.description && <div style={{ fontSize: 11, color: "#475569", lineHeight: 1.65 }}>{proj.description}</div>}
              </div>
            ))}
          </BodySection>
        )}
      </div>
    </div>
  )
}
function SideSection({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 700, color, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 7, paddingBottom: 4, borderBottom: `1px solid ${color}40` }}>{title}</div>
      {children}
    </div>
  )
}
function SideRow({ icon: Icon, text }: { icon: LucideIcon; text: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 6, marginBottom: 4, alignItems: "flex-start" }}>
      <Icon aria-hidden size={11} strokeWidth={2} style={{ flexShrink: 0, opacity: 0.8, marginTop: 1.5, color: "#cbd5e1" }} />
      <span style={{ fontSize: 10, color: "#cbd5e1", wordBreak: "break-all", lineHeight: 1.4 }}>{text}</span>
    </div>
  )
}
function BodySection({ title, borderColor, children }: { title: string; borderColor: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#18181b", marginBottom: 8, paddingBottom: 4, borderBottom: `2px solid ${borderColor}` }}>{title}</div>
      {children}
    </div>
  )
}
function DescLines({ text }: { text: string }) {
  return (
    <div style={{ marginTop: 5, fontSize: 11, color: "#475569", lineHeight: 1.65 }}>
      {text.split("\n").map((l, i) => <div key={i}>{l}</div>)}
    </div>
  )
}

// ─── Template 2: Classic (serif, B&W) ────────────────────────────────────────
function ClassicTemplate({ data }: { data: ResumeData }) {
  const { personal, objective, summary, experience, education, projects, skills, strengths, languages, hobbies, certifications, achievements } = data
  const skillList      = skills.split(",").map(s => s.trim()).filter(Boolean)
  const strengthList   = strengths.split(",").map(s => s.trim()).filter(Boolean)
  const languageList   = languages.split(",").map(s => s.trim()).filter(Boolean)
  const hobbyList      = hobbies.split(",").map(s => s.trim()).filter(Boolean)
  const contactParts = contactItems(personal)

  return (
    <div style={{ width: 794, minHeight: 1123, fontFamily: "Georgia, 'Times New Roman', serif", background: "white", color: "#1a1a1a", padding: "44px 52px", fontSize: 12, boxSizing: "border-box" }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>{personal.name || "YOUR NAME"}</div>
        <div style={{ height: 2, background: "#1a1a1a", margin: "8px 0 6px" }} />
        <div style={{ fontSize: 10.5, color: "#555", display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "3px 14px" }}>
          {contactParts.map((c) => <span key={c.kind}>{c.node}</span>)}
        </div>
        <div style={{ height: 1, background: "#1a1a1a", marginTop: 8 }} />
      </div>

      {objective && <ClassicSection title="Objective"><p style={{ fontSize: 12, lineHeight: 1.75, color: "#333" }}>{objective}</p></ClassicSection>}
      {summary && <ClassicSection title="Summary"><p style={{ fontSize: 12, lineHeight: 1.75, color: "#333" }}>{summary}</p></ClassicSection>}

      {experience.length > 0 && (
        <ClassicSection title="Professional Experience">
          {experience.map(exp => !exp.company && !exp.role ? null : (
            <div key={exp.id} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontWeight: 700, fontSize: 13 }}>{exp.company}</span>
                <span style={{ fontSize: 10.5, color: "#555" }}>{exp.start}{(exp.start && (exp.end || exp.current)) ? " – " : ""}{exp.current ? "Present" : exp.end}</span>
              </div>
              <div style={{ fontStyle: "italic", fontSize: 11.5, color: "#444", marginBottom: 4 }}>{exp.role}</div>
              {exp.description && <div style={{ fontSize: 11.5, lineHeight: 1.7 }}>{exp.description.split("\n").map((l, i) => <div key={i}>{l}</div>)}</div>}
            </div>
          ))}
        </ClassicSection>
      )}

      {education.length > 0 && (
        <ClassicSection title="Education">
          {education.map(edu => !edu.school ? null : (
            <div key={edu.id} style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{edu.school}</div>
                <div style={{ fontStyle: "italic", fontSize: 11.5, color: "#444" }}>
                  {[edu.degree, edu.field ? `— ${edu.field}` : "", edu.gpa ? `| GPA: ${edu.gpa}` : ""].filter(Boolean).join(" ")}
                </div>
              </div>
              <div style={{ fontSize: 10.5, color: "#555", flexShrink: 0, marginLeft: 12 }}>{edu.start}{edu.start && edu.end ? " – " : ""}{edu.end}</div>
            </div>
          ))}
        </ClassicSection>
      )}

      {projects.length > 0 && (
        <ClassicSection title="Projects">
          {projects.map(proj => !proj.name ? null : (
            <div key={proj.id} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: "0 8px" }}>
                <span style={{ fontWeight: 700, fontSize: 13 }}>{proj.name}</span>
                {proj.tech && <span style={{ fontSize: 11, color: "#555", fontStyle: "italic" }}>{proj.tech}</span>}
                {projectLinks(proj).length > 0 && <span style={{ fontSize: 10, color: "#555" }}><ProjectLinks proj={proj} /></span>}
              </div>
              {proj.description && <div style={{ fontSize: 11.5, lineHeight: 1.7, color: "#333", marginTop: 2 }}>{proj.description}</div>}
            </div>
          ))}
        </ClassicSection>
      )}

      <div style={{ display: "flex", gap: 36, marginTop: 4 }}>
        {skillList.length > 0 && (
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 5, borderBottom: "1px solid #1a1a1a", paddingBottom: 4 }}>Skills</div>
            <div style={{ fontSize: 11.5, lineHeight: 1.8, color: "#333" }}>{skillList.join(" · ")}</div>
          </div>
        )}
        {certifications.length > 0 && (
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 5, borderBottom: "1px solid #1a1a1a", paddingBottom: 4 }}>Certifications</div>
            {certifications.map(c => c.name ? (
              <div key={c.id} style={{ fontSize: 11.5, marginBottom: 3 }}>
                <span style={{ fontWeight: 600 }}>{c.name}</span>
                {c.issuer && <span style={{ color: "#555" }}> — {c.issuer}</span>}
                {c.year && <span style={{ color: "#777" }}> ({c.year})</span>}
                <span style={{ color: "#555" }}><CertLink cert={c} prefix=" · " /></span>
              </div>
            ) : null)}
          </div>
        )}
      </div>

      {achievements.length > 0 && (
        <ClassicSection title="Achievements">
          {achievements.map(a => a.title ? (
            <div key={a.id} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontWeight: 700, fontSize: 12 }}>{a.title}</span>
                {a.year && <span style={{ fontSize: 10.5, color: "#777" }}>{a.year}</span>}
              </div>
              {a.description && <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.65 }}>{a.description}</div>}
            </div>
          ) : null)}
        </ClassicSection>
      )}

      {(strengthList.length > 0 || languageList.length > 0 || hobbyList.length > 0) && (
        <div style={{ display: "flex", gap: 36, marginTop: 4 }}>
          {strengthList.length > 0 && (
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 5, borderBottom: "1px solid #1a1a1a", paddingBottom: 4 }}>Strengths</div>
              <div style={{ fontSize: 11.5, lineHeight: 1.8, color: "#333" }}>{strengthList.join(" · ")}</div>
            </div>
          )}
          {languageList.length > 0 && (
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 5, borderBottom: "1px solid #1a1a1a", paddingBottom: 4 }}>Languages</div>
              <div style={{ fontSize: 11.5, lineHeight: 1.8, color: "#333" }}>{languageList.join(" · ")}</div>
            </div>
          )}
          {hobbyList.length > 0 && (
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 5, borderBottom: "1px solid #1a1a1a", paddingBottom: 4 }}>Interests</div>
              <div style={{ fontSize: 11.5, lineHeight: 1.8, color: "#333" }}>{hobbyList.join(" · ")}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
function ClassicSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>{title}</div>
      <div style={{ borderTop: "1px solid #1a1a1a", paddingTop: 8 }}>{children}</div>
    </div>
  )
}

// ─── Template 3: Minimal (clean, indigo accents) ──────────────────────────────
function MinimalTemplate({ data }: { data: ResumeData }) {
  const { personal, objective, summary, experience, education, projects, skills, strengths, languages, hobbies, certifications, achievements } = data
  const skillList      = skills.split(",").map(s => s.trim()).filter(Boolean)
  const strengthList   = strengths.split(",").map(s => s.trim()).filter(Boolean)
  const languageList   = languages.split(",").map(s => s.trim()).filter(Boolean)
  const hobbyList      = hobbies.split(",").map(s => s.trim()).filter(Boolean)

  return (
    <div style={{ width: 794, minHeight: 1123, fontFamily: "'Helvetica Neue', Arial, sans-serif", background: "white", color: "#111", padding: "52px 60px", fontSize: 12, boxSizing: "border-box" }}>
      {/* Header */}
      <div style={{ marginBottom: 28, borderLeft: "4px solid #6366f1", paddingLeft: 16 }}>
        <div style={{ fontSize: 30, fontWeight: 300, letterSpacing: "-0.01em", color: "#111" }}>{personal.name || "Your Name"}</div>
        {experience[0]?.role && <div style={{ fontSize: 13, color: "#6366f1", marginTop: 3, fontWeight: 500 }}>{experience[0].role}</div>}
        <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: "2px 18px", fontSize: 10.5, color: "#888" }}>
          {contactItems(personal).map((c) => <span key={c.kind}>{c.node}</span>)}
        </div>
      </div>

      {objective && (
        <MinSection title="Objective">
          <p style={{ fontSize: 12, lineHeight: 1.85, color: "#444", maxWidth: "95%" }}>{objective}</p>
        </MinSection>
      )}
      {summary && (
        <MinSection title="Summary">
          <p style={{ fontSize: 12, lineHeight: 1.85, color: "#444", maxWidth: "95%" }}>{summary}</p>
        </MinSection>
      )}

      {experience.length > 0 && (
        <MinSection title="Experience">
          {experience.map(exp => !exp.company && !exp.role ? null : (
            <div key={exp.id} style={{ display: "flex", gap: 20, marginBottom: 16 }}>
              <div style={{ width: 110, flexShrink: 0, fontSize: 10, color: "#999", paddingTop: 2, lineHeight: 1.5 }}>
                {exp.start}{(exp.start && (exp.end || exp.current)) ? "–" : ""}{exp.current ? "Now" : exp.end}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: "#111" }}>{exp.role}</div>
                <div style={{ fontSize: 11.5, color: "#6366f1", marginBottom: 3, fontWeight: 500 }}>{exp.company}</div>
                {exp.description && <div style={{ fontSize: 11, color: "#444", lineHeight: 1.7 }}>{exp.description.split("\n").map((l, i) => <div key={i}>{l}</div>)}</div>}
              </div>
            </div>
          ))}
        </MinSection>
      )}

      {education.length > 0 && (
        <MinSection title="Education">
          {education.map(edu => !edu.school ? null : (
            <div key={edu.id} style={{ display: "flex", gap: 20, marginBottom: 12 }}>
              <div style={{ width: 110, flexShrink: 0, fontSize: 10, color: "#999", paddingTop: 2 }}>
                {edu.start}{edu.start && edu.end ? "–" : ""}{edu.end}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{edu.school}</div>
                <div style={{ fontSize: 11.5, color: "#555" }}>
                  {[edu.degree, edu.field ? `· ${edu.field}` : "", edu.gpa ? `· GPA ${edu.gpa}` : ""].filter(Boolean).join(" ")}
                </div>
              </div>
            </div>
          ))}
        </MinSection>
      )}

      {projects.length > 0 && (
        <MinSection title="Projects">
          {projects.map(proj => !proj.name ? null : (
            <div key={proj.id} style={{ display: "flex", gap: 20, marginBottom: 12 }}>
              <div style={{ width: 110, flexShrink: 0, fontSize: 10, color: "#6366f1", paddingTop: 2, lineHeight: 1.5 }}>{proj.tech}</div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>
                  {proj.name}
                  {projectLinks(proj).length > 0 && <span style={{ fontWeight: 400, fontSize: 10, color: "#888", marginLeft: 8 }}><ProjectLinks proj={proj} /></span>}
                </div>
                {proj.description && <div style={{ fontSize: 11, color: "#444", lineHeight: 1.7, marginTop: 2 }}>{proj.description}</div>}
              </div>
            </div>
          ))}
        </MinSection>
      )}

      {skillList.length > 0 && (
        <MinSection title="Skills">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px 10px" }}>
            {skillList.map((s, i) => (
              <span key={i} style={{ fontSize: 11, color: "#333", background: "#f5f5f7", padding: "2px 10px", borderRadius: 20, border: "1px solid #e5e5e5" }}>{s}</span>
            ))}
          </div>
        </MinSection>
      )}

      {certifications.length > 0 && (
        <MinSection title="Certifications">
          {certifications.map(c => c.name ? (
            <div key={c.id} style={{ fontSize: 12, marginBottom: 4 }}>
              <span style={{ fontWeight: 600 }}>{c.name}</span>
              {c.issuer && <span style={{ color: "#666" }}>, {c.issuer}</span>}
              {c.year && <span style={{ color: "#999" }}> ({c.year})</span>}
              <span style={{ color: "#888" }}><CertLink cert={c} prefix=" · " /></span>
            </div>
          ) : null)}
        </MinSection>
      )}

      {achievements.length > 0 && (
        <MinSection title="Achievements">
          {achievements.map(a => a.title ? (
            <div key={a.id} style={{ display: "flex", gap: 20, marginBottom: 10 }}>
              <div style={{ width: 110, flexShrink: 0, fontSize: 10, color: "#999", paddingTop: 2 }}>{a.year}</div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 12 }}>{a.title}</div>
                {a.description && <div style={{ fontSize: 11, color: "#444", lineHeight: 1.6 }}>{a.description}</div>}
              </div>
            </div>
          ) : null)}
        </MinSection>
      )}

      {strengthList.length > 0 && (
        <MinSection title="Strengths">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px 10px" }}>
            {strengthList.map((s, i) => (
              <span key={i} style={{ fontSize: 11, color: "#333", background: "#f5f5f7", padding: "2px 10px", borderRadius: 20, border: "1px solid #e5e5e5" }}>{s}</span>
            ))}
          </div>
        </MinSection>
      )}

      {(languageList.length > 0 || hobbyList.length > 0) && (
        <div style={{ display: "flex", gap: 40 }}>
          {languageList.length > 0 && (
            <MinSection title="Languages">
              <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.8 }}>{languageList.join(" · ")}</div>
            </MinSection>
          )}
          {hobbyList.length > 0 && (
            <MinSection title="Interests">
              <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.8 }}>{hobbyList.join(" · ")}</div>
            </MinSection>
          )}
        </div>
      )}
    </div>
  )
}
function MinSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#bbb", marginBottom: 10, paddingBottom: 5, borderBottom: "1px solid #ebebeb" }}>{title}</div>
      {children}
    </div>
  )
}

// ─── Template 4: Sharp (two-column, emerald accents) ─────────────────────────
function SharpTemplate({ data }: { data: ResumeData }) {
  const { personal, objective, summary, experience, education, projects, skills, strengths, languages, hobbies, certifications, achievements } = data
  const skillList      = skills.split(",").map(s => s.trim()).filter(Boolean)
  const strengthList   = strengths.split(",").map(s => s.trim()).filter(Boolean)
  const languageList   = languages.split(",").map(s => s.trim()).filter(Boolean)
  const hobbyList      = hobbies.split(",").map(s => s.trim()).filter(Boolean)
  const contactParts = contactItems(personal, ["phone", "location", "email"])

  return (
    <div style={{ width: 794, minHeight: 1123, fontFamily: "Arial, Helvetica, sans-serif", background: "white", color: "#111", fontSize: 12, boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
      {/* Full-width header */}
      <div style={{ background: "#0d1f1a", padding: "28px 36px 22px" }}>
        <div style={{ fontSize: 28, fontWeight: 700, color: "white", letterSpacing: "0.02em" }}>{personal.name || "Your Name"}</div>
        {experience[0]?.role && <div style={{ fontSize: 13, color: "#34d399", marginTop: 4, fontWeight: 500 }}>{experience[0].role}</div>}
        <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: "3px 20px", fontSize: 10.5, color: "#94a3b8" }}>
          {contactParts.map((c) => (
            <span key={c.kind} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#059669", display: "inline-block" }} />
              {c.node}
            </span>
          ))}
          {contactItems(personal, ["linkedin", "github", "website"]).map((c) => <span key={c.kind} style={{ color: "#94a3b8" }}>{c.node}</span>)}
        </div>
      </div>

      {/* Two-column body — fills the rest of the page (a fixed minHeight plus the header overflowed A4 onto a blank page 2) */}
      <div style={{ display: "flex", flex: 1 }}>
        {/* Left column */}
        <div style={{ width: 220, background: "#f0faf6", padding: "24px 18px", borderRight: "3px solid #059669", flexShrink: 0 }}>
          {skillList.length > 0 && (
            <SharpSection title="Skills" accent="#059669">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                {skillList.map((s, i) => (
                  <span key={i} style={{ fontSize: 10.5, background: "white", border: "1px solid #d1fae5", color: "#065f46", padding: "2px 8px", borderRadius: 3, fontWeight: 500 }}>{s}</span>
                ))}
              </div>
            </SharpSection>
          )}

          {education.length > 0 && (
            <SharpSection title="Education" accent="#059669">
              {education.map(edu => !edu.school ? null : (
                <div key={edu.id} style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 700, fontSize: 11.5, color: "#111" }}>{edu.school}</div>
                  <div style={{ fontSize: 10.5, color: "#444", marginTop: 1 }}>{[edu.degree, edu.field].filter(Boolean).join(", ")}</div>
                  <div style={{ fontSize: 10, color: "#888", marginTop: 1 }}>{[edu.start && edu.end ? `${edu.start} – ${edu.end}` : (edu.start || edu.end), edu.gpa ? `GPA: ${edu.gpa}` : ""].filter(Boolean).join(" · ")}</div>
                </div>
              ))}
            </SharpSection>
          )}

          {certifications.length > 0 && (
            <SharpSection title="Certifications" accent="#059669">
              {certifications.map(c => c.name ? (
                <div key={c.id} style={{ marginBottom: 8 }}>
                  <div style={{ fontWeight: 600, fontSize: 11, color: "#111" }}>{c.name}</div>
                  <div style={{ fontSize: 10, color: "#666" }}>{[c.issuer, c.year].filter(Boolean).join(" · ")}<CertLink cert={c} prefix={c.issuer || c.year ? " · " : ""} /></div>
                </div>
              ) : null)}
            </SharpSection>
          )}

          {strengthList.length > 0 && (
            <SharpSection title="Strengths" accent="#059669">
              {strengthList.map((s, i) => <div key={i} style={{ fontSize: 10.5, color: "#333", marginBottom: 3 }}>· {s}</div>)}
            </SharpSection>
          )}

          {languageList.length > 0 && (
            <SharpSection title="Languages" accent="#059669">
              {languageList.map((l, i) => <div key={i} style={{ fontSize: 10.5, color: "#333", marginBottom: 3 }}>· {l}</div>)}
            </SharpSection>
          )}

          {hobbyList.length > 0 && (
            <SharpSection title="Interests" accent="#059669">
              <div style={{ fontSize: 10.5, color: "#555", lineHeight: 1.7 }}>{hobbyList.join(" · ")}</div>
            </SharpSection>
          )}
        </div>

        {/* Right column */}
        <div style={{ flex: 1, padding: "24px 28px" }}>
          {objective && (
            <SharpSection title="Objective" accent="#059669">
              <p style={{ fontSize: 12, lineHeight: 1.75, color: "#333" }}>{objective}</p>
            </SharpSection>
          )}
          {summary && (
            <SharpSection title="Summary" accent="#059669">
              <p style={{ fontSize: 12, lineHeight: 1.75, color: "#333" }}>{summary}</p>
            </SharpSection>
          )}

          {experience.length > 0 && (
            <SharpSection title="Experience" accent="#059669">
              {experience.map(exp => !exp.company && !exp.role ? null : (
                <div key={exp.id} style={{ marginBottom: 14, paddingLeft: 10, borderLeft: "2px solid #d1fae5" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{exp.role}</div>
                    <div style={{ fontSize: 10, color: "#64748b", flexShrink: 0, marginLeft: 8 }}>
                      {exp.start}{(exp.start && (exp.end || exp.current)) ? " – " : ""}{exp.current ? "Present" : exp.end}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: "#059669", fontWeight: 600, marginBottom: 3 }}>{exp.company}</div>
                  {exp.description && <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.65 }}>{exp.description.split("\n").map((l, i) => <div key={i}>{l}</div>)}</div>}
                </div>
              ))}
            </SharpSection>
          )}

          {projects.length > 0 && (
            <SharpSection title="Projects" accent="#059669">
              {projects.map(proj => !proj.name ? null : (
                <div key={proj.id} style={{ marginBottom: 11 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{proj.name}</span>
                    {proj.tech && <span style={{ fontSize: 10, color: "#059669", fontWeight: 600 }}>{proj.tech}</span>}
                  </div>
                  {projectLinks(proj).length > 0 && <div style={{ fontSize: 10, color: "#059669", marginBottom: 2 }}><ProjectLinks proj={proj} /></div>}
                  {proj.description && <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.65 }}>{proj.description}</div>}
                </div>
              ))}
            </SharpSection>
          )}

          {achievements.length > 0 && (
            <SharpSection title="Achievements" accent="#059669">
              {achievements.map(a => a.title ? (
                <div key={a.id} style={{ marginBottom: 10, paddingLeft: 10, borderLeft: "2px solid #d1fae5" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <div style={{ fontWeight: 700, fontSize: 12 }}>{a.title}</div>
                    {a.year && <div style={{ fontSize: 10, color: "#64748b", flexShrink: 0, marginLeft: 8 }}>{a.year}</div>}
                  </div>
                  {a.description && <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.65 }}>{a.description}</div>}
                </div>
              ) : null)}
            </SharpSection>
          )}
        </div>
      </div>
    </div>
  )
}
function SharpSection({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: accent, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{ width: 16, height: 2, background: accent }} />
        {title}
      </div>
      {children}
    </div>
  )
}

// ─── Template 5: Elegant (gradient header, amber accents) ────────────────────
function ElegantTemplate({ data }: { data: ResumeData }) {
  const { personal, objective, summary, experience, education, projects, skills, strengths, languages, hobbies, certifications, achievements } = data
  const skillList      = skills.split(",").map(s => s.trim()).filter(Boolean)
  const strengthList   = strengths.split(",").map(s => s.trim()).filter(Boolean)
  const languageList   = languages.split(",").map(s => s.trim()).filter(Boolean)
  const hobbyList      = hobbies.split(",").map(s => s.trim()).filter(Boolean)

  return (
    <div style={{ width: 794, minHeight: 1123, fontFamily: "'Georgia', 'Times New Roman', serif", background: "white", color: "#1a1a1a", fontSize: 12, boxSizing: "border-box" }}>
      {/* Gradient header */}
      <div style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)", padding: "36px 44px 30px", position: "relative", overflow: "hidden" }}>
        {/* Decorative circle */}
        <div style={{ position: "absolute", right: -40, top: -40, width: 180, height: 180, borderRadius: "50%", background: "rgba(217,119,6,0.12)" }} />
        <div style={{ position: "absolute", right: 30, bottom: -30, width: 100, height: 100, borderRadius: "50%", background: "rgba(217,119,6,0.08)" }} />

        <div style={{ fontSize: 32, fontWeight: 700, color: "white", letterSpacing: "0.03em", fontFamily: "Georgia, serif" }}>{personal.name || "Your Name"}</div>
        {experience[0]?.role && (
          <div style={{ fontSize: 14, color: "#fbbf24", marginTop: 5, fontStyle: "italic", fontWeight: 400 }}>{experience[0].role}</div>
        )}
        {/* Divider */}
        <div style={{ width: 60, height: 2, background: "#d97706", margin: "12px 0" }} />
        {/* Contact row */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 22px", fontSize: 10.5, color: "#cbd5e1" }}>
          {contactItems(personal).map((c) => <span key={c.kind}>{c.node}</span>)}
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "30px 44px" }}>
        {objective && (
          <ElegantSection title="Objective">
            <p style={{ fontSize: 12.5, lineHeight: 1.85, color: "#444", fontStyle: "italic" }}>{objective}</p>
          </ElegantSection>
        )}
        {summary && (
          <ElegantSection title="Summary">
            <p style={{ fontSize: 12.5, lineHeight: 1.85, color: "#444", fontStyle: "italic" }}>{summary}</p>
          </ElegantSection>
        )}

        {/* Two-col: Experience (left 60%) + Skills/Certs (right 38%) */}
        <div style={{ display: "flex", gap: 32, alignItems: "flex-start" }}>
          <div style={{ flex: "0 0 58%" }}>
            {experience.length > 0 && (
              <ElegantSection title="Experience">
                {experience.map(exp => !exp.company && !exp.role ? null : (
                  <div key={exp.id} style={{ marginBottom: 15 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{exp.role}</div>
                        <div style={{ fontSize: 11.5, color: "#d97706", fontWeight: 600 }}>{exp.company}</div>
                      </div>
                      <div style={{ fontSize: 10, color: "#888", flexShrink: 0, marginLeft: 8, fontFamily: "Arial, sans-serif" }}>
                        {exp.start}{(exp.start && (exp.end || exp.current)) ? " – " : ""}{exp.current ? "Present" : exp.end}
                      </div>
                    </div>
                    {exp.description && <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.7, marginTop: 4 }}>{exp.description.split("\n").map((l, i) => <div key={i}>{l}</div>)}</div>}
                  </div>
                ))}
              </ElegantSection>
            )}

            {projects.length > 0 && (
              <ElegantSection title="Projects">
                {projects.map(proj => !proj.name ? null : (
                  <div key={proj.id} style={{ marginBottom: 11 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{proj.name}{proj.tech && <span style={{ fontWeight: 400, fontSize: 10.5, color: "#888", marginLeft: 8, fontFamily: "Arial, sans-serif" }}>{proj.tech}</span>}</div>
                    {projectLinks(proj).length > 0 && <div style={{ fontSize: 10, color: "#b45309", fontFamily: "Arial, sans-serif" }}><ProjectLinks proj={proj} /></div>}
                    {proj.description && <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.7, marginTop: 2 }}>{proj.description}</div>}
                  </div>
                ))}
              </ElegantSection>
            )}
          </div>

          <div style={{ flex: 1 }}>
            {education.length > 0 && (
              <ElegantSection title="Education">
                {education.map(edu => !edu.school ? null : (
                  <div key={edu.id} style={{ marginBottom: 12 }}>
                    <div style={{ fontWeight: 700, fontSize: 12.5 }}>{edu.school}</div>
                    <div style={{ fontSize: 11, color: "#555", fontStyle: "italic" }}>{[edu.degree, edu.field].filter(Boolean).join(", ")}</div>
                    <div style={{ fontSize: 10, color: "#999", fontFamily: "Arial, sans-serif", marginTop: 1 }}>{edu.start}{edu.start && edu.end ? ` – ${edu.end}` : ""}{edu.gpa ? ` · GPA ${edu.gpa}` : ""}</div>
                  </div>
                ))}
              </ElegantSection>
            )}

            {skillList.length > 0 && (
              <ElegantSection title="Skills">
                <div style={{ fontFamily: "Arial, sans-serif" }}>
                  {skillList.map((s, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                      <div style={{ width: 5, height: 5, background: "#d97706", transform: "rotate(45deg)", flexShrink: 0 }} />
                      <span style={{ fontSize: 11.5, color: "#333" }}>{s}</span>
                    </div>
                  ))}
                </div>
              </ElegantSection>
            )}

            {certifications.length > 0 && (
              <ElegantSection title="Certifications">
                {certifications.map(c => c.name ? (
                  <div key={c.id} style={{ marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: 11.5 }}>{c.name}</div>
                    <div style={{ fontSize: 10.5, color: "#666", fontFamily: "Arial, sans-serif" }}>{[c.issuer, c.year].filter(Boolean).join(" · ")}<CertLink cert={c} prefix={c.issuer || c.year ? " · " : ""} /></div>
                  </div>
                ) : null)}
              </ElegantSection>
            )}

            {achievements.length > 0 && (
              <ElegantSection title="Achievements">
                {achievements.map(a => a.title ? (
                  <div key={a.id} style={{ marginBottom: 9 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <span style={{ fontWeight: 700, fontSize: 11.5 }}>{a.title}</span>
                      {a.year && <span style={{ fontSize: 10, color: "#999", fontFamily: "Arial, sans-serif" }}>{a.year}</span>}
                    </div>
                    {a.description && <div style={{ fontSize: 11, color: "#555", lineHeight: 1.65, fontFamily: "Arial, sans-serif" }}>{a.description}</div>}
                  </div>
                ) : null)}
              </ElegantSection>
            )}

            {strengthList.length > 0 && (
              <ElegantSection title="Strengths">
                <div style={{ fontFamily: "Arial, sans-serif" }}>
                  {strengthList.map((s, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4 }}>
                      <div style={{ width: 5, height: 5, background: "#d97706", transform: "rotate(45deg)", flexShrink: 0 }} />
                      <span style={{ fontSize: 11.5, color: "#333" }}>{s}</span>
                    </div>
                  ))}
                </div>
              </ElegantSection>
            )}

            {languageList.length > 0 && (
              <ElegantSection title="Languages">
                <div style={{ fontSize: 11.5, color: "#444", lineHeight: 1.8, fontFamily: "Arial, sans-serif" }}>{languageList.join(" · ")}</div>
              </ElegantSection>
            )}

            {hobbyList.length > 0 && (
              <ElegantSection title="Interests">
                <div style={{ fontSize: 11.5, color: "#555", lineHeight: 1.8, fontStyle: "italic" }}>{hobbyList.join(", ")}</div>
              </ElegantSection>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
function ElegantSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#1a1a2e" }}>{title}</span>
        <div style={{ flex: 1, height: 1, background: "linear-gradient(to right, #d97706, transparent)" }} />
      </div>
      {children}
    </div>
  )
}

// ─── Template renderer map ────────────────────────────────────────────────────
export const RENDERERS: Record<TemplateId, (p: { data: ResumeData }) => React.ReactElement> = {
  ats: AtsTemplate,
  modern: ModernTemplate, classic: ClassicTemplate, minimal: MinimalTemplate, sharp: SharpTemplate, elegant: ElegantTemplate,
  azurill: AzurillTemplate, ditgar: DitgarTemplate, pikachu: PikachuTemplate, porygon: PorygonTemplate,
}

export const templateLabel = (id: string) => TEMPLATES.find((t) => t.id === id)?.label ?? id
