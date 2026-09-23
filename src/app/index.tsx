import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fitness AI</Text>

      <Text style={styles.subtitle}>
        Scan food. Understand it. Reach your goals.
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push('/scanner')}
      >
        <Text style={styles.buttonText}>Scan Food</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => router.push('/profile')}
      >
        <Text style={styles.buttonText}>My Health Profile</Text>
      </TouchableOpacity>

    </View>

    
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#0f172a',
  },

  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 12,
  },

  secondaryButton: {
  backgroundColor: '#1e293b',
  paddingVertical: 16,
  paddingHorizontal: 40,
  borderRadius: 12,
  marginTop: 16,
  },

  subtitle: {
    fontSize: 18,
    color: '#cbd5e1',
    textAlign: 'center',
    marginBottom: 40,
  },

  button: {
    backgroundColor: '#22c55e',
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 12,
  },

  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});