import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, Text, View, Button, 
  FlatList, TextInput, Alert, TouchableOpacity, Modal 
} from 'react-native';
import { useAuth0 } from 'react-native-auth0';
import { useFocusEffect } from '@react-navigation/native';
import { BASE_URL } from '../services/api';

const HomeScreen = ({ navigation, route }) => {
  const { user, clearSession } = useAuth0();
  const [dbUser, setDbUser] = useState(null);
  const accessToken = route.params?.token;

  const [lists, setLists] = useState([]);
  const [isFetching, setIsFetching] = useState(false);
  const [newListName, setNewListName] = useState('');

  // Stanja za modal za posodobitev imena
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [tempName, setTempName] = useState('');

  const fetchLists = useCallback(async () => {
    if (!accessToken) return;
    setIsFetching(true);
    try {
      const response = await fetch(`${BASE_URL}/shopping-lists`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (response.ok) {
        const data = await response.json();
        setLists(data);
      }
    } catch (err) {
      console.log("Fetch lists error:", err);
    } finally {
      setIsFetching(false);
    }
  }, [accessToken]);

  const fetchMyProfile = useCallback(async () => {
    if (!accessToken) return;
    try {
      const response = await fetch(`${BASE_URL}/users/me`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (response.ok) {
        const data = await response.json();
        setDbUser(data);
        
        // Če uporabnik v bazi nima imena ali je to privzeto, odpri modal
        if (!data.name || data.name === 'Neznan Uporabnik') {
          setNameModalVisible(true);
        }
      }
    } catch (err) {
      console.log("Fetch profile error:", err);
    }
  }, [accessToken]);

  // Funkcija za posodobitev imena na backendu
  const handleUpdateName = async () => {
    if (!tempName.trim()) {
      Alert.alert("Napaka", "Prosim vnesi svoje ime.");
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/users/update-name`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(tempName)
      });

      if (response.ok) {
        const updatedUser = await response.json();
        setDbUser(updatedUser);
        setNameModalVisible(false);
        Alert.alert("Uspeh", "Tvoje ime je bilo posodobljeno!");
      } else {
        Alert.alert("Napaka", "Posodobitev imena ni uspela.");
      }
    } catch (err) {
      Alert.alert("Napaka", "Povezava s strežnikom ni uspela.");
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchLists();
      fetchMyProfile();
    }, [fetchLists, fetchMyProfile])
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity 
          onPress={async () => {
            await clearSession();
            navigation.replace('Login');
          }}
          style={{ marginRight: 15 }}
        >
          <Text style={{ color: '#FF3B30', fontWeight: 'bold', fontSize: 16 }}>
            Odjava
          </Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, clearSession]);

  const handleCreateList = async () => {
    if (!newListName.trim()) return;
    try {
      const response = await fetch(`${BASE_URL}/shopping-lists`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: newListName })
      });
      if (response.ok) {
        setNewListName('');
        fetchLists();
      }
    } catch (err) {
      Alert.alert("Napaka", "Povezava do strežnika ni uspela.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.welcome}>
        Pozdravljen, {dbUser?.name || user?.name || 'Uporabnik'}!
      </Text>
      
      <TouchableOpacity 
        style={styles.recipeButton} 
        onPress={() => navigation.navigate('Recipes', { token: accessToken })}
      >
        <Text style={styles.recipeButtonText}>Moji Recepti</Text>
      </TouchableOpacity>

      <View style={styles.inputContainer}>
        <TextInput 
          style={styles.input}
          placeholder="Ime novega seznama..."
          value={newListName}
          onChangeText={setNewListName}
        />
        <Button title="Dodaj" onPress={handleCreateList} />
      </View>

      <FlatList
        data={lists}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.listItem}
            onPress={() => navigation.navigate('Items', { 
              listId: item.id, 
              listName: item.name,
              token: accessToken 
            })}
          >
            <Text style={styles.itemText}>{item.name}</Text>
          </TouchableOpacity>
        )}
        refreshing={isFetching}
        onRefresh={fetchLists}
      />

      {/* POP-UP ZA POSODOBITEV IMENA */}
      <Modal
        visible={nameModalVisible}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Dobrodošel v ShopSync!</Text>
            <Text style={styles.modalSubtitle}>Vidim, da si nov tukaj. Kako ti je ime?</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Vnesi svoje ime..."
              value={tempName}
              onChangeText={setTempName}
              autoFocus={true}
            />
            
            <TouchableOpacity style={styles.saveBtn} onPress={handleUpdateName}>
              <Text style={styles.saveBtnText}>Shrani in nadaljuj</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View> 
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  welcome: { fontSize: 20, marginBottom: 20, fontWeight: 'bold', color: '#333' },
  inputContainer: { flexDirection: 'row', marginBottom: 20 },
  input: { flex: 1, backgroundColor: '#fff', padding: 10, borderRadius: 5, marginRight: 10, borderWidth: 1, borderColor: '#ddd' },
  listItem: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 10, elevation: 2 },
  itemText: { fontSize: 18 },
  recipeButton: {
    backgroundColor: '#6beb8b',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center'
  },
  recipeButtonText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  
  // Stili za Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalContent: {
    width: '85%',
    backgroundColor: 'white',
    padding: 25,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 10
  },
  modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 10 },
  modalSubtitle: { fontSize: 14, color: '#666', marginBottom: 20, textAlign: 'center' },
  modalInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
    fontSize: 16
  },
  saveBtn: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center'
  },
  saveBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});

export default HomeScreen;