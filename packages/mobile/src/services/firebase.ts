import { 
  collection, 
  query, 
  orderBy, 
  getDocs,
  addDoc,
  where,
  Timestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, auth, functions } from '../config/firebase';
import { Question, Answer } from '../types/Question';
import { Script } from '../types/Script';

// Collection references
const questionsRef = collection(db, 'questions');
const answersRef = collection(db, 'answers');
const scriptsRef = collection(db, 'scripts');

// Initialize Functions
const generateSalesScriptFn = httpsCallable(functions, 'generateSalesScriptV2');

export const getQuestions = async (): Promise<Question[]> => {
  const q = query(questionsRef, orderBy('order', 'asc'));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as Question));
};

export const createScript = async (): Promise<string> => {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');

  const scriptDoc = await addDoc(scriptsRef, {
    userId,
    date: Timestamp.now(),
  });

  return scriptDoc.id;
};

export const saveAnswers = async (answers: { questionId: string; text: string; }[], scriptId: string) => {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');

  const savePromises = answers.map(answer => 
    addDoc(answersRef, {
      questionId: answer.questionId,
      userId,
      scriptId,
      text: answer.text,
      date: Timestamp.now(),
    })
  );

  await Promise.all(savePromises);
};

export const getUserScripts = async (): Promise<Script[]> => {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');

  const q = query(
    scriptsRef,
    where('userId', '==', userId),
    orderBy('date', 'desc')
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      date: data.date ? (data.date as Timestamp).toDate() : new Date(),
      updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : undefined
    } as Script;
  });
};

export const getAnswersByScriptId = async (scriptId: string): Promise<Answer[]> => {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');

  const q = query(
    answersRef,
    where('scriptId', '==', scriptId),
    where('userId', '==', userId)
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      date: data.date ? (data.date as Timestamp).toDate() : new Date()
    } as Answer;
  });
};

export const generateScript = async (scriptId: string): Promise<string> => {
  console.log('Starting generateScript...');
  console.log('Auth state:', !!auth.currentUser);
  
  // Check if user is authenticated
  if (!auth.currentUser) {
    console.log('No user found in generateScript');
    throw new Error('User must be authenticated to generate a script');
  }

  try {
    console.log('Getting fresh ID token...');
    // Get the ID token
    const token = await auth.currentUser.getIdToken(true); // Force refresh the token
    console.log('Got fresh token');
    
    console.log('Calling Cloud Function...');
    const result = await generateSalesScriptFn({ scriptId });
    console.log('Cloud Function returned:', result);
    
    return (result.data as any).script;  // Updated to match V2 response format
  } catch (error) {
    console.error('Error in generateScript:', error);
    if (error instanceof Error) {
      console.log('Error type:', error.constructor.name);
      console.log('Error message:', error.message);
    }
    throw error;
  }
};
