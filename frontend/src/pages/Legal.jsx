import { MarketingFooter } from "../components/MarketingFooter";
import { ArrowLeft } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { PublicHeader } from "../components/ui";
const privacy = {
  eyebrow: "Privacy",
  title: "Your data, treated with care.",
  updated: "Updated December 2026",
  sections: [
    [
      "What we store",
      "Your profile details, groups, expenses, balances, settlements, and session information needed to run SplitMate.",
    ],
    [
      "How we use it",
      "Only to provide the shared-expense service, including calculating balances, showing activity, and keeping your account secure.",
    ],
    [
      "Security",
      "Passwords are hashed. Your browser stores a sign-in token. If you connect Google, we store your Google account identifier. We do not store payment card information.",
    ],
    ["Your choices", "You can request account or data help by emailing hello@splitmate.app."],
  ],
};
const terms = {
  eyebrow: "Terms",
  title: "Simple rules for a shared space.",
  updated: "Updated June 2026",
  sections: [
    [
      "Using SplitMate",
      "Use accurate information and only add people to groups you are allowed to manage.",
    ],
    [
      "Your responsibility",
      "Review expenses and settlements before recording them. SplitMate helps calculate shared balances. It does not move money.",
    ],
    [
      "Availability",
      "We work to keep the service available and secure, but please keep your own important records as well.",
    ],
    ["Questions", "For support or legal questions, contact hello@splitmate.app."],
  ],
};
export default function Legal() {
  const isPrivacy = useLocation().pathname === "/privacy";
  const page = isPrivacy ? privacy : terms;

  return (
    <div className="public">
      <PublicHeader />
      <main className="legal">
        <Link className="back" to="/">
          <ArrowLeft />
          Back to SplitMate
        </Link>
        <p>{page.eyebrow}</p>
        <h1>{page.title}</h1>
        <small>{page.updated}</small>
        {page.sections.map(([heading, body]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{body}</p>
          </section>
        ))}
        <MarketingFooter />
      </main>
    </div>
  );
}
