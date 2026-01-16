import * as pdfjsLib from 'pdfjs-dist';
import { forwardRef, useImperativeHandle } from 'react';

// Set up worker for web
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface PdfExtractionResult {
    text: string;
    outline: any[];
    pageCount: number;
    pageWordCounts: number[];
}

export interface PdfExtractorRef {
    extractPdf: (uri: string) => Promise<PdfExtractionResult>;
}

export const PdfExtractor = forwardRef<PdfExtractorRef, {}>((props, ref) => {
    useImperativeHandle(ref, () => ({
        extractPdf: async (uri: string): Promise<PdfExtractionResult> => {
            try {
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
