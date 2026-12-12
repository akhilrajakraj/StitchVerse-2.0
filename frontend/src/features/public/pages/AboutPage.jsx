import { Link } from 'react-router-dom';
import { img } from '../../../shared/utils/images';

export default function AboutPage() {
    return (
        <main>
            <section className="relative h-[60vh] md:h-[70vh] flex items-center text-white overflow-hidden">
                <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: `url(${img('backgroundindex.jpg')})` }} />
                <div className="absolute inset-0 bg-purple-900 bg-opacity-60 z-10"></div>
                <div className="container mx-auto px-6 relative z-20 text-center">
                    <h1 className="text-4xl md:text-6xl font-bold mb-4">Weaving Dreams into Reality</h1>
                    <p className="text-lg md:text-xl text-purple-200 max-w-3xl mx-auto">StitchVerse is where personal style meets master craftsmanship. We are a global community dedicated to creating clothing that is as unique as you are.</p>
                </div>
            </section>
        <section className="py-20 bg-white">
            <div className="container mx-auto px-6">
                <div className="grid lg:grid-cols-2 gap-12 items-center">
                    <div className="relative">
                        <img src={img('cstorybride.jpg')} alt="A happy customer in a custom wedding gown" className="rounded-2xl shadow-xl w-full h-full object-cover" />
                    </div>
                    <div>
                        <h2 className="text-4xl font-bold text-gray-900 mb-6">Our Mission</h2>
                        <p className="text-lg text-gray-600 leading-relaxed mb-4">Our mission is twofold: to empower talented tailors and artisans by giving them a global platform to showcase their skills, and to provide customers with access to perfectly fitting, custom-made clothing that celebrates their individuality.</p>
                        <p className="text-lg text-gray-600 leading-relaxed">We believe in a world where fashion is not mass-produced, but is a personal expression. We are breaking down the barriers between the creators and the wearers, fostering a community built on quality, trust, and creativity.</p>
                    </div>
                </div>
            </div>
        </section>
        <section className="py-20 bg-gray-50">
            <div className="container mx-auto px-6">
                <div className="text-center mb-16">
                    <h2 className="text-4xl font-bold text-gray-900 mb-4">The StitchVerse Journey</h2>
                    <p className="text-xl text-gray-600 max-w-3xl mx-auto">A seamless process from concept to creation, designed for everyone.</p>
                </div>
                <div className="grid md:grid-cols-3 gap-8 text-center">
                    <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow transform hover:-translate-y-1">
                        <div className="mx-auto mb-6 w-20 h-20 flex items-center justify-center rounded-full bg-pink-100"><i className="ri-lightbulb-flash-line text-4xl text-pink-600"></i></div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-3">1. Share Your Vision</h3>
                        <p className="text-gray-600">Customers describe their dream outfit, upload inspirations, and provide measurements to start their project.</p>
                    </div>
                    <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow transform hover:-translate-y-1">
                        <div className="mx-auto mb-6 w-20 h-20 flex items-center justify-center rounded-full bg-purple-100"><i className="ri-shake-hands-line text-4xl text-purple-600"></i></div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-3">2. Connect & Collaborate</h3>
                        <p className="text-gray-600">Verified tailors review requests, provide quotes, and collaborate with customers to perfect the design details.</p>
                    </div>
                    <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow transform hover:-translate-y-1">
                        <div className="mx-auto mb-6 w-20 h-20 flex items-center justify-center rounded-full bg-green-100"><i className="ri-rocket-2-line text-4xl text-green-600"></i></div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-3">3. Create & Deliver</h3>
                        <p className="text-gray-600">The artisan brings the design to life. The final, beautifully crafted garment is shipped directly to the customer's door.</p>
                    </div>
                </div>
            </div>
        </section>
        <section className="py-20 bg-purple-700">
            <div className="container mx-auto px-6 text-center">
                <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Ready to Create Something Amazing?</h2>
                <p className="text-xl text-purple-200 mb-10 max-w-3xl mx-auto">Join as a customer to find the perfect tailor, or as a tailor to grow your business.</p>
                <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
                    <Link to="/register/customer" className="bg-white text-purple-600 px-10 py-4 rounded-lg text-lg font-bold hover:bg-gray-100 transition-all duration-300 transform hover:scale-105 shadow-lg">Register as Customer</Link>
                    <Link to="/register/tailor" className="border-2 border-white text-white px-10 py-4 rounded-lg text-lg font-bold hover:bg-white hover:text-purple-600 transition-all duration-300">Register as Tailor</Link>
                </div>
            </div>
        </section>
        </main>
    );
}
