import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { auth } from '../config/firebase';
import { signOut } from 'firebase/auth';
import { Script } from '../types/Script';
import { Questions } from './Questions';
import { ScriptView } from './ScriptView';
import { Question, Answer } from '../types/Question';
import { 
  getQuestions, 
  saveAnswers, 
  getUserScripts, 
  getAnswersByScriptId,
  createScript,
  generateScript,
} from '../services/firebase';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../config/colors';

export const Home = () => {
  const navigation = useNavigation();
  const [scripts, setScripts] = useState<Script[]>([]);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ questionId: string; text: string; }[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedScript, setSelectedScript] = useState<{
    script: Script;
    answers: Answer[];
  } | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [fetchedQuestions, fetchedScripts] = await Promise.all([
        getQuestions(),
        getUserScripts(),
      ]);
      setQuestions(fetchedQuestions);
      setScripts(fetchedScripts);
      setError(null);
    } catch (err) {
      setError('Failed to load data. Please try again.');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleStartGeneration = () => {
    setIsGeneratingScript(true);
    setCurrentQuestionIndex(0);
    setAnswers([]);
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleNextQuestion = async (answer: string) => {
    const currentQuestion = questions[currentQuestionIndex];
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = {
      questionId: currentQuestion.id,
      text: answer,
    };
    setAnswers(newAnswers);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      try {
        // Debug logging
        console.log('Current user:', auth.currentUser?.uid);
        console.log('Is user signed in:', !!auth.currentUser);

        // Check authentication first
        if (!auth.currentUser) {
          console.log('No user found, redirecting to sign in');
          setError('Please sign in to generate a script');
          return;
        }

        setLoading(true);
        setError(''); // Clear any previous errors
        
        console.log('Creating script...');
        const scriptId = await createScript();
        console.log('Script created with ID:', scriptId);
        
        console.log('Saving answers...');
        await saveAnswers(newAnswers, scriptId);
        console.log('Answers saved');
        
        // Generate the script and get its content
        console.log('Generating script...');
        const content = await generateScript(scriptId);
        console.log('Script generated');
        
        // Create a script object with the content
        const script: Script = {
          id: scriptId,
          userId: auth.currentUser.uid,
          date: new Date(),
          content,
        };
        
        // Show the script view
        setSelectedScript({ 
          script,
          answers: newAnswers.map((answer) => ({
            id: '', // We don't need the answer IDs for display
            questionId: answer.questionId,
            text: answer.text,
            createdAt: new Date(),
          }))
        });
        
        setIsGeneratingScript(false);
        setLoading(false);
        
        // Reload scripts in the background
        loadInitialData();
      } catch (err) {
        console.error('Error generating script:', err);
        let errorMessage = 'Failed to generate script. Please try again.';
        
        // Handle specific error cases
        if (err instanceof Error) {
          console.log('Error type:', err.constructor.name);
          console.log('Error message:', err.message);
          if (err.message.includes('unauthenticated') || err.message.includes('must be authenticated')) {
            errorMessage = 'Please sign in to generate a script';
          }
        }
        
        setError(errorMessage);
        setLoading(false);
      }
    }
  };

  const handleViewScript = async (script: Script) => {
    try {
      const scriptAnswers = await getAnswersByScriptId(script.id);
      setSelectedScript({ script, answers: scriptAnswers });
    } catch (err) {
      console.error('Error loading script answers:', err);
      setError('Failed to load script answers. Please try again.');
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#000" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (selectedScript) {
    return (
      <ScriptView
        questions={questions}
        answers={selectedScript.answers}
        script={selectedScript.script}
        onClose={() => setSelectedScript(null)}
      />
    );
  }

  if (isGeneratingScript && questions.length > 0) {
    return (
      <Questions
        currentQuestion={currentQuestionIndex + 1}
        totalQuestions={questions.length}
        question={questions[currentQuestionIndex].text}
        onPrevious={handlePreviousQuestion}
        onNext={handleNextQuestion}
        onNavigateToDashboard={() => setIsGeneratingScript(false)}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoEmoji}>🛷</Text>
              <View>
                <Text style={styles.title}>Sales Sleigh</Text>
              </View>
            </View>
            <Ionicons 
              name="settings-outline" 
              size={24} 
              color={colors.primary}
              style={styles.settingsIcon}
              onPress={() => navigation.navigate('Settings')}
            />
          </View>
        </View>

        {error && (
          <Text style={styles.errorText}>{error}</Text>
        )}

        <Text style={styles.heading}>Discovery Call Script Generator</Text>

        <TouchableOpacity 
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={handleStartGeneration}
        >
          <Text style={styles.buttonText}>Generate New Script</Text>
        </TouchableOpacity>

        <View style={styles.scriptsContainer}>
          <Text style={styles.subHeading}>Past Scripts</Text>
          
          <ScrollView style={styles.scriptsList}>
            {scripts.map((script) => (
              <View key={script.id} style={styles.scriptItem}>
                <Text style={styles.scriptDate}>{formatDate(script.date)}</Text>
                <TouchableOpacity 
                  style={styles.viewButton}
                  onPress={() => handleViewScript(script)}
                >
                  <Text style={styles.viewButtonText}>View</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 40,
    backgroundColor: colors.background,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 15,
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
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  errorText: {
    color: 'red',
    marginBottom: 20,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '600',
  },
  scriptsContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    padding: 20,
  },
  subHeading: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
  },
  scriptsList: {
    flex: 1,
  },
  scriptItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  scriptDate: {
    fontSize: 16,
  },
  viewButton: {
    backgroundColor: '#E0E0E0',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  viewButtonText: {
    fontSize: 16,
    color: '#000',
  },
  settingsIcon: {
    padding: 5,
  },
});
