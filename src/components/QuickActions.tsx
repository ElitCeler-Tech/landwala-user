import Link from "next/link";

const ACTIONS = [
  { href: "/loan-eligibility", tone: "cream", title: "Loan Eligibility", text: "Check your eligibility", art: "art-loan.png" },
  { href: "/layouts", tone: "blue", title: "Layouts", text: "Check your layouts", art: "art-layouts.png" },
  { href: "/legal-verification", tone: "mint", title: "Legal Verification", text: "Check your listings", art: "art-legal.png" },
  { href: "/land-registration", tone: "lilac", title: "Land Registration", text: "Check your registration", art: "art-land.png" },
];

/** B2: Quick Actions tiles. */
export default function QuickActions({ id }: { id?: string }) {
  return (
    <section className="sec" id={id}>
      <div className="sec-h"><h2 className="h2">Quick Actions</h2></div>
      <div className="qa">
        {ACTIONS.map((a) => (
          <Link key={a.href} className={`bn-cat ${a.tone}`} href={a.href}>
            <div className="tx"><div className="h3">{a.title}</div><p>{a.text}</p></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="art" src={`/v2/${a.art}`} alt="" />
            <span className="go"><span className="ms">arrow_forward</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
