import type { Metadata } from "next"
import Link from "next/link"
import { LegalPage } from "@/components/legal-page"
import { LEGAL } from "@/lib/legal"

export const metadata: Metadata = {
  title: `Delete your account | ${LEGAL.product}`,
  description: `How to delete your ${LEGAL.product} account and the data linked to it.`,
}

const subject = encodeURIComponent(`Delete my ${LEGAL.product} account`)
const body = encodeURIComponent(`Please delete my ${LEGAL.product} account and its data.\n\nAccount email: `)

export default function DeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your account"
      current="/delete-account"
      summary={`You can ask us to delete your ${LEGAL.product} account and its data at any time, from the app or from this page. This applies to the ${LEGAL.product} website and the ${LEGAL.product} Android app.`}
    >
      <h2 id="how">1. How to ask</h2>
      <ul>
        <li>
          <strong>In the app:</strong> Me → Account → <em>Delete my account</em> (students), or Account → <em>Delete account</em> (college staff).
        </li>
        <li>
          <strong>By email:</strong>{" "}
          <a href={`mailto:${LEGAL.privacyEmail}?subject=${subject}&body=${body}`}>{LEGAL.privacyEmail}</a>, from the email
          address you sign in with, with the subject &ldquo;Delete my {LEGAL.product} account&rdquo;.
        </li>
      </ul>
      <p>We may ask you to confirm it is you before deleting anything. We reply by email once it is done.</p>

      <h2 id="deleted">2. What is deleted</h2>
      <ul>
        <li>Your profile, career profile, resumes and public portfolio.</li>
        <li>Your learning and practice progress, points, streaks, certificates and AI interview transcripts.</li>
        <li>Your job applications and tracker, your CareerEzi job email and the emails it received.</li>
        <li>Devices registered for notifications.</li>
      </ul>

      <h2 id="kept">3. What may be kept</h2>
      <ul>
        <li>
          Security and access logs, for at least one year as the law requires, then deleted.
        </li>
        <li>
          Placement records your college holds about you (for example, offers recorded by its placement office) belong to your
          college. Ask your college&apos;s placement office about those.
        </li>
      </ul>
      <p>
        Full details are in our <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </LegalPage>
  )
}
