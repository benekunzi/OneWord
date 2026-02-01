import { getDocumentAsync } from 'expo-document-picker';
import { useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../../src/components/Backdrop';
import { PdfExtractor, PdfExtractorRef } from '../../src/components/PdfExtractor';
import { useNavigation } from '../../src/navigation/NavigationContext';
import { useReaderStore } from '../../src/store/readerStore';
import { colors, fonts, radius, spacing } from '../../src/theme';

export default function TryScreen() {
  const { navigate } = useNavigation();
  const setTextSession = useReaderStore((state) => state.setTextSession);
  const [text, setText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const insets = useSafeAreaInsets();

  const pdfExtractorRef = useRef<PdfExtractorRef>(null);

  const canStart = text.trim().length > 0;

  const handleStart = () => {
    if (!canStart) {
      return;
    }
    setTextSession(text, { title: 'Try Mode', save: false });
    navigate('reader');
  };

  const processFile = async (uri: string, name: string) => {
    try {
      console.log('Processing PDF:', uri);
      if (pdfExtractorRef.current) {
        const data = await pdfExtractorRef.current.extractPdf(uri);

        setTextSession(data.text, {
          title: name,
          save: false,
          type: 'pdf',
          outline: data.outline,
          pageWordCounts: data.pageWordCounts
        });

        navigate('reader');
      }
    } catch (err: any) {
      console.error('Error processing PDF:', err);
      // Ensure we see the error
      alert(`Error processing PDF: ${err?.message || String(err)}`);
    }
  };

  const handlePdfPick = async () => {
    try {
      const result = await getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        await processFile(file.uri, file.name);
      }
    } catch (err) {
      console.error('Error picking PDF:', err);
    }
  };

  // Web Drag and Drop handlers
  const dropZoneProps = Platform.OS === 'web' ? {
    onDragOver: (e: any) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isDragging) setIsDragging(true);
    },
    onDragEnter: (e: any) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
    },
    onDragLeave: (e: any) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
    },
    onDrop: (e: any) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (file.type === 'application/pdf') {
          // Create a URL for the file object to be compatible with pdfjs-dist
          const uri = URL.createObjectURL(file);
          processFile(uri, file.name);
        } else {
          alert('Please drop a PDF file.');
        }
      }
    }
  } : {};

  return (
    <View style={[styles.container, { paddingTop: insets.top + 40 }]}>
      <Backdrop />
      {/* Hidden PDF Extractor */}
      <PdfExtractor ref={pdfExtractorRef} />

      <ScrollView showsVerticalScrollIndicator={false} keyboardDismissMode='on-drag' contentContainerStyle={{ gap: spacing.lg }}>
        <View style={styles.header}>
          <Text style={styles.title}>OneWord</Text>
        </View>

        <View style={styles.inputBlock}>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            placeholder="Drop in an article, essay, or anything you want to read fast."
            placeholderTextColor={colors.mutedInk}
            style={styles.input}
            textAlignVertical="top"
            scrollEnabled
          />
          <Pressable
            style={[
              styles.primaryButton,
              !canStart && styles.primaryButtonDisabled,
            ]}
            onPress={handleStart}
            disabled={!canStart}
          >
            <Text style={styles.primaryButtonText}>Start reading</Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.pdfCard,
            isDragging && styles.pdfCardActive
          ]}
          {...dropZoneProps}
        >
          <Text style={styles.label}>Import PDF</Text>
          <Text style={styles.body}>
            {isDragging ? 'Drop PDF here' : 'PDF extraction will live here. Scanned PDFs show a friendly warning.'}
          </Text>
          <Pressable
            style={[styles.secondaryButton, isDragging && styles.secondaryButtonActive]}
            onPress={handlePdfPick}
          >
            <Text style={styles.secondaryButtonText}>Choose a PDF</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    backgroundColor: colors.background,
    gap: spacing.lg,
  },
  header: {
    marginTop: spacing.lg,
  },
  eyebrow: {
    fontFamily: fonts.mono,
    textTransform: 'uppercase',
    letterSpacing: 2,
    color: colors.mutedInk,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  subhead: {
    fontSize: 16,
    color: colors.mutedInk,
    maxWidth: 520,
  },
  inputBlock: {
    gap: spacing.md,
  },
  label: {
    fontSize: 14,
    color: colors.mutedInk,
    fontFamily: fonts.mono,
  },
  input: {
    minHeight: 160,
    maxHeight: 240,
    borderWidth: 1,
    borderColor: colors.stroke,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  primaryButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  primaryButtonPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: fonts.mono,
  },
  pdfCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.stroke,
    gap: spacing.md,
    borderStyle: 'dashed', // visual hint for drop zone possibility
  },
  pdfCardActive: {
    borderColor: colors.accent,
    backgroundColor: colors.surface,
    borderStyle: 'solid',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.stroke,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  secondaryButtonActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  secondaryButtonText: {
    fontFamily: fonts.mono,
    color: colors.ink,
  },
  body: {
    color: colors.mutedInk,
  },
});
