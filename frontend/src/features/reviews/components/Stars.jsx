export default function Stars({ value = 0, onChange, size = 'text-xl' }) {
    return (
        <span className={`inline-flex ${size}`}>
            {[1, 2, 3, 4, 5].map((n) => (
                <i key={n}
                    onClick={onChange ? () => onChange(n) : undefined}
                    className={`${n <= Math.round(value) ? 'ri-star-fill text-amber-400' : 'ri-star-line text-gray-300 dark:text-gray-600'} ${onChange ? 'cursor-pointer' : ''}`}></i>
            ))}
        </span>
    );
}
