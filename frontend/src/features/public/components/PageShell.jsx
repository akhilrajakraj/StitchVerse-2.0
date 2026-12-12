export default function PageShell({ title, subtitle, children, narrow = true }) {
    return (
        <div className="bg-gray-50 dark:bg-gray-900 min-h-[70vh] py-12 md:py-16">
            <div className={`container mx-auto px-4 md:px-6 ${narrow ? 'max-w-3xl' : 'max-w-5xl'}`}>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">{title}</h1>
                {subtitle && <p className="text-gray-600 dark:text-gray-400 mb-8">{subtitle}</p>}
                {children}
            </div>
        </div>
    );
}

export const Section = ({ title, children }) => (
    <section className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{title}</h2>
        <div className="text-gray-700 dark:text-gray-300 leading-relaxed space-y-2">{children}</div>
    </section>
);
