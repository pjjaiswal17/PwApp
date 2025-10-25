import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Modal, TextInput, Button, Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Clipboard from '@react-native-clipboard/clipboard';
import ReactNativeBiometrics from 'react-native-biometrics';

type Props = NativeStackScreenProps<RootStackParamList, 'SubSection'>;

const SubSectionScreen: React.FC<Props> = ({ route }) => {
  const { sectionName } = route.params;
  const STORAGE_KEY = `@entries:${sectionName}`;

  const [entries, setEntries] = useState<{ name: string; password: string }[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showActionsIndex, setShowActionsIndex] = useState<number | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  useEffect(() => {
    const loadEntries = async () => {
      try {
        const storedEntries = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedEntries) {
          setEntries(JSON.parse(storedEntries));
        }
      } catch (error) {
        console.error('Error loading entries:', error);
      }
    };

    loadEntries();
  }, [STORAGE_KEY]);

  useEffect(() => {
    const saveEntries = async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      } catch (error) {
        console.error('Error saving entries:', error);
      }
    };

    saveEntries();
  }, [entries, STORAGE_KEY]);

  const handleAddOrUpdateEntry = () => {
    if (name.trim() === '' || password.trim() === '') return;

    if (selectedIndex !== null) {
      const updatedEntries = [...entries];
      updatedEntries[selectedIndex] = { name, password };
      setEntries(updatedEntries);
    } else {
      setEntries(prev => [...prev, { name, password }]);
    }

    setName('');
    setPassword('');
    setSelectedIndex(null);
    setModalVisible(false);
    setIsPasswordVisible(false);
  };

  const handleDelete = (index: number) => {
    const updated = entries.filter((_, i) => i !== index);
    setEntries(updated);
    setShowActionsIndex(null);
  };

  const confirmDelete = (index: number) => {
    Alert.alert(
      'Delete Entry',
      `Are you sure you want to delete "${entries[index].name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDelete(index),
        },
      ]
    );
  };

  const handleEdit = (index: number) => {
    const entry = entries[index];
    setName(entry.name);
    setPassword(entry.password);
    setSelectedIndex(index);
    setIsPasswordVisible(false);
    setModalVisible(true);
    setShowActionsIndex(null);
  };

  const handleCopy = (password: string) => {
    Clipboard.setString(password);
    Alert.alert('Copied!', 'Password has been copied to clipboard.');
    setShowActionsIndex(null);
  };

  const handleShowPassword = () => {
    const rnBiometrics = new ReactNativeBiometrics();

    rnBiometrics.isSensorAvailable()
      .then((resultObject) => {
        const { available } = resultObject;

        if (available) {
          rnBiometrics.simplePrompt({ promptMessage: 'Authenticate to view password' })
            .then((result) => {
              if (result.success) {
                setIsPasswordVisible(true);
              } else {
                Alert.alert('Authentication Failed', 'Biometric authentication failed.');
              }
            })
            .catch(() => {
              Alert.alert('Error', 'An error occurred during authentication.');
            });
        } else {
          Alert.alert('Unavailable', 'Biometric authentication not supported on this device.');
        }
      })
      .catch(() => {
        Alert.alert('Error', 'Could not check biometric availability.');
      });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{sectionName}</Text>

      <FlatList
        data={entries}
        keyExtractor={(item, index) => `${item.name}-${index}`}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={styles.entryItem}
            onPress={() => handleEdit(index)}
            onLongPress={() => setShowActionsIndex(index)}
          >
            <Text style={styles.entryText}>{item.name}</Text>

            {showActionsIndex === index && (
              <View style={styles.entryActions}>
                <TouchableOpacity style={styles.editButton} onPress={() => handleEdit(index)}>
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteButton} onPress={() => confirmDelete(index)}>
                  <Text style={styles.actionText}>Delete</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.copyButton} onPress={() => handleCopy(item.password)}>
                  <Text style={styles.actionText}>Copy</Text>
                </TouchableOpacity>
              </View>
            )}
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => {
        setModalVisible(true);
        setSelectedIndex(null);
        setName('');
        setPassword('');
        setIsPasswordVisible(false);
      }}>
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {selectedIndex !== null ? 'Edit Entry' : 'Add Entry'}
            </Text>

            <TextInput
              placeholder="Name"
              value={name}
              onChangeText={setName}
              style={styles.input}
            />
            <TextInput
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              style={styles.input}
              secureTextEntry={!isPasswordVisible}
            />

            <Button
              title={isPasswordVisible ? 'Hide Password' : 'Show Password'}
              onPress={isPasswordVisible ? () => setIsPasswordVisible(false) : handleShowPassword}
            />

            <Button title="Save" onPress={handleAddOrUpdateEntry} />
            <View style={{ marginTop: 10 }}>
              <Button title="Cancel" onPress={() => setModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default SubSectionScreen;


const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingBottom: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  entryItem: {
    padding: 15,
    backgroundColor: '#eee',
    marginBottom: 10,
    borderRadius: 8,
  },
  entryText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  entryActions: {
    flexDirection: 'row',
    marginTop: 10,
    justifyContent: 'flex-end',
  },
  editButton: {
    backgroundColor: '#ffc107',
    padding: 5,
    borderRadius: 5,
    marginLeft: 5,
  },
  deleteButton: {
    backgroundColor: '#dc3545',
    padding: 5,
    borderRadius: 5,
    marginLeft: 5,
  },
  copyButton: {
    backgroundColor: '#28a745',
    padding: 5,
    borderRadius: 5,
    marginLeft: 5,
  },
  actionText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    backgroundColor: '#28a745',
    borderRadius: 50,
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  fabText: {
    color: '#fff',
    fontSize: 30,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#000000aa',
    justifyContent: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    marginHorizontal: 30,
    borderRadius: 10,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
  },
});
