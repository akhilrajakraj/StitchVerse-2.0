import { money, coverOf } from '../../../shared/utils/format';

export default function CustomerDesignCard({ design, onViewDetails, onToggleWishlist, onAddToCart }) {
    const cover = coverOf(design);
    return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden hover:shadow-lg transition-all hover:-translate-y-1">
            <div className="aspect-square relative bg-gray-100 dark:bg-gray-900 cursor-pointer" onClick={() => onViewDetails(design)}>
                {cover
                    ? <img src={cover} alt={design.name} className="w-full h-full object-cover object-top" />
                    : <div className="w-full h-full flex items-center justify-center text-gray-400"><i className="ri-image-line text-4xl"></i></div>}
                {onToggleWishlist && (
                    <button
                        onClick={(e) => { e.stopPropagation(); onToggleWishlist(design); }}
                        title={design.in_wishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                        className="absolute top-3 right-3 w-9 h-9 bg-white/90 dark:bg-gray-800/90 rounded-full flex items-center justify-center shadow-sm"
                    >
                        <i className={design.in_wishlist ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-gray-600 dark:text-gray-300'}></i>
                    </button>
                )}
            </div>
            <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-bold text-gray-900 dark:text-white line-clamp-1" title={design.name}>{design.name}</h3>
                    <span className="text-purple-600 dark:text-purple-400 font-black whitespace-nowrap">{money(design.price)}</span>
                </div>
                <p className="text-xs uppercase font-semibold text-gray-500 dark:text-gray-400">{design.category?.name || 'Uncategorised'}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">by {design.tailor_name}{design.tailor_city ? ` · ${design.tailor_city}` : ''}</p>
                <div className="flex gap-2">
                    <button onClick={() => onViewDetails(design)} className="flex-1 py-2 rounded-lg text-sm font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600">Details</button>
                    {onAddToCart && (
                        <button onClick={() => onAddToCart(design)} disabled={design.in_cart}
                            className="flex-1 py-2 rounded-lg text-sm font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:bg-emerald-600 disabled:cursor-default">
                            {design.in_cart ? 'In cart ✓' : 'Add to cart'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
