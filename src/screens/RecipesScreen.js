import React, { useState, useCallback } from 'react';
import { 
  View, Text, FlatList, StyleSheet, TouchableOpacity, 
  ActivityIndicator, Linking, Alert, TextInput 
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { BASE_URL } from '../services/api';

const RecipesScreen = ({ route }) => {
  const { token } = route.params;
  const navigation = useNavigation();
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Novo stanje za URL vnos
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);

  const fetchRecipes = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/recipes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setRecipes(data);
      }
    } catch (err) {
      console.log("Fetch recipes error:", err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  // FUNKCIJA ZA UVOZ RECEPTA
  const handleImportRecipe = async () => {
    if (!importUrl.trim()) {
      Alert.alert("Napaka", "Prosim vnesi URL recepta.");
      return;
    }

    setImporting(true);
    try {
      const response = await fetch(`${BASE_URL}/recipes/import`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json' 
        },
        // Backend pričakuje @RequestBody String, zato pošljemo samo URL
        body: importUrl
      });

      const message = await response.text();

      if (response.ok) {
        Alert.alert("Uspeh", message);
        setImportUrl('');
        fetchRecipes(); // Osvežimo seznam
      } else {
        Alert.alert("Napaka pri uvozu", message || "Preveri URL.");
      }
    } catch (err) {
      Alert.alert("Napaka", "Težava pri komunikaciji s strežnikom.");
    } finally {
      setImporting(false);
    }
  };

  const createListFromRecipe = async (recipe) => {
    try {
      const response = await fetch(`${BASE_URL}/recipes/${recipe.id}/create-list`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        Alert.alert(
          "Seznam ustvarjen",
          `Sestavine za "${recipe.name}" so bile dodane na nov nakupovalni seznam.`,
          [{ text: "V redu", style: "cancel" }]
        );
      } else {
        Alert.alert("Napaka", "Seznama ni bilo mogoče ustvariti.");
      }
    } catch (err) {
      Alert.alert("Napaka", "Težava pri povezavi.");
    }
  };

  const deleteRecipe = (id) => {
    Alert.alert("Izbris recepta", "Ali si prepričan?", [
      { text: "Prekliči", style: "cancel" },
      { 
        text: "Izbriši", 
        style: "destructive", 
        onPress: async () => {
          try {
            const response = await fetch(`${BASE_URL}/recipes/${id}`, {
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
              setRecipes(prev => prev.filter(r => r.id !== id));
            }
          } catch (err) {
            Alert.alert("Napaka", "Izbris ni uspel.");
          }
        }
      }
    ]);
  };

  useFocusEffect(
    useCallback(() => {
      fetchRecipes();
    }, [fetchRecipes])
  );

  return (
    <View style={styles.container}>
      {/* SEKCIJA ZA UVOZ */}
      <View style={styles.importSection}>
        <TextInput
          style={styles.input}
          placeholder="Prilepi URL recepta (npr. Kulinarika.net)..."
          value={importUrl}
          onChangeText={setImportUrl}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity 
          style={[styles.importBtn, importing && { backgroundColor: '#ccc' }]} 
          onPress={handleImportRecipe}
          disabled={importing}
        >
          {importing ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.importBtnText}>Uvozi</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading && recipes.length === 0 ? (
        <ActivityIndicator size="large" color="#007AFF" style={{marginTop: 20}} />
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.recipeCard}>
              <View style={styles.titleContainer}>
                <Text style={styles.recipeTitle} numberOfLines={2}>{item.name}</Text>
                <TouchableOpacity onPress={() => deleteRecipe(item.id)} style={styles.deleteBtn}>
                  <Text style={styles.deleteText}>✕</Text>
                </TouchableOpacity>
              </View>
              
              <TouchableOpacity onPress={() => Linking.openURL(item.sourceUrl)}>
                <Text style={styles.linkText}>Poglej vir recepta</Text>
              </TouchableOpacity>

              <View style={styles.divider} />

              <Text style={styles.sectionTitle}>Sestavine:</Text>
              {item.ingredients && item.ingredients.map((ing, index) => (
                <Text key={index} style={styles.ingredientText}>• {ing}</Text>
              ))}

              <TouchableOpacity 
                style={styles.addListBtn} 
                onPress={() => createListFromRecipe(item)}
              >
                <Text style={styles.addListBtnText}>🛒 Ustvari nakupovalni seznam</Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>Ni uvoženih receptov.</Text>}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#f5f5f5' },
  
  // Stili za uvoz
  importSection: { 
    flexDirection: 'row', 
    marginBottom: 20, 
    backgroundColor: '#fff', 
    padding: 10, 
    borderRadius: 12,
    elevation: 2,
    alignItems: 'center'
  },
  input: { 
    flex: 1, 
    height: 40, 
    borderWidth: 1, 
    borderColor: '#ddd', 
    borderRadius: 8, 
    paddingHorizontal: 10,
    marginRight: 10,
    backgroundColor: '#fafafa'
  },
  importBtn: { 
    backgroundColor: '#007AFF', 
    paddingVertical: 10, 
    paddingHorizontal: 15, 
    borderRadius: 8,
    justifyContent: 'center'
  },
  importBtnText: { color: '#fff', fontWeight: 'bold' },

  recipeCard: { backgroundColor: '#fff', padding: 16, borderRadius: 15, marginBottom: 15, elevation: 3 },
  titleContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recipeTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', flex: 1, marginRight: 10 },
  deleteBtn: { backgroundColor: '#FFE5E5', width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  deleteText: { color: '#FF3B30', fontWeight: 'bold' },
  linkText: { color: '#007AFF', fontSize: 13, marginVertical: 8 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#444', marginBottom: 5 },
  ingredientText: { fontSize: 14, color: '#666', marginBottom: 2 },
  addListBtn: {
    backgroundColor: '#34C759',
    padding: 12,
    borderRadius: 10,
    marginTop: 15,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center'
  },
  addListBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  empty: { textAlign: 'center', marginTop: 50, color: 'gray' }
});

export default RecipesScreen;