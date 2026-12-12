const CSS = `.terms-content h2 {
            font-size: 1.5rem; /* 24px */
            font-weight: 600;
            margin-top: 2rem; /* 32px */
            margin-bottom: 1rem; /* 16px */
            color: #1f2937; /* gray-800 */
            border-bottom: 1px solid #e5e7eb; /* gray-200 */
            padding-bottom: 0.5rem; /* 8px */
        }
        .terms-content p, .terms-content li {
            font-size: 1rem; /* 16px */
            line-height: 1.75; /* 28px */
            color: #4b5563; /* gray-600 */
            margin-bottom: 1rem; /* 16px */
        }
        .terms-content ul {
            list-style-type: disc;
            padding-left: 1.5rem; /* 24px */
        }
        .terms-content a {
            color: #8B5CF6; /* purple-600 */
            text-decoration: underline;
        }
        .terms-content a:hover {
            color: #6D28D9; /* purple-800 */
        }
.terms-content{font-family:'Lora',Georgia,serif}
.dark .terms-content h2{color:#f3f4f6;border-color:#374151} .dark .terms-content p,.dark .terms-content li{color:#d1d5db}`;

export default function TermsPage() {
    return (
        <main className="py-16 md:py-24 bg-gray-50 dark:bg-gray-900">
            <style>{CSS}</style>
            <div className="container mx-auto px-6">
                <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 p-8 md:p-12 rounded-2xl shadow-lg">
                    <div className="text-center mb-10">
                        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white">Terms and Conditions</h1>
                        <p className="text-gray-500 mt-2">Last Updated: August 6, 2025</p>
                    </div>
                    <div className="terms-content">
                    <p>Welcome to StitchVerse! These Terms and Conditions ("Terms") govern your use of the StitchVerse website and its related services (collectively, the "Platform"). By accessing or using our Platform, you agree to be bound by these Terms. If you do not agree to these Terms, please do not use our Platform.</p>
                    <h2>1. Acceptance of Terms</h2>
                    <p>This agreement is a legally binding contract between you ("User," "you," or "your") and StitchVerse ("we," "us," or "our"). It outlines the rules and regulations for the use of our Platform, which connects customers seeking custom tailoring services ("Customers") with professional tailors ("Tailors").</p>
                    <h2>2. User Accounts and Registration</h2>
                    <ul>
                        <li><strong>Customers:</strong> To place an order, you must create a Customer account, providing accurate and complete information. You are responsible for maintaining the confidentiality of your account password.</li>
                        <li><strong>Tailors:</strong> To offer your services, you must complete the Tailor registration process. By registering, you warrant that you possess the necessary skills, qualifications, and experience to provide high-quality tailoring services. All Tailor accounts are subject to an approval process by our admin team. We reserve the right to approve or reject any application at our sole discretion.</li>
                        <li><strong>Account Security:</strong> You are responsible for all activities that occur under your account. You must notify us immediately of any unauthorized use of your account.</li>
                    </ul>
                    <h2>3. Platform Services</h2>
                    <p>StitchVerse provides an online marketplace to connect Customers and Tailors. Our role is to facilitate this connection. We are not a party to any agreement or transaction between a Customer and a Tailor. We do not hire or employ Tailors, and we are not responsible for the quality, legality, or safety of the services provided by Tailors.</p>
                    <h2>4. Responsibilities of Users</h2>
                    <ul>
                        <li><strong>Customers:</strong> You agree to provide accurate measurements and clear design requirements. You are responsible for timely communication with the Tailor and for making payments as agreed upon.</li>
                        <li><strong>Tailors:</strong> You agree to deliver high-quality craftsmanship that meets the Customer's specifications. You must communicate professionally, provide accurate quotes, and adhere to agreed-upon deadlines. You are responsible for any materials and tools required for your work.</li>
                    </ul>
                    <h2>5. Payments and Fees</h2>
                    <p>Customers will pay for tailoring services through the payment methods available on the Platform. StitchVerse may charge a service fee for facilitating the transaction, which will be clearly disclosed to both parties. All payments are processed through secure third-party payment gateways.</p>
                    <h2>6. Intellectual Property</h2>
                    <p>The StitchVerse name, logo, and all related content on the Platform are our exclusive property. You may not use them without our prior written consent. Any designs, images, or content uploaded by you (as a Customer or Tailor) remain your property, but you grant StitchVerse a non-exclusive, worldwide, royalty-free license to use, display, and distribute it in connection with the Platform's operation and promotion.</p>
                    <h2>7. Limitation of Liability</h2>
                    <p>To the fullest extent permitted by law, StitchVerse shall not be liable for any indirect, incidental, special, or consequential damages resulting from your use of the Platform, or for any disputes between Customers and Tailors. Our total liability to you for any claim arising out of these Terms or your use of the Platform will not exceed the amount of service fees we have received from you in the preceding six months.</p>
                    <h2>8. Governing Law</h2>
                    <p>These Terms shall be governed and construed in accordance with the laws of India, without regard to its conflict of law provisions. Any disputes arising from these Terms will be subject to the exclusive jurisdiction of the courts located in Thiruvananthapuram, Kerala.</p>
                    <h2>9. Changes to Terms</h2>
                    <p>We reserve the right to modify these Terms at any time. We will notify you of any changes by posting the new Terms on this page and updating the "Last Updated" date. Your continued use of the Platform after such changes constitutes your acceptance of the new Terms.</p>
                    <h2>10. Contact Us</h2>
                    <p>If you have any questions about these Terms, please contact us at <a href="mailto:contact@stitchverse.com">contact@stitchverse.com</a>.</p>
                    </div>
                </div>
            </div>
        </main>
    );
}
