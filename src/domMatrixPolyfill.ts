import 'dommatrix';

if (typeof window !== 'undefined' && typeof window.DOMMatrix === 'undefined') {
    if (typeof (globalThis as any).DOMMatrix !== 'undefined') {
        window.DOMMatrix = (globalThis as any).DOMMatrix;
    } else {
        window.DOMMatrix =
            (window as any).WebKitCSSMatrix ||
            (window as any).MSCSSMatrix;
    }
}
