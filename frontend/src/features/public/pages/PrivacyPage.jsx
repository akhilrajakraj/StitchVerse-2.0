import PageShell, { Section } from '../components/PageShell';

export default function PrivacyPage() {
    return (
        <PageShell title="Privacy Policy" subtitle="Last updated: December 2026">
            <Section title="What we collect">
                <p>Your name, email, phone number, delivery address and body measurements, plus order, payment and review history.</p>
            </Section>
            <Section title="How we use it">
                <p>To process your orders, share the details a tailor needs to stitch your outfit, send order updates, and keep the platform safe. A tailor sees your phone number and address only after you have paid.</p>
            </Section>
            <Section title="Payments">
                <p>We store only the last four digits of a card and the cardholder name for receipts. Full card numbers and CVVs are never saved.</p>
            </Section>
            <Section title="Your choices">
                <p>You can update your profile and measurements at any time. To close your account or request your data, contact us through the Contact page.</p>
            </Section>
        </PageShell>
    );
}
