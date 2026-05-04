import { useState } from "react";
import { Modal } from "../../components/ui/Modal";

const EFFECTIVE_DATE = "May 1, 2026";

function Section({ title, children }) {
  return (
    <section className="mb-5 last:mb-0">
      <h3 className="text-sm font-semibold text-foreground mb-1.5">{title}</h3>
      <div className="text-sm text-muted-foreground leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

function TermsContent() {
  return (
    <div className="text-[13px]">
      <p className="text-xs text-muted-foreground/80 mb-4">Effective date: {EFFECTIVE_DATE}</p>

      <Section title="1. Acceptance of Terms">
        <p>
          By creating an account or using HOA-Connect ("the Service"), you agree to be bound by these
          Terms of Service. If you do not agree, please do not use the Service. These terms apply to
          all users, including HOA administrators, treasurers, security guards, and residents.
        </p>
      </Section>

      <Section title="2. Description of Service">
        <p>
          HOA-Connect is a homeowners association management platform that provides tools for billing
          and invoicing, payment tracking, resident communications, visitor management, and related
          administrative workflows. Features may be added, changed, or removed over time.
        </p>
      </Section>

      <Section title="3. Accounts and Eligibility">
        <p>
          You must provide accurate, current information when registering and keep your credentials
          confidential. You are responsible for all activity under your account. Resident accounts are
          provisioned by an HOA administrator; you must only access accounts you are authorized to use.
        </p>
      </Section>

      <Section title="4. Acceptable Use">
        <p>You agree not to:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Use the Service for any unlawful, harmful, or fraudulent purpose;</li>
          <li>Upload content that infringes intellectual property or privacy rights;</li>
          <li>Attempt to gain unauthorized access to any part of the Service or its data;</li>
          <li>Interfere with the integrity, security, or performance of the Service;</li>
          <li>Misrepresent your identity, role, or affiliation with an HOA.</li>
        </ul>
      </Section>

      <Section title="5. Payments and Billing">
        <p>
          HOA-Connect may facilitate dues collection, invoicing, and payment processing on behalf of
          your HOA. Disputes regarding specific charges, dues, or assessments must be resolved with
          your HOA. Third-party payment processors are subject to their own terms.
        </p>
      </Section>

      <Section title="6. Data and Content">
        <p>
          Your HOA owns the data it submits to the Service (residents, units, payments, etc.).
          HOA-Connect processes this data to operate, maintain, and improve the Service in accordance
          with our Privacy Policy.
        </p>
      </Section>

      <Section title="7. Communications">
        <p>
          By using the Service, you agree to receive transactional and periodic informational emails
          (e.g., billing notices, security alerts, product updates). You may adjust certain preferences
          in your account settings, though some service-related emails are mandatory.
        </p>
      </Section>

      <Section title="8. Termination">
        <p>
          We may suspend or terminate access for violation of these terms, non-payment, or to protect
          the Service or its users. You may stop using the Service at any time; your HOA admin may
          revoke your access where applicable.
        </p>
      </Section>

      <Section title="9. Disclaimers">
        <p>
          The Service is provided "as is" without warranties of any kind. To the fullest extent
          permitted by law, HOA-Connect disclaims all implied warranties, including merchantability
          and fitness for a particular purpose.
        </p>
      </Section>

      <Section title="10. Limitation of Liability">
        <p>
          To the maximum extent permitted by law, HOA-Connect shall not be liable for indirect,
          incidental, consequential, or punitive damages arising out of your use of the Service.
        </p>
      </Section>

      <Section title="11. Changes to These Terms">
        <p>
          We may update these terms from time to time. Material changes will be communicated through
          the Service or by email. Continued use after changes take effect constitutes acceptance.
        </p>
      </Section>

      <Section title="12. Contact">
        <p>
          Questions about these terms can be sent to{" "}
          <a className="text-primary-600 hover:underline" href="mailto:support@hoa-connect.com">
            support@hoa-connect.com
          </a>
          .
        </p>
      </Section>
    </div>
  );
}

function PrivacyContent() {
  return (
    <div className="text-[13px]">
      <p className="text-xs text-muted-foreground/80 mb-4">Effective date: {EFFECTIVE_DATE}</p>

      <Section title="1. Overview">
        <p>
          This Privacy Policy explains how HOA-Connect ("we", "us") collects, uses, and protects
          information when you use our homeowners association management platform.
        </p>
      </Section>

      <Section title="2. Information We Collect">
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong className="text-foreground">Account information:</strong> name, email address,
            password (hashed), role (admin, guard, resident), and HOA affiliation.
          </li>
          <li>
            <strong className="text-foreground">HOA data:</strong> resident records, unit details,
            invoices, payments, visitor passes, and similar operational data submitted by your HOA.
          </li>
          <li>
            <strong className="text-foreground">Usage data:</strong> log entries, IP addresses, device
            and browser information, and timestamps used for security and diagnostics.
          </li>
          <li>
            <strong className="text-foreground">Communications:</strong> messages you send to support
            and email or notification preferences.
          </li>
        </ul>
      </Section>

      <Section title="3. How We Use Information">
        <ul className="list-disc pl-5 space-y-1">
          <li>To operate, maintain, and secure the Service;</li>
          <li>To process invoices and payments on behalf of your HOA;</li>
          <li>To send transactional notifications and periodic product updates;</li>
          <li>To detect, investigate, and prevent fraud or abuse;</li>
          <li>To comply with legal obligations.</li>
        </ul>
      </Section>

      <Section title="4. Sharing of Information">
        <p>We do not sell your personal information. We share information only:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>With your HOA and authorized administrators;</li>
          <li>With service providers (e.g., hosting, email, payment processing) under contract;</li>
          <li>When required by law, subpoena, or to protect rights and safety;</li>
          <li>In connection with a corporate transaction (e.g., merger or acquisition).</li>
        </ul>
      </Section>

      <Section title="5. Data Retention">
        <p>
          We retain information for as long as your account is active or as needed to provide the
          Service, comply with legal obligations, resolve disputes, and enforce agreements. Your HOA
          may also dictate retention requirements for its records.
        </p>
      </Section>

      <Section title="6. Security">
        <p>
          We use industry-standard safeguards including encryption in transit, access controls, and
          row-level security policies. No system is perfectly secure; please use a strong, unique
          password and notify us promptly of any suspected unauthorized access.
        </p>
      </Section>

      <Section title="7. Your Choices">
        <ul className="list-disc pl-5 space-y-1">
          <li>Update profile information from your account settings;</li>
          <li>Opt out of non-essential emails through links provided in those emails;</li>
          <li>
            Request deletion or export of your personal data by contacting your HOA administrator or
            our support team.
          </li>
        </ul>
      </Section>

      <Section title="8. Children's Privacy">
        <p>
          HOA-Connect is not intended for children under 13. We do not knowingly collect personal
          information from children.
        </p>
      </Section>

      <Section title="9. International Users">
        <p>
          The Service may be hosted and operated in jurisdictions different from yours. By using it,
          you consent to the transfer and processing of information in those locations subject to
          applicable safeguards.
        </p>
      </Section>

      <Section title="10. Changes to This Policy">
        <p>
          We may update this policy from time to time. Material changes will be communicated through
          the Service or by email. The "Effective date" above reflects the latest revision.
        </p>
      </Section>

      <Section title="11. Contact">
        <p>
          For privacy questions or requests, contact{" "}
          <a className="text-primary-600 hover:underline" href="mailto:privacy@hoa-connect.com">
            privacy@hoa-connect.com
          </a>
          .
        </p>
      </Section>
    </div>
  );
}

export function LegalFooter() {
  const [openModal, setOpenModal] = useState(null);

  const open = (which) => (e) => {
    e.preventDefault();
    setOpenModal(which);
  };

  return (
    <>
      <div className="p-8 text-center text-[11px] text-muted-foreground/80 leading-relaxed max-w-sm mx-auto">
        By continuing, you agree to HOA-Connect's{" "}
        <button
          type="button"
          onClick={open("terms")}
          className="underline hover:text-foreground transition-colors"
        >
          Terms of Service
        </button>{" "}
        and{" "}
        <button
          type="button"
          onClick={open("privacy")}
          className="underline hover:text-foreground transition-colors"
        >
          Privacy Policy
        </button>
        , and to receive periodic emails with updates.
      </div>

      <Modal
        open={openModal === "terms"}
        onClose={() => setOpenModal(null)}
        title="Terms of Service"
        size="lg"
      >
        <TermsContent />
      </Modal>

      <Modal
        open={openModal === "privacy"}
        onClose={() => setOpenModal(null)}
        title="Privacy Policy"
        size="lg"
      >
        <PrivacyContent />
      </Modal>
    </>
  );
}
