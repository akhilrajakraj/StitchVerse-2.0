import { Link } from 'react-router-dom';
import { img } from '../../../shared/utils/images';

/** Sections from the original StitchVerse landing page (why choose us, design gallery, about, final call to action). */
export default function PhpIndexSections() {
    return (
        <>
        <section id="features-section" className="py-20 bg-gray-50">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Why Choose StitchVerse?</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">We've revolutionized custom tailoring by connecting customers with skilled artisans, making professional custom clothing accessible to everyone.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 group">
                  <div className="w-16 h-16 flex items-center justify-center bg-purple-100 text-purple-600 rounded-lg mb-6 group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300"><i className="ri-scissors-line text-2xl"></i></div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">Expert Tailors</h3>
                  <p className="text-gray-600 leading-relaxed">Connect with verified professional tailors from around the world, each with proven expertise.</p>
              </div>
              <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 group">
                  <div className="w-16 h-16 flex items-center justify-center bg-purple-100 text-purple-600 rounded-lg mb-6 group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300"><i className="ri-smartphone-line text-2xl"></i></div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">Easy Ordering</h3>
                  <p className="text-gray-600 leading-relaxed">A simple online process to upload designs, specify measurements, and place custom orders.</p>
              </div>
              <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 group">
                  <div className="w-16 h-16 flex items-center justify-center bg-purple-100 text-purple-600 rounded-lg mb-6 group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300"><i className="ri-shield-check-line text-2xl"></i></div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">Quality Guarantee</h3>
                  <p className="text-gray-600 leading-relaxed">Every order comes with quality assurance, secure payments, and customer protection.</p>
              </div>
            </div>
          </div>
        </section>
        <section id="gallery-section" className="py-20 bg-white">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Inspiration Gallery</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-12">Discover stunning custom pieces created by our talented tailors. See what's possible when craftsmanship meets creativity.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="group transform hover:scale-105 transition-all duration-300">
                  <div className="relative overflow-hidden rounded-xl bg-gray-100 aspect-[4/5] mb-4">
                      <img src={img('bridalgown.jpg')} alt="Elegant Wedding Gown" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 group-hover:text-purple-600">Elegant Wedding Gown</h3>
              </div>
              <div className="group transform hover:scale-105 transition-all duration-300">
                  <div className="relative overflow-hidden rounded-xl bg-gray-100 aspect-[4/5] mb-4">
                      <img src={img('custombussiness.jpg')} alt="Custom Business Suit" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 group-hover:text-purple-600">Custom Business Suit</h3>
              </div>
              <div className="group transform hover:scale-105 transition-all duration-300">
                  <div className="relative overflow-hidden rounded-xl bg-gray-100 aspect-[4/5] mb-4">
                      <img src={img('summerfloaral.jpg')} alt="Summer Floral Dress" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 group-hover:text-purple-600">Summer Floral Dress</h3>
              </div>
            </div>
          </div>
        </section>
        <section id="about-section" className="py-20 bg-gray-50">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Explore Design Possibilities</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">From timeless classics to modern trends, our tailors can craft any style you can imagine. Get inspired by what we can create for you.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="relative rounded-xl overflow-hidden group aspect-[3/4]"><img src={img('formalwear.jpg')} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" alt="Formal Wear" /><div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div><div className="absolute bottom-0 left-0 p-6"><h3 className="text-2xl font-semibold text-white">Formal Wear</h3></div></div>
                <div className="relative rounded-xl overflow-hidden group aspect-[3/4]"><img src={img('eveningdress.jpg')} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" alt="Evening Dresses" /><div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div><div className="absolute bottom-0 left-0 p-6"><h3 className="text-2xl font-semibold text-white">Evening Dresses</h3></div></div>
                <div className="relative rounded-xl overflow-hidden group aspect-[3/4]"><img src={img('uniforms.jpg')} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" alt="Professional Uniforms" /><div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div><div className="absolute bottom-0 left-0 p-6"><h3 className="text-2xl font-semibold text-white">Uniforms</h3></div></div>
                <div className="relative rounded-xl overflow-hidden group aspect-[3/4]"><img src={img('bridalgown.jpg')} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" alt="Bridal Gowns" /><div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div><div className="absolute bottom-0 left-0 p-6"><h3 className="text-2xl font-semibold text-white">Bridal Gowns</h3></div></div>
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
        </>
    );
}
