
import SEO from "../components/seo/SEO";
import { Link, useLocation } from "react-router-dom";

type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  footer?: string;
  link?: {
    text: string;
    url: string;
  };
};

const privacySections: LegalSection[] = [
  {
    heading: "Information We Collect",
    paragraphs: [
      "BSH Taxi Services may collect information that you provide when creating an account, booking a taxi, or contacting us.",
    ],
    bullets: [
      "Name and phone number",
      "Email address, if provided",
      "Account and login information",
      "Pickup and drop-off addresses",
      "Booking, trip, and travel details",
      "Payment transaction references and payment status",
      "Device and app-related information where necessary",
    ],
  },
  {
    heading: "Location Information",
    paragraphs: [
      "With your permission, BSH Taxi Services may access your device location to support taxi bookings, pickup coordination, and trip-related services.",
      "Location information is used only for features that require it and according to the permissions granted by you. If background location is used by a particular app feature, it will be disclosed and requested separately as applicable.",
    ],
  },
  {
    heading: "Payment Information",
    paragraphs: [
      "BSH Taxi Services uses Cashfree as a third-party payment gateway to facilitate online payments.",
      "Payments are processed by Cashfree according to its privacy policy and terms. We may receive payment status, transaction references, and booking-related payment information to confirm and manage your bookings.",
      "Please do not share your UPI PIN, card PIN, or payment passwords with anyone claiming to represent BSH Taxi Services.",
    ],
  },
  {
    heading: "How We Use Your Information",
    paragraphs: ["We may use the information collected for the following purposes:"],
    bullets: [
      "To create and manage user accounts",
      "To process taxi bookings and travel requests",
      "To coordinate pickup and drop-off locations",
      "To manage trips and provide transportation services",
      "To process and verify payment transactions",
      "To respond to customer enquiries and support requests",
      "To maintain app security and improve our services",
    ],
  },
  {
    heading: "Sharing of Information",
    paragraphs: [
      "We may share relevant information only when necessary to provide our services, including with:",
    ],
    bullets: [
      "Drivers or service partners to complete assigned bookings",
      "Cashfree for processing online payments",
      "Technology and hosting providers that support our services",
      "Government authorities when required by applicable law",
    ],
    footer: "We do not sell your personal information to third parties.",
  },
  {
    heading: "Data Security",
    paragraphs: [
      "We take reasonable technical and organizational measures to protect your information against unauthorized access, misuse, alteration, or disclosure. However, no electronic storage or internet transmission method can be guaranteed to be completely secure.",
    ],
  },
  {
    heading: "Data Retention",
    paragraphs: [
      "We retain personal information only for as long as necessary to provide our services, manage bookings, meet legal and regulatory obligations, resolve disputes, and enforce our agreements.",
    ],
  },
  {
    heading: "Account and Data Deletion",
    paragraphs: [
      "You can request deletion of your BSH Taxi Services account and associated personal data through our account deletion page.",
    ],
    link: {
      text: "Request Account and Data Deletion",
      url: "/delete-account",
    },
    footer:
      "Some information may need to be retained where required by law or for legitimate business purposes. Any such retained information will be handled according to applicable requirements.",
  },
  {
    heading: "Children's Privacy",
    paragraphs: [
      "BSH Taxi Services is not intended for children under the age of 13. We do not knowingly collect personal information from children under 13. If you believe a child has provided personal information, please contact us so that we can review the request.",
    ],
  },
  {
    heading: "Third-Party Services",
    paragraphs: [
      "Our services may use third-party providers, including Cashfree, to support payment processing and other app functions. These providers may process information under their own privacy policies and terms.",
    ],
  },
  {
    heading: "Changes to This Privacy Policy",
    paragraphs: [
      "We may update this Privacy Policy from time to time. Any updated version will be published on this page with a revised last-updated date.",
    ],
  },
  {
    heading: "Contact Us",
    paragraphs: [
      "If you have questions, concerns, or requests regarding this Privacy Policy or your personal information, please contact BSH Taxi Services through our website.",
    ],
    link: {
      text: "Visit BSH Taxi Services",
      url: "https://www.bshtaxiservices.com/",
    },
  },
];

const termsSections: LegalSection[] = [
  {
    heading: "Booking and Services",
    paragraphs: [
      "Bookings are subject to vehicle availability, agreed fares, route conditions, tolls, permits, waiting time, and the specific terms communicated at booking.",
    ],
  },
  {
    heading: "Customer Responsibilities",
    paragraphs: [
      "Customers should confirm pickup details, travel dates, passenger requirements, and contact information before the trip.",
    ],
  },
  {
    heading: "Payments",
    paragraphs: [
      "Payments must be made using the payment methods communicated during booking. Online payments may be processed through third-party payment providers.",
    ],
  },
  {
    heading: "Cancellations and Refunds",
    paragraphs: [
      "Cancellation charges and refund eligibility will be based on the applicable booking terms communicated to the customer.",
    ],
  },
  {
    heading: "Changes to Terms",
    paragraphs: [
      "BSH Taxi Services may update these Terms & Conditions from time to time. Updated terms will be published on this website.",
    ],
  },
  {
    heading: "Contact",
    paragraphs: [
      "For questions about bookings or these terms, please contact BSH Taxi Services through our website.",
    ],
  },
];

export default function LegalPage() {
  const { pathname } = useLocation();
  const isTerms = pathname === "/terms";

  const title = isTerms ? "Terms & Conditions" : "Privacy Policy";

  const description = isTerms
    ? "Read the terms and conditions for using BSH Taxi Services taxi, airport transfer and outstation services."
    : "Read the BSH Taxi Services privacy policy, including information about bookings, location permissions, payments, and personal data.";

  const sections = isTerms ? termsSections : privacySections;

  return (
    <>
      <SEO
        title={title}
        description={description}
        canonicalPath={pathname}
      />

      <div className="min-h-screen bg-slate-50">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#07152f] text-white">
          <div className="absolute -right-24 -top-32 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10 lg:pb-20 lg:pt-14">
            <nav className="mb-10 flex items-center gap-2 text-sm text-blue-200">
              <Link to="/" className="transition hover:text-white">
                Home
              </Link>
              <span>/</span>
              <span className="text-white">{title}</span>
            </nav>

            <div className="max-w-3xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider text-blue-100">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                BSH TAXI SERVICES
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                {title}
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
                {isTerms
                  ? "Please review the terms that apply when using BSH Taxi Services and our transportation services."
                  : "Your privacy matters to us. Learn how BSH Taxi Services handles your information when you use our website and mobile application."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3 text-sm text-slate-300">
                <span className="rounded-lg border border-white/15 bg-white/10 px-4 py-2">
                  Last updated: December 14, 2026
                </span>
                <span className="rounded-lg border border-white/15 bg-white/10 px-4 py-2">
                  {sections.length} Sections
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Main content */}
        <main className="mx-auto max-w-6xl px-5 py-12 lg:px-10 lg:py-16">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-10">
            {/* Quick navigation */}
            <aside className="lg:sticky lg:top-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-900">
                  On this page
                </h2>

                <nav className="space-y-1">
                  {sections.map((section, index) => (
                    <a
                      key={section.heading}
                      href={`#section-${index + 1}`}
                      className="flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                    >
                      <span className="mt-0.5 text-xs font-bold text-blue-600">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{section.heading}</span>
                    </a>
                  ))}
                </nav>
              </div>

              <div className="mt-5 rounded-2xl bg-[#07152f] p-6 text-white shadow-sm">
                <div className="mb-3 text-2xl">✉</div>
                <h3 className="text-lg font-bold">Need help?</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Have questions about our policies? Contact our team through
                  our website.
                </p>
                <a
                  href="https://www.bshtaxiservices.com/"
                  className="mt-5 inline-flex items-center font-semibold text-cyan-300 transition hover:text-white"
                >
                  Contact Us <span className="ml-2">→</span>
                </a>
              </div>
            </aside>

            {/* Legal sections */}
            <div className="min-w-0 space-y-5">
              <div className="mb-8 rounded-2xl border border-blue-100 bg-blue-50/80 p-6 sm:p-7">
                <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                  {isTerms ? "Important information" : "Your information matters"}
                </p>
                <p className="mt-3 leading-8 text-slate-700">
                  {isTerms
                    ? "By using BSH Taxi Services, you agree to follow the applicable terms described below."
                    : 'BSH Taxi Services ("we", "our", or "us") respects your privacy. This policy explains how information may be collected, used, stored, and shared when you use our website and mobile application.'}
                </p>
              </div>

              {sections.map((section, index) => (
                <section
                  id={`section-${index + 1}`}
                  key={section.heading}
                  className="scroll-mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-8"
                >
                  <div className="mb-5 flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-extrabold text-blue-700">
                      {String(index + 1).padStart(2, "0")}
                    </div>
                    <h2 className="pt-1 text-xl font-bold leading-7 text-slate-900 sm:text-2xl">
                      {section.heading}
                    </h2>
                  </div>

                  {section.paragraphs?.map((paragraph, paragraphIndex) => (
                    <p
                      key={paragraphIndex}
                      className="mb-4 leading-8 text-slate-600 last:mb-0"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {section.bullets && (
                    <ul className="mt-4 space-y-3">
                      {section.bullets.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-3 text-sm leading-7 text-slate-600 sm:text-base"
                        >
                          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.link && (
                    <div className="mt-5">
                      <a
                        href={section.link.url}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"
                      >
                        {section.link.text}
                        <span>→</span>
                      </a>
                    </div>
                  )}

                  {section.footer && (
                    <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-7 text-blue-900">
                      {section.footer}
                    </div>
                  )}
                </section>
              ))}

              {/* Bottom note */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  Thank you for choosing BSH Taxi Services
                </h2>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  We appreciate your trust. If you have any questions, please
                  visit our website to contact us.
                </p>
                <a
                  href="https://www.bshtaxiservices.com/"
                  className="mt-5 inline-flex rounded-xl bg-[#07152f] px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-800"
                >
                  Visit Our Website
                </a>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-7 text-center text-sm text-slate-500 sm:flex-row sm:text-left lg:px-10">
            <p>© {new Date().getFullYear()} BSH Taxi Services. All rights reserved.</p>
            <div className="flex gap-5">
              <Link to="/privacy-policy" className="hover:text-blue-700">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-blue-700">
                Terms & Conditions
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
