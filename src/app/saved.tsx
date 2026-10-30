import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import {
  Alert,
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  deleteSavedFood,
  getSavedFoods,
} from '@/lib/storage';

import type { SavedFood } from '@/lib/storage';

function scoreColor(score: number | null) {
  if (score === null) return '#64748b';
  if (score <= 30) return '#ef4444';
  if (score <= 65) return '#f59e0b';
  return '#22c55e';
}

function formatNumber(value: number | null) {
  if (value === null || value === undefined) {
    return 'N/A';
  }

  return Math.round(value * 10) / 10;
}

export default function SavedFoodsScreen() {
  const [foods, setFoods] = useState<SavedFood[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadFoods = useCallback(async () => {
    try {
      setLoading(true);

      const savedFoods = await getSavedFoods();

      setFoods(savedFoods);
    } catch (error) {
      console.error('Could not load saved foods:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFoods();
    }, [loadFoods])
  );

  const filteredFoods = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return foods;
    }

    return foods.filter((food) => {
      return (
        food.productName.toLowerCase().includes(query) ||
        food.brand.toLowerCase().includes(query) ||
        food.barcode.toLowerCase().includes(query)
      );
    });
  }, [foods, search]);

  function confirmDelete(food: SavedFood) {
    Alert.alert(
      'Delete food?',
      `Remove ${food.productName} from your saved foods?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteSavedFood(food.id);

              setFoods((currentFoods) =>
                currentFoods.filter(
                  (currentFood) => currentFood.id !== food.id
                )
              );
            } catch (error) {
              console.error('Delete food failed:', error);

              Alert.alert(
                'Delete Failed',
                'Something went wrong while deleting this food.'
              );
            }
          },
        },
      ]
    );
  }

  function renderFood({
    item,
  }: {
    item: SavedFood;
  }) {
    const savedDate = new Date(item.savedAt);

    return (
      <View style={styles.foodCard}>
        <View style={styles.foodTopRow}>
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.foodImage}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons
                name="fast-food-outline"
                size={28}
                color="#64748b"
              />
            </View>
          )}

          <View style={styles.foodInfo}>
            <Text
              style={styles.foodName}
              numberOfLines={2}
            >
              {item.productName}
            </Text>

            <Text style={styles.brand}>
              {item.brand}
            </Text>

            <Text style={styles.savedDate}>
              {savedDate.toLocaleDateString()} ·{' '}
              {savedDate.toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </Text>
          </View>

          <Pressable
            style={styles.deleteButton}
            onPress={() => confirmDelete(item)}
          >
            <Ionicons
              name="trash-outline"
              size={21}
              color="#ef4444"
            />
          </Pressable>
        </View>

        <View style={styles.macroRow}>
          <View style={styles.macroBox}>
            <Text style={styles.macroValue}>
              {formatNumber(item.calories)}
            </Text>

            <Text style={styles.macroLabel}>
              Calories
            </Text>
          </View>

          <View style={styles.macroBox}>
            <Text style={styles.macroValue}>
              {formatNumber(item.protein)}
              {item.protein !== null ? 'g' : ''}
            </Text>

            <Text style={styles.macroLabel}>
              Protein
            </Text>
          </View>

          <View style={styles.macroBox}>
            <Text style={styles.macroValue}>
              {formatNumber(item.carbs)}
              {item.carbs !== null ? 'g' : ''}
            </Text>

            <Text style={styles.macroLabel}>
              Carbs
            </Text>
          </View>

          <View style={styles.macroBox}>
            <Text style={styles.macroValue}>
              {formatNumber(item.fat)}
              {item.fat !== null ? 'g' : ''}
            </Text>

            <Text style={styles.macroLabel}>
              Fat
            </Text>
          </View>
        </View>

        {(item.aiScore !== null ||
          item.aiVerdict !== null) && (
          <View style={styles.aiRow}>
            <View style={styles.aiLabelRow}>
              <Ionicons
                name="sparkles"
                size={17}
                color={scoreColor(item.aiScore)}
              />

              <Text style={styles.aiLabel}>
                AI Analysis
              </Text>
            </View>

            <Text
              style={[
                styles.aiScore,
                {
                  color: scoreColor(item.aiScore),
                },
              ]}
            >
              {item.aiScore !== null
                ? `${item.aiScore}/100`
                : ''}

              {item.aiScore !== null &&
              item.aiVerdict
                ? ' · '
                : ''}

              {item.aiVerdict ?? ''}
            </Text>
          </View>
        )}

        {item.servingSize && (
          <Text style={styles.servingSize}>
            Serving size: {item.servingSize}
          </Text>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>
          Saved Foods
        </Text>

        <Text style={styles.subtitle}>
          Foods saved on this device appear here.
        </Text>

        {foods.length > 0 && (
          <View style={styles.searchContainer}>
            <Ionicons
              name="search"
              size={20}
              color="#64748b"
            />

            <TextInput
              style={styles.searchInput}
              placeholder="Search saved foods..."
              placeholderTextColor="#64748b"
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
            />
          </View>
        )}

        {loading ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Loading saved foods...
            </Text>
          </View>
        ) : foods.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="bookmark-outline"
              size={54}
              color="#22c55e"
            />

            <Text style={styles.emptyTitle}>
              No saved foods yet
            </Text>

            <Text style={styles.emptyText}>
              Scan a food and save it to build your food history.
            </Text>
          </View>
        ) : filteredFoods.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="search-outline"
              size={48}
              color="#64748b"
            />

            <Text style={styles.emptyTitle}>
              No matches
            </Text>

            <Text style={styles.emptyText}>
              Try searching for another food or brand.
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredFoods}
            keyExtractor={(item) => item.id}
            renderItem={renderFood}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },

  content: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 10,
  },

  title: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#94a3b8',
    fontSize: 16,
    marginTop: 6,
    marginBottom: 18,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },

  searchInput: {
    flex: 1,
    color: 'white',
    fontSize: 16,
    paddingVertical: 13,
    marginLeft: 8,
  },

  listContent: {
    paddingBottom: 110,
  },

  foodCard: {
    backgroundColor: '#1e293b',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },

  foodTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  foodImage: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: 'white',
    resizeMode: 'contain',
  },

  imagePlaceholder: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },

  foodInfo: {
    flex: 1,
    marginLeft: 13,
  },

  foodName: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },

  brand: {
    color: '#94a3b8',
    fontSize: 14,
    marginTop: 3,
  },

  savedDate: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 5,
  },

  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#2b1a1e',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  macroRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },

  macroBox: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },

  macroValue: {
    color: 'white',
    fontSize: 15,
    fontWeight: 'bold',
  },

  macroLabel: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 3,
  },

  aiRow: {
    marginTop: 14,
    backgroundColor: '#16251d',
    borderRadius: 12,
    padding: 12,
  },

  aiLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  aiLabel: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '600',
  },

  aiScore: {
    marginTop: 5,
    fontSize: 15,
    fontWeight: 'bold',
  },

  servingSize: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 12,
  },

  emptyCard: {
    flex: 1,
    marginBottom: 30,
    backgroundColor: '#1e293b',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },

  emptyTitle: {
    color: 'white',
    fontSize: 21,
    fontWeight: 'bold',
    marginTop: 16,
  },

  emptyText: {
    color: '#94a3b8',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 8,
  },
});