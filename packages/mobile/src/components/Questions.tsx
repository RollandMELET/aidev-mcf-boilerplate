import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

interface QuestionsProps {
  currentQuestion: number;
  totalQuestions: number;
  question: string;
  onPrevious: () => void;
  onNext: (answer: string) => void;
  onNavigateToDashboard: () => void;
}

export const Questions: React.FC<QuestionsProps> = ({
  currentQuestion,
  totalQuestions,
  question,
  onPrevious,
  onNext,
  onNavigateToDashboard,
}) => {
  const [answer, setAnswer] = useState('');

  const handleNext = () => {
    onNext(answer);
    setAnswer('');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoEmoji}>🛷</Text>
            <Text style={styles.title}>Sales Sleigh</Text>
          </View>
          <TouchableOpacity 
            style={styles.dashboardButton} 
            onPress={onNavigateToDashboard}
          >
            <Text style={styles.dashboardText}>Dashboard</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.questionNumber}>
          Question {currentQuestion} of {totalQuestions}
        </Text>

        <Text style={styles.questionText}>{question}</Text>

        <TextInput
          style={styles.answerInput}
          placeholder="Type your answer here..."
          value={answer}
          onChangeText={setAnswer}
          multiline
          textAlignVertical="top"
          placeholderTextColor="#A0A0A0"
        />

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.previousButton]}
            onPress={onPrevious}
          >
            <Text style={styles.buttonText}>Previous</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.nextButton]}
            onPress={handleNext}
          >
            <Text style={styles.buttonText}>Next</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoEmoji: {
    fontSize: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  dashboardButton: {
    backgroundColor: '#000',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  dashboardText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  questionNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  questionText: {
    fontSize: 20,
    marginBottom: 20,
  },
  answerInput: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    marginBottom: 20,
    minHeight: 150,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  previousButton: {
    backgroundColor: '#E0E0E0',
  },
  nextButton: {
    backgroundColor: '#000',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
