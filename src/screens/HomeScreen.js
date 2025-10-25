import React from 'react';
import { View, Button, StyleSheet, Alert } from 'react-native';
import ReactNativeBiometrics from 'react-native-biometrics';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const handleBiometricAuth = async () => {
    const rnBiometrics = new ReactNativeBiometrics();

    const { available, biometryType } = await rnBiometrics.isSensorAvailable();

    if (!available) {
      Alert.alert('Biometrics not supported on this device');
      return;
    }

    const { success } = await rnBiometrics.simplePrompt({
      promptMessage: 'Authenticate with Biometrics',
    });

    if (success) {
      navigation.navigate('Welcome');
    } else {
      Alert.alert('Authentication failed');
    }
  };

  return (
    <View style={styles.container}>

      <View style={{ marginTop: 20 }}>
        <Button title="Use Biometric" onPress={handleBiometricAuth} />
      </View>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1, justifyContent: 'center', alignItems: 'center'
  }
});
