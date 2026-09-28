import { Ionicons } from '@expo/vector-icons';
import {
    SafeAreaView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

export default function InsightsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>AI Insights</Text>
        <Text style={styles.subtitle}>
          Personalized nutrition guidance powered by AI.
        </Text>

        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="sparkles" size={42} color="#22c55e" />
          </View>

          <Text style={styles.cardTitle}>Coming Soon</Text>

          <Text style={styles.cardText}>
            AI insights will use your health profile and scanned foods to help
            explain nutrition information and provide personalized feedback.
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
  card: {
    marginTop: 30,
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#16251d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: 'white',
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 18,
  },
  cardText: {
    color: '#94a3b8',
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 10,
  },
});