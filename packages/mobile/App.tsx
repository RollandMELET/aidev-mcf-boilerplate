import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Home } from './src/components/Home';
import { Login } from './src/components/Login';
import Settings from './src/screens/Settings';
import { auth } from './src/config/firebase';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [user, setUser] = useState(auth.currentUser);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
    });
    return unsubscribe;
  }, []);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }}>
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: true,
              headerStyle: {
                backgroundColor: '#fff',
              },
              headerTintColor: '#007AFF',
            }}
          >
            {!user ? (
              <Stack.Screen 
                name="Login" 
                component={Login}
                options={{ headerShown: false }}
              />
            ) : (
              <>
                <Stack.Screen 
                  name="Home" 
                  component={Home}
                  options={{ headerShown: false }}
                />
                <Stack.Screen 
                  name="Settings" 
                  component={Settings}
                  options={{
                    title: 'Settings',
                    headerBackTitle: 'Back',
                  }}
                />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </View>
    </SafeAreaProvider>
  );
}
