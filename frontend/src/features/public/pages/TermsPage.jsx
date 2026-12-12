import PageShell, { Section } from '../components/PageShell';

export default function TermsPage() {
    return (
        <PageShell title="Terms of Service" subtitle="Last updated: December 2026">
            <Section title="1. Using StitchVerse">
                <p>StitchVerse is a marketplace that connects customers with independent tailors. By creating an account you agree to provide accurate information and to keep your login details private.</p>
            </Section>
            <Section title="2. Orders and quotes">
                <p>A stitch request is an invitation for tailors to quote. An order is confirmed only when you pay the tailor's quoted price. Ready-made designs are sold at the listed price.</p>
            </Section>
            <Section title="3. Payments">
                <p>Card and cash-on-delivery payments are supported. Card payments are held by the platform until you confirm delivery, then released to the tailor. We never store your full card number or CVV.</p>
            </Section>
            <Section title="4. Cancellations">
                <p>You may cancel a request before paying. Once an order is paid and in progress, please contact support for assistance.</p>
            </Section>
            <Section title="5. Tailors">
                <p>Tailors are approved by StitchVerse before receiving orders and must deliver work matching the agreed description. Accounts that breach these terms may be removed.</p>
            </Section>
            <Section title="6. Reviews">
                <p>Only customers with a delivered order can leave a review. Reviews must be honest and respectful; we may hide reviews that are abusive or misleading.</p>
            </Section>
        </PageShell>
    );
}
