import { Ionicons } from '@expo/vector-icons';
import {
    SafeAreaView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

export default function SavedFoodsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Saved Foods</Text>
        <Text style={styles.subtitle}>
          Foods you save after scanning will appear here.
        </Text>

        <View style={styles.emptyCard}>
          <Ionicons name="bookmark-outline" size={54} color="#22c55e" />

          <Text style={styles.emptyTitle}>No saved foods yet</Text>

          <Text style={styles.emptyText}>
            Scan a food and save it to build your food history.
          </Text>
        </View>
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
    padding: 22,
  },
  title: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 10,
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 16,
    marginTop: 6,
  },
  emptyCard: {
    flex: 1,
    marginTop: 30,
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