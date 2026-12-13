import Link from "next/link";

const SERVICES = [
  { href: "/land-protection", tone: "cream", title: "Land Protection", text: "Regular inspections, wherever you live", art: "art-protection.png" },
  { href: "/legal-verification", tone: "mint", title: "Legal Verification", text: "Check the papers before you buy", art: "art-legal.png" },
  { href: "/layouts", tone: "blue", title: "Layouts", text: "Approved ventures near you", art: "art-layouts.png" },
  { href: "/loan-eligibility", tone: "lilac", title: "Loan Eligibility", text: "See what you can borrow", art: "art-loan.png" },
  { href: "/land-registration", tone: "sand", title: "Land Registration", text: "Help with the registration", art: "art-land.png" },
];

/** Our services: the old "Explore our Categories" and "Quick Actions" in one row. */
export default function QuickActions({ id }: { id?: string }) {
  return (
    <section className="sec" id={id}>
      <div className="sec-h">
        <div>
          <h2 className="h2">Our services</h2>
          <p className="sh">Everything around your land, in one place</p>
        </div>
      </div>
      <div className="svc">
        {SERVICES.map((a) => (
          <Link key={a.href} className={`sv ${a.tone}`} href={a.href}>
            <b>{a.title}</b>
            <p>{a.text}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/v2/${a.art}`} alt="" />
            <span className="go"><span className="ms">arrow_forward</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
