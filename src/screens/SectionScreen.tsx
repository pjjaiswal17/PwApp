import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, Button, Modal, TextInput, Alert, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Section'>;

const SectionScreen: React.FC<Props> = ({ route, navigation }) => {
  const { sectionName } = route.params;
  const STORAGE_KEY = `@section:${sectionName}`;

  const [items, setItems] = useState<string[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [itemName, setItemName] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) setItems(JSON.parse(data));
    } catch (e) {
      console.error('Load error:', e);
    }
  };

  const saveItems = async (updated: string[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Save error:', e);
    }
  };

  const openModal = (index: number | null = null) => {
    if (index !== null) {
      setItemName(items[index]);
      setEditingIndex(index);
    } else {
      setItemName('');
      setEditingIndex(null);
    }
    setModalVisible(true);
  };

  const handleSave = () => {
    if (itemName.trim() === '') return;

    let updated = [...items];
    if (editingIndex !== null) {
      updated[editingIndex] = itemName;
    } else {
      updated.push(itemName);
    }

    setItems(updated);
    saveItems(updated);
    setModalVisible(false);
    setItemName('');
    setEditingIndex(null);
  };

  const handleDelete = (index: number) => {
    const updated = items.filter((_, i) => i !== index);
    setItems(updated);
    saveItems(updated);
  };

  const confirmDelete = (index: number) => {
    Alert.alert('Delete', `Delete "${items[index]}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', onPress: () => handleDelete(index), style: 'destructive' },
    ]);
  };

  const handleItemPress = (name: string) => {
    navigation.navigate('SubSection', { sectionName: name }); // OR open another screen
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Subsections of {sectionName}</Text>
      <FlatList
        data={items}
        keyExtractor={(item, index) => `${item}-${index}`}
        renderItem={({ item, index }) => (
          <View style={styles.item}>
            <TouchableOpacity
              style={styles.button}
              onPress={() => handleItemPress(item)}
              onLongPress={() => setSelectedIndex(index)}
            >
              <Text style={styles.buttonText}>{item}</Text>
            </TouchableOpacity>
            {selectedIndex === index && (
              <View style={styles.actions}>
                <Button title="Edit" onPress={() => openModal(index)} />
                <Button title="Delete" onPress={() => confirmDelete(index)} />
              </View>
            )}
          </View>
        )}
      />
      <TouchableOpacity style={styles.fab} onPress={() => openModal()}>
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modal}>
          <View style={styles.modalBox}>
            <TextInput
              value={itemName}
              onChangeText={setItemName}
              placeholder="Enter name"
              style={styles.input}
            />
            <Button title="Save" onPress={handleSave} />
            <Button title="Cancel" onPress={() => setModalVisible(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default SectionScreen;

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  item: { marginBottom: 10 },
  button: { backgroundColor: '#007bff', padding: 15, borderRadius: 6 },
  buttonText: { color: '#fff', fontWeight: 'bold' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  fab: {
    position: 'absolute', bottom: 20, right: 20,
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#28a745', alignItems: 'center', justifyContent: 'center',
  },
  fabText: { color: '#fff', fontSize: 30 },
  modal: { flex: 1, backgroundColor: '#000000aa', justifyContent: 'center' },
  modalBox: { backgroundColor: '#fff', margin: 30, padding: 20, borderRadius: 10 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 10, marginBottom: 10 },
});
