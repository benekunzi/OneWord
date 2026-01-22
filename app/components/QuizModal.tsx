import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../src/theme';
import { Question } from '../../src/types/challenge';

interface QuizModalProps {
    visible: boolean;
    questions: Question[];
    onComplete: (accuracy: number) => void;
}

export default function QuizModal({ visible, questions, onComplete }: QuizModalProps) {
    const [answers, setAnswers] = useState<{ [key: string]: number }>({});
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

    const handleAnswer = (optionIndex: number) => {
        const question = questions[currentQuestionIndex];
        setAnswers(prev => ({ ...prev, [question.id]: optionIndex }));

        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
        } else {
            // Finished
            calculateResults(optionIndex); // Pass last answer directly to include it
        }
    };

    const calculateResults = (lastAnswerIndex: number) => {
        // We need to form the complete answers object first
        const question = questions[currentQuestionIndex];
        const finalAnswers = { ...answers, [question.id]: lastAnswerIndex };

        let correctCount = 0;
        questions.forEach(q => {
            if (finalAnswers[q.id] === q.correctIndex) {
                correctCount++;
            }
        });

        const accuracy = Math.round((correctCount / questions.length) * 100);
        onComplete(accuracy);
    };

    if (!questions || questions.length === 0) return null;

    const currentQuestion = questions[currentQuestionIndex];

    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent={false} // Full screen for focus
        >
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.progress}>Question {currentQuestionIndex + 1} of {questions.length}</Text>
                </View>

                <View style={styles.content}>
                    <Text style={styles.questionText}>{currentQuestion.text}</Text>

                    <View style={styles.optionsContainer}>
                        {currentQuestion.options.map((option, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.optionButton}
                                onPress={() => handleAnswer(index)}
                            >
                                <Text style={styles.optionText}>{option}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        padding: spacing.lg,
        justifyContent: 'center',
    },
    header: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    progress: {
        ...typography.caption,
        color: colors.mutedInk,
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
    },
    questionText: {
        ...typography.h3,
        color: colors.ink,
        textAlign: 'center',
        marginBottom: 40,
    },
    optionsContainer: {
        gap: spacing.md,
    },
    optionButton: {
        backgroundColor: colors.surface,
        padding: spacing.lg,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.stroke,
    },
    optionText: {
        ...typography.body,
        color: colors.ink,
        textAlign: 'center',
    },
});
