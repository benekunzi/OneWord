import * as FileSystem from 'expo-file-system/legacy';
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export interface PdfExtractionResult {
    text: string;
    outline: any[];
    pageCount: number;
    pageWordCounts: number[];
}

export interface PdfExtractorRef {
    extractPdf: (uri: string) => Promise<PdfExtractionResult>;
}

// HTML content for the mobile WebView
const MOBILE_HTML_SOURCE = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    window.extractPdfData = async (base64Data) => {
      try {
        const loadingTask = pdfjsLib.getDocument({
          data: atob(base64Data),
          disableFontFace: true,
        });

        const pdf = await loadingTask.promise;
        const pageCount = pdf.numPages;
        let fullText = '';
        const outline = await pdf.getOutline();

        const processOutlineItem = async (item) => {
          let dest = item.dest;
          if (typeof dest === 'string') {
            dest = await pdf.getDestination(dest);
          }
          
          let pageIndex = -1;
          if (Array.isArray(dest) && dest[0]) {
            try {
              pageIndex = await pdf.getPageIndex(dest[0]);
            } catch (e) {
              console.warn('Could not resolve page index for dest', dest);
            }
          }

          const newItem = { title: item.title, pageIndex };
          
          if (item.items && item.items.length > 0) {
            newItem.items = await Promise.all(item.items.map(processOutlineItem));
          }
          return newItem;
        };

        const processedOutline = outline 
          ? await Promise.all(outline.map(processOutlineItem))
          : [];

        const pageWordCounts = [];

        for (let i = 1; i <= pageCount; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          
          // Simple concatenation of text items
          // Improvements: handle y-coordinates for better layout preservation
          const pageText = textContent.items
            .map((item) => item.str)
            .join(' ');

          const words = pageText.split(/\\s+/g).filter(Boolean);
          pageWordCounts.push(words.length);
            
          fullText += pageText + '\\n\\n';
        }

        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'success',
          data: {
            text: fullText,
            outline: processedOutline,
            pageCount: pageCount,
            pageWordCounts: pageWordCounts
          }
        }));

      } catch (error) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'error',
          message: error.message
        }));
      }
    };
  </script>
</head>
<body></body>
</html>
`;

export const PdfExtractor = forwardRef<PdfExtractorRef, {}>((props, ref) => {
    const webViewRef = useRef<WebView>(null);
    const [pendingPromise, setPendingPromise] = useState<{
        resolve: (value: PdfExtractionResult) => void;
        reject: (reason?: any) => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
        extractPdf: async (uri: string): Promise<PdfExtractionResult> => {
            return new Promise(async (resolve, reject) => {
                try {
                    // 1. Read file as Base64
                    const base64 = await FileSystem.readAsStringAsync(uri, {
                        encoding: 'base64',
                    });

                    // 2. Set up the pending promise to be resolved by the WebView message
                    setPendingPromise({ resolve, reject });

                    // 3. Inject JS to trigger extraction
                    const jsCode = `window.extractPdfData('${base64}'); true;`;
                    webViewRef.current?.injectJavaScript(jsCode);

                } catch (error) {
                    reject(error);
                }
            });
        },
    }));

    const handleMessage = (event: any) => {
        if (!pendingPromise) return;

        try {
            const result = JSON.parse(event.nativeEvent.data);
            if (result.type === 'success') {
                pendingPromise.resolve(result.data);
            } else {
                pendingPromise.reject(new Error(result.message));
            }
        } catch (e) {
            pendingPromise.reject(e);
        } finally {
            setPendingPromise(null);
        }
    };

    return (
        <View style={{ height: 0, width: 0, position: 'absolute', opacity: 0 }}>
            {/* Hidden WebView for PDF processing */}
            <WebView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{ html: MOBILE_HTML_SOURCE }}
                onMessage={handleMessage}
                javaScriptEnabled={true}
            />
        </View>
    );
});
