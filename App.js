import React from 'react';
import { TouchableOpacity, Text } from 'react-native'
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Auth0Provider } from 'react-native-auth0';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import ItemsScreen from './src/screens/ItemsScreen';
import RecipesScreen from './src/screens/RecipesScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <Auth0Provider 
        domain="shopsync.eu.auth0.com" 
        clientId="XkfZw7RZVYOV83ZTN6kgohunzZOrjV8M"
      >
        <NavigationContainer>
          <Stack.Navigator 
            initialRouteName="Login"
            screenOptions={{ headerBackTitleVisible: false }}>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen 
                name="Home" 
                component={HomeScreen} 
                options={{ 
                    title: 'ShopSync 🛒',
                    headerBackButtonDisplayMode: "minimal"
                }} />
            <Stack.Screen 
                name="Items" 
                component={ItemsScreen} 
                options={({ route }) => ({ 
                    title: route.params?.listName || 'Artikli',
                    headerBackButtonDisplayMode: "minimal"
                })} 
            />
            <Stack.Screen 
                name="Recipes" 
                component={RecipesScreen} 
                options={{ 
                    title: 'Moji Recepti 🍳',
                    headerBackButtonDisplayMode: "minimal"
                }} 
            />
          </Stack.Navigator>
        </NavigationContainer>
      </Auth0Provider>
    </SafeAreaProvider>
  );
}