import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import SectionScreen from '../screens/SectionScreen';
import SubSectionScreen from '../screens/SubSectionScreen';

export type RootStackParamList = {
    Home: undefined;
    Welcome: undefined;
    Section: { sectionName: string };
    SubSection: { subsectionName: string };
  };

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Section" component={SectionScreen} />
        <Stack.Screen name="SubSection" component={SubSectionScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
