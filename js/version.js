// Versión instalada. La escribe dev/preparar.mjs a la vez que la de sw.js (tienen que coincidir: así la app sabe si va atrasada).
export const VERSION = '4.1.1';
export const llave = (v) => `hi-v${v.replaceAll('.', '-')}`;
