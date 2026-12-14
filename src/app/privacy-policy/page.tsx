import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy | LandWalaa",
  description:
    "How LANDWALAA PRIVATE LIMITED handles information in the Landwalaa website, the Landwalaa app and the Landwalaa Partner app. We never sell your data.",
};

const UPDATED = "15 December 2026";
const EMAIL = "landwalaaindia@gmail.com";
const WHATSAPP = "+91 99487 64666";

type Section = { id: string; title: string; body: React.ReactNode };

const ul = "list-disc pl-6 space-y-2";

const sections: Section[] = [
  {
    id: "who-we-are",
    title: "1. Who we are and what this policy covers",
    body: (
      <>
        <p>
          This policy is published by LANDWALAA PRIVATE LIMITED, Hyderabad, Telangana, India (&quot;Landwalaa&quot;, &quot;we&quot;, &quot;us&quot;). It applies to:
        </p>
        <ul className={ul}>
          <li>
            <b>The Landwalaa website</b> at www.landwalaa.com
          </li>
          <li>
            <b>The Landwalaa app</b> for buyers, sellers and land owners, on Android and iOS (app ID com.landwala.landwala)
          </li>
          <li>
            <b>The Landwalaa Partner app</b> for Landwalaa agents and field executives, on Android and iOS (app ID com.landwala.agent)
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "promise",
    title: "2. Our promise in short",
    body: (
      <ul className={ul}>
        <li>We collect only the information needed to run the service you use.</li>
        <li>
          <b>We do not sell, rent or trade your personal data</b> to anyone.
        </li>
        <li>
          <b>We do not share your personal data with third parties</b> for their own use, for advertising or for marketing.
        </li>
        <li>There are no ads and no advertising or tracking tools in the website or our apps.</li>
        <li>You can delete your account at any time.</li>
      </ul>
    ),
  },
  {
    id: "customers",
    title: "3. Information in the Landwalaa website and app",
    body: (
      <>
        <p>When you use the website or the Landwalaa app we may collect:</p>
        <ul className={ul}>
          <li>
            <b>Account details:</b> your name, mobile number and email address, used to sign you in with a one time code and to contact you about your requests.
          </li>
          <li>
            <b>Property and request details:</b> what you enter when you post a property, ask for legal verification, land protection, land registration, a layout or a loan eligibility check, including photos and documents you choose to upload.
          </li>
          <li>
            <b>Location:</b> only if you allow it, to show properties near you. You can turn this off in your phone settings at any time.
          </li>
          <li>
            <b>Activity in the app:</b> properties you view or save to your wishlist, so we can show them again and suggest similar ones.
          </li>
          <li>
            <b>Payments:</b> subscription payments are handled on the secure pages of our payment partner. We do not see or store your card, UPI or bank login details.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "partners",
    title: "4. Information in the Landwalaa Partner app",
    body: (
      <>
        <p>
          The Landwalaa Partner app is used only by Landwalaa agents and field executives who work with us. For them we may collect:
        </p>
        <ul className={ul}>
          <li>
            <b>Profile details:</b> name, mobile number, email address, date of birth, city, pincode and the localities you cover.
          </li>
          <li>
            <b>Bank details for agents:</b> bank and branch, account number and IFSC, used only to pay your commission. They are shown read only in the app and can be changed through support.
          </li>
          <li>
            <b>Listings you upload:</b> property details, prices, photos, layout plans and documents.
          </li>
          <li>
            <b>Field visit records for field executives:</b> precise location while you check in, start a visit and capture photos, plus the photos and videos (with sound) you record at the plot. These prove the visit happened at the right plot and are shared with the land owner who booked the service.
          </li>
        </ul>
        <p className="mt-4">
          The app asks for camera, microphone, photos, location and notification access only when you use a feature that needs it, and works without the ones you decline, except the feature that needs them. Location is never collected in the background.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "5. How we use information",
    body: (
      <ul className={ul}>
        <li>To create and secure your account and sign you in.</li>
        <li>To show, review and publish property listings and handle your requests.</li>
        <li>To plan and verify field visits and send visit reports to land owners.</li>
        <li>To pay agent commissions.</li>
        <li>To send you updates about your account, listings and requests by notification, SMS, email or WhatsApp.</li>
        <li>To prevent fraud and keep the service safe.</li>
      </ul>
    ),
  },
  {
    id: "sharing",
    title: "6. No selling and no sharing with third parties",
    body: (
      <>
        <p>
          We do not sell, rent, trade or share your personal data with third parties. To run the service, a few providers process data only on our instructions and are not allowed to use it for anything else:
        </p>
        <ul className={ul}>
          <li>secure cloud hosting for our servers and database</li>
          <li>Google Firebase, for sign in and push notifications</li>
          <li>our SMS and email providers, to deliver one time codes and messages</li>
          <li>our payment partner, for subscription payments</li>
        </ul>
        <p className="mt-4">
          We disclose information to authorities only when the law requires it.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "7. Storage and security",
    body: (
      <p>
        Your data is sent over encrypted connections (HTTPS) and stored on secure servers. Access inside Landwalaa is limited to the staff who need it for their work.
      </p>
    ),
  },
  {
    id: "delete-account",
    title: "8. Deleting your account and data",
    body: (
      <>
        <p>You can delete your account at any time:</p>
        <ul className={ul}>
          <li>
            <b>Landwalaa Partner app:</b> open Account, tap Delete account at the bottom and confirm.
          </li>
          <li>
            <b>Landwalaa app:</b> open Profile and tap Delete Account.
          </li>
          <li>
            <b>By message:</b> write to {EMAIL} or WhatsApp {WHATSAPP} from your registered mobile number or email and ask us to delete your account.
          </li>
        </ul>
        <p className="mt-4">
          We delete your account and personal data within 30 days. We may keep records we must hold by law, such as payment and tax records, for the period the law requires.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "9. Children",
    body: (
      <p>
        Our services are meant for adults. The Landwalaa Partner app is only for people aged 18 or over who work with Landwalaa. We do not knowingly collect data from children.
      </p>
    ),
  },
  {
    id: "changes",
    title: "10. Changes to this policy",
    body: (
      <p>
        If we change this policy we will update the date at the top of this page, and tell you in the app when the change is important.
      </p>
    ),
  },
];

export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-white font-sans text-gray-900">
      <Header />
      <div className="min-h-screen bg-gray-50 pt-8 pb-20 px-6 lg:px-8">
        <article className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xs border border-gray-100 p-8 md:p-14">
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-3 tracking-tight">Privacy Policy</h1>
          <p className="text-gray-500 font-medium">Last updated: {UPDATED}</p>
          <p className="text-gray-600 mt-2 mb-12">
            Applies to the Landwalaa website, the Landwalaa app and the Landwalaa Partner app.
          </p>

          <div className="space-y-10 text-gray-700 leading-relaxed md:text-lg">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="text-2xl font-bold text-[#111a61] mb-4">{s.title}</h2>
                {s.body}
              </section>
            ))}

            <section id="contact" className="bg-gray-50 p-8 rounded-2xl border border-gray-100">
              <h2 className="text-2xl font-bold text-[#111a61] mb-4">11. Contact us</h2>
              <p>For any question about this policy or your data:</p>
              <p className="mt-3">
                LANDWALAA PRIVATE LIMITED
                <br />
                Hyderabad, Telangana, India
                <br />
                Email: <a className="text-[#111a61] font-semibold underline" href={`mailto:${EMAIL}`}>{EMAIL}</a>
                <br />
                WhatsApp: <a className="text-[#111a61] font-semibold underline" href="https://wa.me/919948764666">{WHATSAPP}</a>
              </p>
            </section>
          </div>
        </article>
      </div>
      <Footer />
    </main>
  );
}
