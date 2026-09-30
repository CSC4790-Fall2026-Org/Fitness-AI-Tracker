import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = "http://10.4.8.143:3002";
export default function HomeScreen() {
  const router = useRouter();

  const askAI = async () => {
    try {
      const response = await fetch(`${API_URL}/api/ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: "Give me one short fitness tip.",
        }),
      });

      const data = await response.json();

      console.log("AI Response:", data.response);
    } catch (error) {
      console.error("AI Error:", error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Fitness AI</Text>
        <Text style={styles.subtitle}>
          Understand your food and stay on top of your health.
        </Text>

        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Ready to scan?</Text>
          <Text style={styles.heroText}>
            Scan a food barcode to view nutrition information.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/scanner')}
          >
            <Ionicons name="barcode-outline" size={22} color="white" />
            <Text style={styles.primaryButtonText}>Scan Food</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Your Dashboard</Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={styles.smallCard}
            onPress={() => router.push('/saved')}
          >
            <Ionicons name="bookmark-outline" size={28} color="#22c55e" />
            <Text style={styles.cardTitle}>Saved Foods</Text>
            <Text style={styles.cardText}>View foods you've saved.</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.smallCard}
            onPress={() => router.push('/profile')}
          >
            <Ionicons name="person-outline" size={28} color="#22c55e" />
            <Text style={styles.cardTitle}>Health Profile</Text>
            <Text style={styles.cardText}>Manage your health information.</Text>
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity
          style={styles.wideCard}
          onPress={askAI}
        >
          <View style={styles.iconBox}>
            <Ionicons name="sparkles-outline" size={30} color="#22c55e" />
          </View>

          <View style={styles.wideCardText}>
            <Text style={styles.cardTitle}>AI Insights</Text>
            <Text style={styles.cardText}>
              Personalized nutrition insights will appear here.
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={24} color="#94a3b8" />
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <TouchableOpacity
          style={styles.actionRow}
          onPress={() => router.push('/scanner')}
        >
          <Ionicons name="camera-outline" size={24} color="#22c55e" />
          <Text style={styles.actionText}>Scan a new food</Text>
          <Ionicons name="chevron-forward" size={22} color="#64748b" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionRow}
          onPress={() => router.push('/profile')}
        >
          <Ionicons name="heart-outline" size={24} color="#22c55e" />
          <Text style={styles.actionText}>Update health profile</Text>
          <Ionicons name="chevron-forward" size={22} color="#64748b" />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    padding: 22,
    paddingBottom: 110,
  },
  title: {
    fontSize: 34,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 6,
    marginBottom: 24,
    lineHeight: 23,
  },
  heroCard: {
    backgroundColor: '#1e293b',
    padding: 22,
    borderRadius: 20,
    marginBottom: 28,
  },
  heroLabel: {
    color: '#22c55e',
    fontWeight: 'bold',
    fontSize: 15,
    marginBottom: 6,
  },
  heroText: {
    color: 'white',
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 30,
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: '#22c55e',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 17,
  },
  sectionTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 14,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  smallCard: {
    flex: 1,
    backgroundColor: '#1e293b',
    padding: 18,
    borderRadius: 16,
    minHeight: 150,
  },
  cardTitle: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 12,
  },
  cardText: {
    color: '#94a3b8',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  wideCard: {
    backgroundColor: '#1e293b',
    padding: 18,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#16251d',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  wideCardText: {
    flex: 1,
  },
  actionRow: {
    backgroundColor: '#1e293b',
    padding: 17,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  actionText: {
    flex: 1,
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
});