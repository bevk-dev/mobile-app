import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  FlatList, 
  StyleSheet, 
  ActivityIndicator, 
  Button, 
  Alert, 
  TouchableOpacity,
  Modal
} from 'react-native';
import { BASE_URL } from '../services/api'; 
import { useFocusEffect } from '@react-navigation/native';

const ItemsScreen = ({ route, navigation }) => {
  const { listId, token, listName } = route.params;
  
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newItemName, setNewItemName] = useState('');
  const [quantity, setNewQuantity] = useState('1');

  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [friendEmail, setFriendEmail] = useState('');

  // Nastavitev gumbov v glavi (Header)
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity 
            onPress={() => setShareModalVisible(true)} 
            style={{ marginRight: 15 }}
          >
            <Text style={styles.headerBtnBlue}>Deli</Text>
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation, listName]);

  useFocusEffect(
    React.useCallback(() => {
      fetchItems();
    }, [listId])
  );

  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/shopping-lists/${listId}/items`, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      if (!response.ok) throw new Error("Napaka pri pridobivanju");
      const data = await response.json();
      setItems(data);
    } catch (error) {
      Alert.alert("Napaka", "Ni mogoče naložiti artiklov.");
    } finally {
      setLoading(false);
    }
  };

  const addItem = async () => {
    if (!newItemName.trim()) return;
    try {
      const response = await fetch(`${BASE_URL}/shopping-lists/${listId}/items`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          name: newItemName, 
          quantity: parseInt(quantity) || 1,
          unit: 'kos' 
        })
      });
      if (response.ok) {
        setNewItemName('');
        setNewQuantity('1');
        fetchItems();
      }
    } catch (err) {
      Alert.alert("Napaka", "Dodajanje ni uspelo.");
    }
  };

  const togglePurchased = async (itemId) => {
    try {
      const response = await fetch(`${BASE_URL}/items/${itemId}/purchase`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) fetchItems();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteItem = async (itemId) => {
    try {
      const response = await fetch(`${BASE_URL}/items/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) fetchItems();
    } catch (err) {
      console.error(err);
    }
  };

  // LOGIKA ZA BRISANJE CELOTNEGA SEZNAMA
  const confirmDeleteList = () => {
    Alert.alert(
      "Izbriši seznam",
      `Ali si prepričan, da želiš izbrisati celoten seznam "${listName}"?`,
      [
        { text: "Prekliči", style: "cancel" },
        { text: "Izbriši", style: "destructive", onPress: handleDeleteList }
      ]
    );
  };

  const handleDeleteList = async () => {
    try {
      const response = await fetch(`${BASE_URL}/shopping-lists/${listId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        Alert.alert("Uspeh", "Seznam izbrisan.");
        navigation.goBack(); 
      } else {
        Alert.alert("Napaka", "Seznama ni bilo mogoče izbrisati.");
      }
    } catch (err) {
      Alert.alert("Napaka", "Težava pri povezavi.");
    }
  };

  const handleShareList = async (targetListId, targetEmail) => {
    if (!targetEmail || targetEmail.trim() === '') {
        Alert.alert("Napaka", "Prosim vnesi email prijatelja.");
        return;
    }
    try {
        const userResponse = await fetch(`${BASE_URL}/users/${encodeURIComponent(targetEmail)}`, {
            headers: { 'Authorization': `Bearer ${token}` } 
        });
        if (!userResponse.ok) {
            Alert.alert("Napaka", "Uporabnik ne obstaja.");
            return;
        }
        const friendData = await userResponse.json();
        const shareResponse = await fetch(`${BASE_URL}/shopping-lists/${targetListId}/share`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ friendAuth0Id: friendData.auth0Id })
        });
        if (shareResponse.ok) {
            Alert.alert("Uspeh", "Seznam deljen!");
            setShareModalVisible(false);
            setFriendEmail('');
        }
    } catch (err) {
        Alert.alert("Napaka", "Nekaj je šlo narobe.");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <TextInput 
          style={[styles.input, { flex: 3 }]} 
          placeholder="Ime artikla..."
          value={newItemName}
          onChangeText={setNewItemName}
        />
        <TextInput 
          style={[styles.input, { flex: 1, textAlign: 'center' }]} 
          placeholder="Št."
          value={quantity}
          onChangeText={setNewQuantity}
          keyboardType="numeric"
        />
        <Button title="Dodaj" onPress={addItem} />
      </View>

      {loading && items.length === 0 ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={[styles.itemRow, item.purchased && styles.purchasedRow]}>

              <TouchableOpacity style={{ flex: 1 }} onPress={() => togglePurchased(item.id)}>
                <Text style={[styles.itemName, item.purchased && styles.strikeThrough]}>
                  {item.name}
                </Text>
                <Text style={styles.itemDetails}>{item.quantity} {item.unit}</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => deleteItem(item.id)} style={styles.deleteButton}>
                <Text style={{ color: 'red', fontWeight: 'bold' }}>X</Text>
              </TouchableOpacity>

              
            </View>
          )}
          refreshing={loading}
          onRefresh={fetchItems}
          ListEmptyComponent={<Text style={styles.empty}>Seznam je prazen.</Text>}
        />
      )}

      <TouchableOpacity 
        style={styles.deleteListFooterBtn} 
        onPress={confirmDeleteList}
      >
        <Text style={styles.deleteListFooterText}>Izbriši celoten seznam</Text>
      </TouchableOpacity>

      <Modal
        animationType="fade"
        transparent={true}
        visible={shareModalVisible}
        onRequestClose={() => setShareModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Deli seznam</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Email prijatelja..."
              value={friendEmail}
              onChangeText={setFriendEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalButton, { backgroundColor: '#ccc' }]} onPress={() => setShareModalVisible(false)}>
                <Text style={styles.buttonText}>Prekliči</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, { backgroundColor: '#007AFF' }]} onPress={() => handleShareList(listId, friendEmail)}>
                <Text style={styles.buttonText}>Deli</Text>
              </TouchableOpacity>

            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  headerBtnBlue: { color: '#007AFF', fontWeight: 'bold', fontSize: 16 },
  headerBtnRed: { color: '#FF3B30', fontWeight: 'bold', fontSize: 16 },
  inputContainer: { flexDirection: 'row', marginBottom: 20, gap: 10, alignItems: 'center' },
  input: { backgroundColor: '#fff', padding: 10, borderRadius: 5, borderWidth: 1, borderColor: '#ddd' },
  itemRow: { padding: 15, backgroundColor: 'white', marginBottom: 10, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 2 },
  itemName: { fontSize: 16, fontWeight: 'bold' },
  itemDetails: { color: '#666' },
  purchasedRow: { backgroundColor: '#f0f0f0', opacity: 0.6 },
  strikeThrough: { textDecorationLine: 'line-through', color: 'gray' },
  deleteButton: { padding: 10, marginLeft: 10 },
  empty: { textAlign: 'center', marginTop: 50, color: 'gray' },

deleteListFooterBtn: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#FF3B30',
    alignItems: 'center'
  },
  deleteListFooterText: {
    color: '#FF3B30',
    fontWeight: 'bold',
    fontSize: 14
  },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: 'white', padding: 25, borderRadius: 20, elevation: 10 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  modalInput: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 10, marginBottom: 20, fontSize: 16 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  modalButton: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});

export default ItemsScreen;