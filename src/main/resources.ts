import path from 'node:path';

export const resource = (name: string) => path.join(import.meta.dirname, '../../resources', name);
