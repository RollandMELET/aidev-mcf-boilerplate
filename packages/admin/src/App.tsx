import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material';
import { Login } from './components/Login';
import { Home } from './components/Home';
import { Users } from './components/Users';
import { Prompts } from './components/Prompts';
import { Scripts } from './components/Scripts';
import { AdminLayout } from './components/Layout/AdminLayout';
import { auth, db } from './config/firebase';
import { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

const theme = createTheme({
  palette: {
    primary: {
      main: '#000000',
    },
  },
});

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
}

export const AuthContext = React.createContext<AuthContextType>({
  user: null,
  isAdmin: false,
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = React.useContext(AuthContext);

  if (!user || !isAdmin) {
    return <Navigate to="/login" />;
  }

  return <AdminLayout>{children}</AdminLayout>;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setUser(user);
      
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          setIsAdmin(userDoc.data()?.isAdmin || false);
        } catch (error) {
          console.error('Error checking user admin status:', error);
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return null;
  }

  return (
    <ThemeProvider theme={theme}>
      <AuthContext.Provider value={{ user, isAdmin }}>
        <Router>
          <Routes>
            <Route 
              path="/login" 
              element={user && isAdmin ? <Navigate to="/" /> : <Login />} 
            />
            <Route 
              path="/" 
              element={
                <ProtectedRoute>
                  <Home />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/users" 
              element={
                <ProtectedRoute>
                  <Users />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/prompts" 
              element={
                <ProtectedRoute>
                  <Prompts />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/scripts" 
              element={
                <ProtectedRoute>
                  <Scripts />
                </ProtectedRoute>
              } 
            />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
      </AuthContext.Provider>
    </ThemeProvider>
  );
}

export default App;
