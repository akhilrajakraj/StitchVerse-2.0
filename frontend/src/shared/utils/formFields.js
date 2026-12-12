/** Reason text from a preset <select> + optional details (PHP cancel/remove dialogs). */
export function composeReason(preset, details) {
    const d = (details || '').trim();
    if (!preset || preset.toLowerCase().startsWith('other')) return d;
    return d ? `${preset}: ${d}` : preset;
}


export const SHIP_FIELDS = [
    { name: 'shipping_provider', label: 'Shipping provider', required: true, placeholder: 'e.g., FedEx, UPS, Delhivery' },
    { name: 'tracking_number', label: 'Tracking number', required: true, placeholder: 'e.g., 1Z999AA10123456784' },
];

export const reasonFields = (presets, label = 'Reason') => [
    { name: 'preset', label, type: 'select', options: presets, required: true },
    { name: 'details', label: 'Additional details (optional)', type: 'textarea' },
];
