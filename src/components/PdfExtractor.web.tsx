import { forwardRef, useImperativeHandle } from 'react';

export interface PdfExtractionResult {
    text: string;
    outline: any[];
    pageCount: number;
    pageWordCounts: number[];
}

export interface PdfExtractorRef {
    extractPdf: (uri: string) => Promise<PdfExtractionResult>;
}

export const PdfExtractor = forwardRef<PdfExtractorRef, any>((props, ref) => {
    useImperativeHandle(ref, () => ({
        extractPdf: async (uri: string): Promise<PdfExtractionResult> => {
            try {
                // Helper to load script
                const loadScript = (src: string) => {
                    return new Promise((resolve, reject) => {
                        if (document.querySelector(`script[src="${src}"]`)) {
                            resolve(true);
                            return;
                        }
                        const script = document.createElement('script');
                        script.src = src;
                        script.crossOrigin = "anonymous";
                        script.onload = () => resolve(true);
                        script.onerror = reject;
                        document.head.appendChild(script);
                    });
                };

                // Load PDF.js from CDN (legacy build for max compatibility)
                await loadScript('//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');

                // @ts-ignore
                const pdfjsLib = window.pdfjsLib;
                if (!pdfjsLib) {
                    throw new Error("PDF.js failed to load from CDN");
                }

                pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

                const loadingTask = pdfjsLib.getDocument(uri);
                const pdf = await loadingTask.promise;
                const pageCount = pdf.numPages;
                let fullText = '';
                const outline = await pdf.getOutline();

                const processOutlineItem = async (item: any) => {
                    let dest = item.dest;
                    if (typeof dest === 'string') {
                        dest = await pdf.getDestination(dest);
                    }

                    let pageIndex = -1;
                    if (Array.isArray(dest) && dest[0]) {
                        // dest[0] is the reference
                        try {
                            pageIndex = await pdf.getPageIndex(dest[0]);
                        } catch (e) {
                            console.warn('Could not resolve page index for dest', dest);
                        }
                    }

                    const newItem: any = { title: item.title, pageIndex };

                    if (item.items && item.items.length > 0) {
                        newItem.items = await Promise.all(item.items.map(processOutlineItem));
                    }
                    return newItem;
                };

                const processedOutline = outline
                    ? await Promise.all(outline.map(processOutlineItem))
                    : [];

                const pageWordCounts: number[] = [];

                for (let i = 1; i <= pageCount; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map((item: any) => item.str).join(' ');

                    // Simple word count matching the regex used in tokenizer: .split(/\s+/g).filter(Boolean)
                    const words = pageText.split(/\s+/g).filter(Boolean);
                    pageWordCounts.push(words.length);

                    fullText += pageText + '\n\n';
                }

                return {
                    text: fullText,
                    outline: processedOutline,
                    pageCount,
                    pageWordCounts,
                };
            } catch (error) {
                console.error('Web PDF extraction error:', error);
                throw error;
            }
        },
    }));

    return null;
});
