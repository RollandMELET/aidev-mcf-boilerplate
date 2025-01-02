import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Question, Answer } from '../types/Question';
import { Script } from '../types/Script';

interface ScriptViewProps {
  questions: Question[];
  answers: Answer[];
  script: Script;
  onClose: () => void;
}

export const ScriptView: React.FC<ScriptViewProps> = ({
  questions,
  answers,
  script,
  onClose,
}) => {
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getAnswerForQuestion = (questionId: string) => {
    return answers.find(answer => answer.questionId === questionId)?.text || '';
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoEmoji}>🛷</Text>
            <Text style={styles.title}>Sales Sleigh</Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.date}>{formatDate(script.date)}</Text>

        <ScrollView style={styles.content}>
          {/* Generated Script Section */}
          <View style={styles.scriptContainer}>
            <Text style={styles.sectionTitle}>Generated Script</Text>
            <View style={styles.scriptContent}>
              <Text style={styles.scriptText}>{script.content}</Text>
            </View>
          </View>

          {/* Questions and Answers Section */}
          <Text style={styles.sectionTitle}>Your Responses</Text>
          {questions.map((question, index) => (
            <View key={question.id} style={styles.questionContainer}>
              <Text style={styles.questionNumber}>Question {index + 1}</Text>
              <Text style={styles.questionText}>{question.text}</Text>
              <View style={styles.answerContainer}>
                <Text style={styles.answerLabel}>Your Answer:</Text>
                <Text style={styles.answerText}>
                  {getAnswerForQuestion(question.id)}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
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
    marginBottom: 20,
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
  closeText: {
    fontSize: 16,
    color: '#000',
  },
  date: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
  },
  content: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 15,
    marginTop: 25,
  },
  scriptContainer: {
    marginBottom: 30,
  },
  scriptContent: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 15,
  },
  scriptText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#000',
  },
  questionContainer: {
    marginBottom: 30,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 15,
  },
  questionNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 5,
  },
  questionText: {
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 15,
  },
  answerContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
  },
  answerLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  answerText: {
    fontSize: 16,
    lineHeight: 24,
  },
});
