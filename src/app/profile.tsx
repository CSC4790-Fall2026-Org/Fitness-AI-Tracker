import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export const PROFILE_KEY = 'fitness_ai_profile';

const OPTION_GROUPS = [
  {
    title: 'Health Conditions',
    options: [
      'High cholesterol',
      'High blood pressure',
      'Diabetes',
      'Heart disease',
      'Celiac disease',
    ],
  },
  {
    title: 'Allergies',
    options: [
      'Peanuts',
      'Tree nuts',
      'Dairy',
      'Eggs',
      'Soy',
      'Shellfish',
      'Wheat',
    ],
  },
  {
    title: 'Diet',
    options: [
      'Gluten free',
      'Lactose free',
      'Vegetarian',
      'Vegan',
      'Low sodium',
      'Low sugar',
    ],
  },
];

const PRESETS = OPTION_GROUPS.flatMap((group) => group.options);

function parseBirthday(text: string): Date | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());

  if (!match) return null;

  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);

  const date = new Date(year, month - 1, day);

  const valid =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date <= new Date() &&
    year >= 1900;

  return valid ? date : null;
}

function getAge(birthday: Date): number {
  const today = new Date();

  let age = today.getFullYear() - birthday.getFullYear();

  const hadBirthday =
    today.getMonth() > birthday.getMonth() ||
    (today.getMonth() === birthday.getMonth() &&
      today.getDate() >= birthday.getDate());

  if (!hadBirthday) {
    age -= 1;
  }

  return age;
}

export default function ProfileScreen() {
  const router = useRouter();

  const [selected, setSelected] = useState<string[]>([]);
  const [customText, setCustomText] = useState('');
  const [birthday, setBirthday] = useState('');
  const [weight, setWeight] = useState('');
  const [heightFt, setHeightFt] = useState('');
  const [heightIn, setHeightIn] = useState('');
  const [goal, setGoal] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(PROFILE_KEY);

        if (!saved) return;

        const profile = JSON.parse(saved);

        setSelected(profile.selected ?? []);
        setBirthday(profile.birthday ?? '');
        setWeight(profile.weight ?? '');
        setHeightFt(profile.heightFt ?? '');
        setHeightIn(profile.heightIn ?? '');
        setGoal(profile.goal ?? '');
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  const customItems = selected.filter((item) => !PRESETS.includes(item));

  const parsedBirthday = parseBirthday(birthday);

  const age = parsedBirthday ? getAge(parsedBirthday) : null;

  function toggle(item: string) {
    setSelected((previous) =>
      previous.includes(item)
        ? previous.filter((current) => current !== item)
        : [...previous, item]
    );
  }

  function addCustom() {
    const value = customText.trim();

    if (!value) return;

    const exists = selected.some(
      (item) => item.toLowerCase() === value.toLowerCase()
    );

    if (!exists) {
      setSelected((previous) => [...previous, value]);
    }

    setCustomText('');
  }

  async function saveProfile() {
    if (birthday.trim() !== '' && !parsedBirthday) {
      Alert.alert('Check birthday', 'Use the format MM/DD/YYYY.');
      return;
    }

    const profile = {
      selected,
      birthday: birthday.trim(),
      age,
      weight: weight.trim(),
      heightFt: heightFt.trim(),
      heightIn: heightIn.trim(),
      goal: goal.trim(),
    };

    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));

      Alert.alert('Saved', 'Your health profile has been saved.');
    } catch (err) {
      console.error(err);

      Alert.alert(
        'Save failed',
        'Could not save your health profile. Try again.'
      );
    }
  }

  function renderChip(item: string) {
    const active = selected.includes(item);

    return (
      <Pressable
        key={item}
        onPress={() => toggle(item)}
        style={[styles.chip, active && styles.chipActive]}
      >
        <Text style={[styles.chipText, active && styles.chipTextActive]}>
          {item}
        </Text>
      </Pressable>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>My Health Profile</Text>

          <Text style={styles.subtitle}>
            Tell Fitness AI about your health, diet, and goals so future
            recommendations can be more personalized.
          </Text>
        </View>

        <View style={styles.profileCard}>
          <Text style={styles.cardTitle}>Basic Information</Text>

          <Text style={styles.inputLabel}>Birthday</Text>

          <TextInput
            style={styles.input}
            placeholder="MM/DD/YYYY"
            placeholderTextColor="#64748b"
            value={birthday}
            onChangeText={setBirthday}
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />

          {age !== null && (
            <Text style={styles.hint}>Age: {age}</Text>
          )}

          <Text style={styles.inputLabel}>Weight</Text>

          <TextInput
            style={styles.input}
            placeholder="Weight in lbs"
            placeholderTextColor="#64748b"
            value={weight}
            onChangeText={setWeight}
            keyboardType="decimal-pad"
          />

          <Text style={styles.inputLabel}>Height</Text>

          <View style={styles.heightRow}>
            <TextInput
              style={[styles.input, styles.heightInput]}
              placeholder="ft"
              placeholderTextColor="#64748b"
              value={heightFt}
              onChangeText={setHeightFt}
              keyboardType="number-pad"
              maxLength={1}
            />

            <TextInput
              style={[styles.input, styles.heightInput]}
              placeholder="in"
              placeholderTextColor="#64748b"
              value={heightIn}
              onChangeText={setHeightIn}
              keyboardType="number-pad"
              maxLength={2}
            />
          </View>
        </View>

        {OPTION_GROUPS.map((group) => (
          <View key={group.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{group.title}</Text>

            <View style={styles.chipRow}>
              {group.options.map(renderChip)}
            </View>
          </View>
        ))}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Anything Else?</Text>

          {customItems.length > 0 && (
            <View style={styles.chipRow}>
              {customItems.map(renderChip)}
            </View>
          )}

          <View style={styles.customRow}>
            <TextInput
              style={[styles.input, styles.customInput]}
              placeholder="Add a condition, allergy, or diet"
              placeholderTextColor="#64748b"
              value={customText}
              onChangeText={setCustomText}
              onSubmitEditing={addCustom}
              returnKeyType="done"
            />

            <Pressable style={styles.addButton} onPress={addCustom}>
              <Text style={styles.addButtonText}>Add</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Health Goal</Text>

          <TextInput
            style={[styles.input, styles.goalInput]}
            placeholder="Example: lose 15 lbs, lower my cholesterol, build muscle"
            placeholderTextColor="#64748b"
            value={goal}
            onChangeText={setGoal}
            multiline
            textAlignVertical="top"
          />
        </View>

        <Pressable style={styles.saveButton} onPress={saveProfile}>
          <Text style={styles.saveButtonText}>Save Health Profile</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },

  content: {
    padding: 22,
    paddingBottom: 120,
  },

  header: {
    marginTop: 8,
    marginBottom: 26,
  },

  title: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#94a3b8',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 7,
  },

  profileCard: {
    backgroundColor: '#1e293b',
    borderRadius: 18,
    padding: 18,
    marginBottom: 28,
  },

  cardTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 18,
  },

  section: {
    marginBottom: 28,
  },

  sectionTitle: {
    color: '#22c55e',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  inputLabel: {
    color: '#cbd5e1',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 7,
    marginTop: 12,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  chip: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
  },

  chipActive: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },

  chipText: {
    color: '#cbd5e1',
    fontSize: 16,
  },

  chipTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },

  input: {
    backgroundColor: '#111827',
    color: 'white',
    fontSize: 17,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },

  customRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },

  customInput: {
    flex: 1,
  },

  addButton: {
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 12,
  },

  addButtonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold',
  },

  hint: {
    color: '#94a3b8',
    fontSize: 15,
    marginTop: 8,
  },

  heightRow: {
    flexDirection: 'row',
    gap: 10,
  },

  heightInput: {
    flex: 1,
  },

  goalInput: {
    minHeight: 110,
  },

  saveButton: {
    backgroundColor: '#22c55e',
    paddingVertical: 17,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },

  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});