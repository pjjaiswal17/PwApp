import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, TextInput, Button, Alert, Share} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Buffer } from 'buffer';
import { pick } from '@react-native-documents/picker';
import RNFS from 'react-native-fs';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

const STORAGE_KEY = '@sections';

const WelcomeScreen: React.FC<Props> = ({ navigation }) => {
  const [sections, setSections] = useState<string[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [sectionName, setSectionName] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    loadSections();
  }, []);

  const loadSections = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) setSections(JSON.parse(data));
    } catch (error) {
      console.error('Failed to load sections:', error);
    }
  };

  const saveSections = async (updatedSections: string[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSections));
    } catch (error) {
      console.error('Failed to save sections:', error);
    }
  };

  const openModal = (index: number | null = null) => {
    if (index !== null) {
      setSectionName(sections[index]);
      setEditingIndex(index);
    } else {
      setSectionName('');
      setEditingIndex(null);
    }
    setModalVisible(true);
  };

  const handleSaveSection = () => {
    if (sectionName.trim() === '') return;

    let updated: string[];
    if (editingIndex !== null) {
      updated = [...sections];
      updated[editingIndex] = sectionName;
    } else {
      updated = [...sections, sectionName];
    }

    setSections(updated);
    saveSections(updated);

    setModalVisible(false);
    setSectionName('');
    setEditingIndex(null);
  };

  const confirmDelete = (index: number) => {
    Alert.alert(
      'Delete Section',
      `Are you sure you want to delete "${sections[index]}"?`,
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

  const handleDelete = (index: number) => {
    const updated = sections.filter((_, i) => i !== index);
    setSections(updated);
    saveSections(updated);
  };

  const handleSectionPress = (name: string) => {
    navigation.navigate('Section', { sectionName: name });
  };

  const exportAllData = async () => {
    try {
      const sectionList = await AsyncStorage.getItem(STORAGE_KEY);
      let data: Record<string, any> = {};
      if (sectionList) {
        const sections: string[] = JSON.parse(sectionList);
        data[STORAGE_KEY] = sections;

        for (const section of sections) {
          const key = `@section:${section}`;
          const value = await AsyncStorage.getItem(key);
          data[key] = value;
        }
      }

      const encoded = Buffer.from(JSON.stringify(data)).toString('base64');

      await Share.share({
        message: encoded,
        title: 'Exported App Data',
      });
    } catch (e) {
      Alert.alert('Export Failed', 'Something went wrong.');
      console.error(e);
    }
  };

  const importAllData = async () => {
    try {
      const [res] = await pick({
        fileTypes: ['public.item'],
      });

      const fileContent = await RNFS.readFile(res.uri, 'utf8');
      const decoded = Buffer.from(fileContent, 'base64').toString('utf-8');
      const data = JSON.parse(decoded);

      const entries = Object.entries(data);
      await AsyncStorage.multiSet(
        entries.map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)])
      );

      await loadSections();
      Alert.alert('Success', 'Data imported from file!');
    } catch (e) {
      if ((e as any)?.message !== 'USER_CANCELLED') {
        Alert.alert('Import Failed', 'Error reading or parsing file.');
        console.error(e);
      }
    }
  };


  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to the App!</Text>

      <FlatList
        data={sections}
        keyExtractor={(item, index) => `${item}-${index}`}
        style={styles.sectionList}
        renderItem={({ item, index }) => (
          <View style={styles.sectionItem}>
            <TouchableOpacity
              style={styles.sectionButton}
              onPress={() => handleSectionPress(item)}
              onLongPress={() => setSelectedIndex(index)}
            >
              <Text style={styles.sectionText}>{item}</Text>
            </TouchableOpacity>

            {selectedIndex === index && (
              <View style={styles.sectionActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => {
                    openModal(index);
                    setSelectedIndex(null);
                  }}
                >
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => {
                    confirmDelete(index);
                    setSelectedIndex(null);
                  }}
                >
                  <Text style={styles.actionText}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => openModal()}>
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>

      <View style={{ marginTop: 20 }}>
        <Button title="Export All App Data" onPress={exportAllData} />
        <View style={{ height: 10 }} />
        <Button title="Import App Data from File" onPress={importAllData} />
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingIndex !== null ? 'Edit Section' : 'Add Section'}
            </Text>
            <TextInput
              placeholder="Enter Section Name"
              value={sectionName}
              onChangeText={setSectionName}
              style={styles.input}
            />
            <Button title="Save" onPress={handleSaveSection} />
            <View style={{ marginTop: 10 }}>
              <Button title="Cancel" onPress={() => setModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default WelcomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingBottom: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  sectionList: {
    marginTop: 10,
  },
  sectionItem: {
    marginBottom: 20,
    borderBottomWidth: 1,
    borderColor: '#ddd',
    paddingBottom: 10,
  },
  sectionButton: {
    backgroundColor: '#007bff',
    padding: 15,
    borderRadius: 8,
  },
  sectionText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  sectionActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  editButton: {
    backgroundColor: '#ffc107',
    padding: 10,
    borderRadius: 5,
    flex: 1,
    marginRight: 10,
  },
  deleteButton: {
    backgroundColor: '#dc3545',
    padding: 10,
    borderRadius: 5,
    flex: 1,
    marginLeft: 10,
  },
  actionText: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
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
    minHeight: 40,
    textAlignVertical: 'top',
  },
});
