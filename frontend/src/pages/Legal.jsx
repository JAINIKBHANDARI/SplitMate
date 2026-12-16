import { MarketingFooter } from "../components/MarketingFooter";
import { ArrowLeft } from "lucide-react";
import { Link, useMatch } from "react-router-dom";
import { PublicHeader } from "../components/ui";
const privacy = {
  eyebrow: "SplitMate",
  title: "Privacy Policy",
  updated: "Updated December 2026",
  sections: [
    [
      "Google Sign-In",
      "SplitMate uses Google Sign-In only to verify your identity. We use your name, verified email address and Google account ID to create or link your SplitMate account and sign you in. We never receive your Google password or access your Gmail, Google Drive, Google Calendar or other Google services.",
    ],
    [
      "Shared expenses and personal data",
      "We store your profile details, groups, expenses and settlement records to calculate balances and show who owes what. Members of a group can see the expenses, balances and settlements you share in that group. We do not sell your personal data.",
    ],
    [
      "Account security",
      "If you use a SplitMate password, we store it as a hash. Your browser stores a sign-in token to keep you signed in.",
    ],
    [
      "Your choices",
      "You can update your details in Profile & settings. You can also ask the SplitMate team to delete your account and personal data.",
    ],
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
  ],
};
export default function Legal() {
  const page = useMatch("/privacy") ? privacy : terms;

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
