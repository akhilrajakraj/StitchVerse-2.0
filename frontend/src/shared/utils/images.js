const files = import.meta.glob('../../assets/images/*', { eager: true, import: 'default' });

/** Resolve a bundled image by file name, e.g. img('bridalgown.jpg'). */
export const img = (name) => files[`../../assets/images/${name}`];
