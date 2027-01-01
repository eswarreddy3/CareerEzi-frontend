import type { Metadata } from "next"
import Link from "next/link"
import { LegalPage, LegalTable, ContactBlock } from "@/components/legal-page"
import { LEGAL } from "@/lib/legal"

export const metadata: Metadata = {
  title: `Privacy Policy | ${LEGAL.product}`,
  description: `How ${LEGAL.product} collects, uses, shares and protects your personal data.`,
}

// Keep this page in step with what the code actually does. If you add a data
// field, a third-party processor, or a new use of data, update the tables below.
export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      current="/privacy"
      summary={`${LEGAL.product} is a placement-preparation platform that colleges provide to their students. This notice explains what personal data we hold, why, who we share it with, how long we keep it, and how you can access, correct or erase it, or withdraw consent. It is issued under the Digital Personal Data Protection Act, 2023 ("DPDP Act"), the Digital Personal Data Protection Rules, 2025, and the Information Technology Act, 2000 and the rules made under it.`}
    >
      <h2 id="who">1. Who we are</h2>
      <p>
        {LEGAL.product} ({LEGAL.website}) is operated by {LEGAL.entity}, {LEGAL.address} (&quot;we&quot;, &quot;us&quot;).
        For the processing described here we are the <strong>Data Fiduciary</strong> under the DPDP Act.
      </p>
      <p>
        Your college (the &quot;Institution&quot;) creates your account and decides to use {LEGAL.product} for its
        training and placement activities. The Institution is separately responsible for the data it gives us
        and for how its own staff use the reports they can see on the platform. Where we act only on the
        Institution&apos;s instructions, we do so under a written agreement with it.
      </p>

      <h2 id="data">2. Personal data we collect</h2>
      <h3>2.1 Provided by your Institution when your account is created</h3>
      <ul>
        <li>Name, college email address, college, branch, section, roll number and year of passing out.</li>
        <li>
          Academic record used for placement eligibility: 10th and 12th percentage, CGPA, active backlogs,
          backlog history, gap years, placement status, admission category, and an emergency contact.
        </li>
      </ul>
      <h3>2.2 Provided by you</h3>
      <ul>
        <li>Password (stored only as a one-way bcrypt hash; we cannot read it).</li>
        <li>Optional profile details: phone number, date of birth, gender, profile picture (an uploaded photo is cropped and stored at 400&times;400 pixels), LinkedIn and GitHub links, and a public username.</li>
        <li>
          Career Profile content: headline, about text, location, whether you are open to work, personal website,
          languages, strengths and hobbies; education (institution, board or university, course, dates and score);
          projects (description, links, skills, team size and role, dates); internships and work experience;
          skills; achievements; and certificates from other providers. Each item can be shown on or hidden from your
          public portfolio, and education scores have their own show/hide setting.
        </li>
        <li>Public portfolio design choices (layout, colour, font, section order and visibility) and, if you upload one, a cover banner image (cropped and stored at 1600&times;400 pixels; replaced or deleted when you change it).</li>
        <li>Resume Builder settings: the template, your career objective, which Career Profile items to include and in what order, any wording you change for a resume only, and items you add to a resume only. When you finalize a resume we keep a frozen copy of it (its content, design and ATS score) for job applications and, if you choose, your public portfolio; on the public copy your email and phone are hidden unless you turn them on. Your existing resume content is copied into your Career Profile the first time you open it, hidden from your public portfolio until you choose to show it.</li>
        <li>Usernames for coding platforms you choose to connect (GitHub, LeetCode, HackerRank).</li>
        <li>Autofill answers, if you use the CareerEzi Autofill browser extension: notice period, current and expected CTC, whether you are allowed to work in India or need sponsorship, willingness to relocate, sign a service bond or work shifts, earliest start date, preferred locations, how you heard about a job; your address, PIN code, country and (if different) permanent address; father&apos;s or guardian&apos;s name, alternate phone, nationality, preferred first name and pronouns. Answers to voluntary questions (gender, date of birth, reservation category, disability, veteran status, ethnicity) are filled only if you turn that on, and disability, veteran status and ethnicity are stored only if you enter them. We never collect Aadhaar, PAN, passport or bank details for autofill. The extension also uses your languages, coding-platform profile links, certifications, college, roll number and education gap from your existing profile. The extension fills job application forms in your own browser from your finalized resume (or Career Profile) and these answers. It does not send us the pages you visit or what you type into forms. When a page is a job posting, it sends us the posting&apos;s link, title, company and description (text the employer published) to score your finalized resume against it; we use the text for that answer and do not store it. On an application form it sends only the form&apos;s link and job title, to show your resume score there. When you click Apply on a CareerEzi job, our website tells the extension which job it was (in your browser), so the form that opens is scored against that job and tracked as the same application. When it fills a form, it sends us that job&apos;s link, title and company to add it to your application tracker as not yet confirmed; it is confirmed when a confirmation page follows your submit or you tell the extension you applied. To let you pick which resume to attach, the resume builder and the Autofill Extension page also store a copy of each of your resumes with us. After you submit, it may offer to save your answers to questions it couldn&apos;t fill, so it can fill similar questions later; an answer is sent to us and stored only if you click Save, and you can edit or delete saved answers on the Autofill Extension page. Answers that look like ID or bank numbers, answers to company-specific questions such as &ldquo;why do you want to join us&rdquo;, and agreement or consent boxes are refused; the extension never ticks an agreement for you. If you turn on AI in the extension, the wording and answer choices of questions it couldn&apos;t fill are sent to us and, with facts from your resume, Career Profile and autofill answers (education, skills, projects, experience, city, notice period, expected CTC and similar, never your name or contact details), to our AI provider, to find answers your own facts support; they are marked in the form for you to check. Questions about gender, caste, disability, health, family, work permits, criminal record, ID and bank numbers, and agreements are never sent to the AI provider. If you ask for a draft of a longer answer, the question, the job&apos;s details and your resume facts are sent in the same way, and the draft goes into the form only when you click to use it. We do not keep the questions or drafts in your account; the AI&apos;s matched answers are kept for up to 7 days so the same page isn&apos;t asked twice. You can turn AI off at any time from the extension&apos;s toolbar menu. If you click &ldquo;This page didn&apos;t fill properly&rdquo;, we store the page&apos;s address (without the part after &ldquo;?&rdquo;), the wording of the questions left empty and how many fields were filled, linked to your account, so we can fix that site; never your answers. It never submits a form for you.</li>
        <li>Posts, comments and likes on your college feed; feedback you send us; off-campus offers and profile-correction requests you submit to your Institution; placement-drive registrations; jobs you apply to through CareerEzi or add to your application tracker, with the status, dates and notes you record (your Institution's placement staff can see the applications and statuses, not your notes).</li>
        <li>Your CareerEzi job email: an address we give you, and the emails that reach it (sender, subject and message, kept so you can read them in your Job inbox). If you set up a Gmail filter to forward job-related emails to it, Gmail decides which emails are forwarded using the keywords in that filter; we never get access to your Gmail account or any other email. We read the emails we receive only to tell which of your applications they are about and whether they confirm an application or invite you to a test or interview, then update your tracker. Emails sent straight to the address (not through your Gmail) are also forwarded to your personal email. When you add the address in Gmail, Google sends it a confirmation email; we use it only to confirm the forwarding for you. Whether you confirmed an application, and how (your answer or an employer email), is visible to your Institution&apos;s placement staff; the emails themselves are not.</li>
        <li>Messages sent through the contact form on our website (name, email, phone, message), including from people who do not have an account.</li>
      </ul>
      <h3>2.3 Created as you use the platform</h3>
      <ul>
        <li>Lesson progress, quiz (MCQ), assignment and aptitude attempts and scores, coding submissions and results, certificates earned.</li>
        <li>Exams: your answers, the code you write, run and submit, your marks and rank, when you started and finished, and notes such as leaving the exam tab, window, page or full screen, a blocked copy or paste, or the camera or microphone being off. Your code is run to check it, and may be compared with the code of other students in the same exam to find copies. The staff who conduct the exam and your Institution can see your results. While you write, your answers and code are also kept in your browser. If an exam needs the camera or microphone, they only have to be on: nothing is recorded or sent. In essay and spoken-English questions we keep what you write, or the text your browser heard you say (no audio is recorded or sent to us) with your speaking pace and pauses; these answers are sent to our AI provider to be marked, without your name, and the staff who conduct the exam may change the mark.</li>
        <li>Points, streaks, level, leaderboard rank and active-time statistics.</li>
        <li>
          AI features (&quot;Saarthi&quot;): job descriptions you paste into the resume ATS check, the requirements AI Job Assist reads from job postings, cover letters and messages it drafts for you, mock-interview transcripts (and code you type in a coding question), the resume facts you choose to give the mock interviewer (projects, skills, experience — never your contact details), interview reports and scores, and
          personalised study plans (including a company, job role or skill and the date you choose to prepare for,
          your answers and results in level checks, your study-reminder
          settings and the hour you usually study, worked out from your own activity), together with usage records
          (feature used, time, token count).
        </li>
        <li>Technical data: IP address, browser and device type, log-in times and security logs.</li>
      </ul>
      <h3>2.4 What we do not collect</h3>
      <ul>
        <li>
          <strong>Camera:</strong> in the AI interview room the camera is a self-view on your own screen only.
          No video or image is sent to or stored by us. To give on-screen tips (in frame, looking at the
          screen, lighting), a face-detection model runs inside your browser; your browser downloads it from
          public servers (jsDelivr and Google) the first time, and nothing is uploaded to them. Only summary
          percentages (for example &ldquo;in frame 92% of the time&rdquo;) and how often you left the tab are sent
          to us with your answers, to show on your interview report.
        </li>
        <li>
          <strong>Microphone:</strong> voice answers are converted to text by your web browser&apos;s built-in
          speech-recognition feature, and only the text reaches us. Depending on your browser, the browser
          vendor (for example Google for Chrome or Microsoft for Edge) may process the audio on its own servers
          under its own privacy policy. If you prefer, type your answers instead (in an AI interview; an exam&apos;s spoken-English questions must be spoken).
        </li>
        <li>We do not collect payment card or bank details. Fees, where charged, are paid by Institutions under a separate contract.</li>
        <li>We do not sell personal data and do not use it for third-party advertising.</li>
      </ul>

      <h2 id="purposes">3. Why we use your data</h2>
      <LegalTable>
        <table>
          <thead><tr><th>Purpose</th><th>Data used</th><th>Legal basis (DPDP Act)</th></tr></thead>
          <tbody>
            <tr><td>Creating and securing your account, sign-in, password reset</td><td>Identity, email, password hash, technical data</td><td>Consent; legitimate use (s.7) for security</td></tr>
            <tr><td>Delivering courses, practice, assessments, coding and certificates</td><td>Account, learning and assessment data</td><td>Consent</td></tr>
            <tr><td>Placement drives, eligibility checks and placement reports for your Institution</td><td>Academic record, profile, drive registrations, offers</td><td>Consent; data provided voluntarily for this purpose (s.7(a))</td></tr>
            <tr><td>Leaderboards, college feed and gamification within your college</td><td>Name, avatar, points, streaks, posts</td><td>Consent</td></tr>
            <tr><td>AI mock interviews and study plans</td><td>Your answers, course and assessment progress</td><td>Consent (only when you start the feature)</td></tr>
            <tr><td>Marking exam essays and spoken-English answers with AI</td><td>The question and the text of your answer, your speaking pace and pauses</td><td>Consent</td></tr>
            <tr><td>Public portfolio and certificate verification</td><td>Only the fields you choose to show</td><td>Consent (off by default)</td></tr>
            <tr><td>Study reminders on the CareerEzi app (one a day, at your usual study time)</td><td>Your study plan, reminder settings, usual study hour, device push token</td><td>Consent; turn them off on My Plan</td></tr>
            <tr><td>Service emails (activation, reset, reminders)</td><td>Name, email, notification preferences</td><td>Consent; you can turn reminders off in Profile → Settings</td></tr>
            <tr><td>Answering enquiries</td><td>Contact-form details</td><td>Consent</td></tr>
            <tr><td>Improving the service, fraud and abuse prevention, legal compliance</td><td>Usage and technical data</td><td>Legitimate uses (s.7); compliance with law</td></tr>
          </tbody>
        </table>
      </LegalTable>
      <p>We use automated scoring to grade assessments and AI to give interview feedback. These are practice aids; they are not used to make placement or hiring decisions about you without human review by your Institution.</p>

      <h2 id="sharing">4. Who we share data with</h2>
      <ul>
        <li><strong>Your Institution</strong> — its authorised administrators see your profile, academic record, progress, scores, placement activity and reports so they can run training and placements.</li>
        <li><strong>Other students in your college</strong> — see your name, avatar, leaderboard position and anything you post on the college feed.</li>
        <li><strong>The public</strong> — only if you switch on your public portfolio, and only what it displays. Certificates can be verified by anyone who has the certificate ID or QR code.</li>
        <li><strong>Recruiters</strong> — only when your Institution shares your details for a placement drive you registered for.</li>
      </ul>
      <p>We use the following service providers (Data Processors), bound by contract to use the data only to provide their service to us:</p>
      <LegalTable>
        <table>
          <thead><tr><th>Provider</th><th>Purpose</th><th>Data</th><th>Location</th></tr></thead>
          <tbody>
            <tr><td>Cloud hosting (Amazon Web Services; Vercel)</td><td>Running our servers, database and website</td><td>All platform data</td><td>India and/or outside India, depending on the hosting region</td></tr>
            <tr><td>OpenAI</td><td>AI interviews, study plans, the resume ATS check (job match, &ldquo;Improve with AI&rdquo; and tailoring a resume to a job), AI Job Assist (reading job postings, drafting cover letters and referral messages, and answering or drafting answers to job form questions in the Autofill extension) and marking exam essays and spoken answers</td><td>Interview answers, your first name and learning progress; the text of exam essays and spoken answers (without your name); for the resume and job tools, job descriptions, job form questions, and your resume content (education, skills, projects, experience) and, for form questions, details such as your city, notice period and expected CTC. Your name, email, phone and links are not sent with resume content</td><td>USA</td></tr>
            <tr><td>Brevo</td><td>Sending emails, and receiving the emails employers send to your CareerEzi job email</td><td>Name and email address; emails that reach your job email, including those your Gmail filter forwards (sender, subject, message)</td><td>EU</td></tr>
            <tr><td>Expo (push notification service)</td><td>Delivering notifications to the CareerEzi mobile app</td><td>Your device&apos;s push token and the notification text (for example your next study step)</td><td>USA</td></tr>
            <tr><td>Google Analytics; Vercel Analytics</td><td>Website usage statistics</td><td>Pages viewed, device and approximate location (see the <Link href="/cookies">Cookie Policy</Link>)</td><td>USA</td></tr>
            <tr><td>GitHub, LeetCode, HackerRank</td><td>Fetching your public coding statistics</td><td>Only the username you connect</td><td>USA / various</td></tr>
          </tbody>
        </table>
      </LegalTable>
      <p>
        We may also disclose data where required by law, court order or a lawful request from a government
        authority, or to protect the rights and safety of users. If our business is merged or transferred,
        your data may move to the successor, which will be bound by this policy.
      </p>

      <h2 id="transfers">5. Transfers outside India</h2>
      <p>
        Some of our providers store or process data outside India, as listed above. Section 16 of the DPDP Act
        permits this except to countries the Central Government restricts by notification; we will stop or
        relocate any transfer that becomes restricted. We choose providers that apply security safeguards at
        least as strong as those described in section 7.
      </p>

      <h2 id="retention">6. How long we keep data</h2>
      <ul>
        <li><strong>Account and learning data</strong> — while your account is active, and for up to 12 months after your Institution&apos;s contract ends or your account is deactivated, so that you can still obtain certificates and records. It is then erased or anonymised.</li>
        <li><strong>Certificate records</strong> — the ID, name, course and date are kept for as long as verification is offered, so third parties can confirm a genuine certificate.</li>
        <li><strong>AI interview transcripts</strong> — for as long as the account data above, or until you ask us to erase them (section 8).</li>
        <li><strong>Contact-form messages</strong> — up to 12 months after the enquiry is closed.</li>
        <li><strong>Security and access logs</strong> — at least one year, as required by the DPDP Rules, 2025, and then deleted.</li>
        <li>Data we are required to keep by law (for example, for tax or a legal dispute) is kept only for the period the law requires.</li>
      </ul>

      <h2 id="security">7. How we protect data</h2>
      <p>
        We follow reasonable security practices as required by section 8(5) of the DPDP Act and the IT
        (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011,
        including encryption in transit (HTTPS), hashed passwords, role-based access controls so that each
        Institution can see only its own students, short-lived access tokens, rate limiting and access logging.
        No system is perfectly secure. If a personal data breach occurs, we will inform affected users and the
        Data Protection Board of India without delay, as the DPDP Rules require, and report to CERT-In where
        applicable.
      </p>

      <h2 id="rights">8. Your rights</h2>
      <p>Under the DPDP Act you can:</p>
      <ul>
        <li><strong>Access</strong> a summary of the personal data we hold about you and how it is used, and the identities of those we have shared it with.</li>
        <li><strong>Correct or update</strong> inaccurate or incomplete data. You can edit most profile fields yourself; academic fields set by your Institution can be changed through a profile-correction request in the app.</li>
        <li><strong>Erase</strong> data that is no longer needed for its purpose, unless the law requires us to keep it.</li>
        <li><strong>Withdraw consent</strong> at any time, as easily as you gave it. Withdrawal does not affect processing already done. Some features, or the account itself, may stop working without the data they need.</li>
        <li><strong>Nominate</strong> another person to exercise your rights if you die or become incapable.</li>
        <li><strong>Raise a grievance</strong> with us, and then, if you are not satisfied, complain to the Data Protection Board of India.</li>
      </ul>
      <p>
        To exercise any right, email <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a> from your
        registered email address. We may need to confirm your identity. We will respond within 90 days at most,
        and usually much sooner. If your Institution holds the data in its own systems, we will help you raise
        the request with it.
      </p>

      <h2 id="children">9. Children</h2>
      <p>
        {LEGAL.product} is intended for college students aged 18 and over. If you are under 18, you may use it
        only with the verifiable consent of a parent or lawful guardian, obtained through your Institution as
        section 9 of the DPDP Act requires. We do not track the behaviour of, or target advertising to, users
        under 18. If we learn that we hold a minor&apos;s data without valid consent, we will delete it.
      </p>

      <h2 id="changes">10. Changes to this policy</h2>
      <p>
        We will update this page when our practices change and revise the &quot;Last updated&quot; date. For
        material changes, we will notify you in the app or by email and, where the law requires, ask for your
        consent again before the change applies to you.
      </p>

      <h2 id="contact">11. Contact us</h2>
      <p>For questions or complaints about this policy or how we handle your data, contact:</p>
      <ContactBlock />
      <p>
        We acknowledge complaints within 24 hours and aim to resolve them within 15 days. If you are not
        satisfied with our response, you may complain to the Data Protection Board of India.
      </p>
    </LegalPage>
  )
}
