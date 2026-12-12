import { Link } from 'react-router-dom';
import PageShell, { Section } from '../components/PageShell';

export default function AboutPage() {
    return (
        <PageShell title="About StitchVerse" subtitle="A marketplace connecting customers with skilled tailors across Kerala.">
            <Section title="Our mission">
                <p>Great tailoring should be easy to find and easy to trust. StitchVerse lets you describe the outfit you imagine, share your measurements once, and receive quotes from verified tailors — all in one place.</p>
            </Section>
            <Section title="How it works">
                <ol className="list-decimal ml-6 space-y-1">
                    <li>Create a free account and save your measurements.</li>
                    <li>Browse ready-made designs, or send a custom stitch request to one tailor or the whole community.</li>
                    <li>A tailor accepts and quotes a price. You pay securely — the money is held until you confirm delivery.</li>
                    <li>Your outfit is stitched and shipped. Rate your tailor to help others choose.</li>
                </ol>
            </Section>
            <Section title="For tailors">
                <p>Every tailor is reviewed by our team before they can receive orders. Showcase your portfolio, receive requests, and get paid once the customer confirms delivery.</p>
                <p><Link to="/register/tailor" className="text-purple-600 font-bold hover:underline">Join as a tailor →</Link></p>
            </Section>
            <Section title="Get in touch">
                <p>Questions or feedback? <Link to="/contact" className="text-purple-600 font-bold hover:underline">Contact us</Link>.</p>
            </Section>
        </PageShell>
    );
}
