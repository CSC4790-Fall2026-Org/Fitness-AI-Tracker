import AsyncStorage from '@react-native-async-storage/async-storage';

import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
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

import { generateNutritionGoals } from '@/lib/api';

import {
  getNutritionGoals,
  saveNutritionGoals,
} from '@/lib/storage';

import type { NutritionGoals } from '@/lib/storage';

export const PROFILE_KEY = 'fitness_ai_profile';

const OPTION_GROUPS = [
  {
    title: 'Health Conditions',
    key: 'conditions',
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
    key: 'allergies',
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
    key: 'diet',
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

const PRESETS = OPTION_GROUPS.flatMap(
  (group) => group.options
);

function parseBirthday(text: string): Date | null {
  const match =
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(
      text.trim()
    );

  if (!match) return null;

  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);

  const date = new Date(
    year,
    month - 1,
    day
  );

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

  let age =
    today.getFullYear() -
    birthday.getFullYear();

  const hadBirthday =
    today.getMonth() >
      birthday.getMonth() ||
    (today.getMonth() ===
      birthday.getMonth() &&
      today.getDate() >=
        birthday.getDate());

  if (!hadBirthday) {
    age -= 1;
  }

  return age;
}

export default function ProfileScreen() {
  const [selected, setSelected] =
    useState<string[]>([]);

  const [customText, setCustomText] =
    useState('');

  const [birthday, setBirthday] =
    useState('');

  const [weight, setWeight] =
    useState('');

  const [heightFt, setHeightFt] =
    useState('');

  const [heightIn, setHeightIn] =
    useState('');

  const [goal, setGoal] =
    useState('');

  const [generatingGoals, setGeneratingGoals] =
    useState(false);

  const [nutritionGoals, setNutritionGoals] =
    useState<NutritionGoals | null>(
      null
    );

  useEffect(() => {
    void loadProfile();
    void loadGoals();
  }, []);

  async function loadProfile() {
    try {
      const saved =
        await AsyncStorage.getItem(
          PROFILE_KEY
        );

      if (!saved) return;

      const profile =
        JSON.parse(saved);

      setSelected(
        profile.selected ??
          [
            ...(profile.conditions ?? []),
            ...(profile.allergies ?? []),
            ...(profile.diet ?? []),
          ]
      );

      setBirthday(
        profile.birthday ?? ''
      );

      setWeight(
        String(
          profile.weight ?? ''
        )
      );

      setHeightFt(
        String(
          profile.heightFt ??
            profile.heightFeet ??
            ''
        )
      );

      setHeightIn(
        String(
          profile.heightIn ??
            profile.heightInches ??
            ''
        )
      );

      setGoal(
        profile.goal ??
          profile.healthGoal ??
          ''
      );
    } catch (err) {
      console.error(
        'Could not load profile:',
        err
      );
    }
  }

  async function loadGoals() {
    try {
      const savedGoals =
        await getNutritionGoals();

      setNutritionGoals(
        savedGoals
      );
    } catch (err) {
      console.error(
        'Could not load nutrition goals:',
        err
      );
    }
  }

  const customItems =
    selected.filter(
      (item) =>
        !PRESETS.includes(item)
    );

  const parsedBirthday =
    parseBirthday(birthday);

  const age =
    parsedBirthday
      ? getAge(parsedBirthday)
      : null;

  function toggle(item: string) {
    setSelected((previous) =>
      previous.includes(item)
        ? previous.filter(
            (current) =>
              current !== item
          )
        : [
            ...previous,
            item,
          ]
    );
  }

  function addCustom() {
    const value =
      customText.trim();

    if (!value) return;

    const exists =
      selected.some(
        (item) =>
          item.toLowerCase() ===
          value.toLowerCase()
      );

    if (!exists) {
      setSelected(
        (previous) => [
          ...previous,
          value,
        ]
      );
    }

    setCustomText('');
  }

  function getGroupedSelections() {
    const conditions =
      OPTION_GROUPS[0].options.filter(
        (item) =>
          selected.includes(item)
      );

    const allergies =
      OPTION_GROUPS[1].options.filter(
        (item) =>
          selected.includes(item)
      );

    const diet =
      OPTION_GROUPS[2].options.filter(
        (item) =>
          selected.includes(item)
      );

    return {
      conditions,
      allergies,
      diet,
    };
  }

  function buildProfile() {
    const {
      conditions,
      allergies,
      diet,
    } =
      getGroupedSelections();

    return {
      selected,

      birthday:
        birthday.trim(),

      age,

      weight:
        weight.trim(),

      heightFt:
        heightFt.trim(),

      heightIn:
        heightIn.trim(),

      goal:
        goal.trim(),

      // Structured versions used by AI
      heightFeet:
        heightFt.trim(),

      heightInches:
        heightIn.trim(),

      healthGoal:
        goal.trim(),

      conditions,

      allergies,

      diet,

      customItems,
    };
  }

  function validateProfile() {
    if (
      birthday.trim() !== '' &&
      !parsedBirthday
    ) {
      Alert.alert(
        'Check birthday',
        'Use the format MM/DD/YYYY.'
      );

      return false;
    }

    if (!weight.trim()) {
      Alert.alert(
        'Weight required',
        'Enter your current weight before generating nutrition goals.'
      );

      return false;
    }

    if (
      !heightFt.trim() ||
      !heightIn.trim()
    ) {
      Alert.alert(
        'Height required',
        'Enter your height before generating nutrition goals.'
      );

      return false;
    }

    if (!goal.trim()) {
      Alert.alert(
        'Goal required',
        'Tell Fitness AI your goal before generating nutrition targets.'
      );

      return false;
    }

    return true;
  }

  async function saveProfile(
    showAlert = true
  ) {
    if (
      birthday.trim() !== '' &&
      !parsedBirthday
    ) {
      Alert.alert(
        'Check birthday',
        'Use the format MM/DD/YYYY.'
      );

      return false;
    }

    const profile =
      buildProfile();

    try {
      await AsyncStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(profile)
      );

      if (showAlert) {
        Alert.alert(
          'Saved',
          'Your health profile has been saved.'
        );
      }

      return true;
    } catch (err) {
      console.error(
        'Saving profile failed:',
        err
      );

      Alert.alert(
        'Save failed',
        'Could not save your health profile. Try again.'
      );

      return false;
    }
  }

  async function generateGoals() {
    if (!validateProfile()) {
      return;
    }

    try {
      setGeneratingGoals(true);

      const profile =
        buildProfile();

      // Save latest profile first
      await AsyncStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(profile)
      );

      const generated =
        await generateNutritionGoals(
          profile
        );

      const savedGoals =
        await saveNutritionGoals({
          calories:
            generated.calories,

          protein:
            generated.protein,

          carbs:
            generated.carbs,

          fat:
            generated.fat,

          explanation:
            generated.explanation,
        });

      setNutritionGoals(
        savedGoals
      );

      Alert.alert(
        'Goals Generated',
        `Calories: ${savedGoals.calories} kcal\nProtein: ${savedGoals.protein} g\nCarbs: ${savedGoals.carbs} g\nFat: ${savedGoals.fat} g`
      );
    } catch (err) {
      console.error(
        'Generating goals failed:',
        err
      );

      Alert.alert(
        'Goal Generation Failed',
        'Fitness AI could not generate your nutrition goals. Make sure the AI server is running and try again.'
      );
    } finally {
      setGeneratingGoals(false);
    }
  }

  function renderChip(
    item: string
  ) {
    const active =
      selected.includes(item);

    return (
      <Pressable
        key={item}
        onPress={() =>
          toggle(item)
        }
        style={[
          styles.chip,
          active &&
            styles.chipActive,
        ]}
      >
        <Text
          style={[
            styles.chipText,
            active &&
              styles.chipTextActive,
          ]}
        >
          {item}
        </Text>
      </Pressable>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={
          styles.content
        }
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={
            styles.header
          }
        >
          <Text
            style={
              styles.title
            }
          >
            My Health Profile
          </Text>

          <Text
            style={
              styles.subtitle
            }
          >
            Tell Fitness AI about your
            health, diet, and goals so
            recommendations can be more
            personalized.
          </Text>
        </View>

        <View
          style={
            styles.profileCard
          }
        >
          <Text
            style={
              styles.cardTitle
            }
          >
            Basic Information
          </Text>

          <Text
            style={
              styles.inputLabel
            }
          >
            Birthday
          </Text>

          <TextInput
            style={
              styles.input
            }
            placeholder="MM/DD/YYYY"
            placeholderTextColor="#64748b"
            value={birthday}
            onChangeText={
              setBirthday
            }
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />

          {age !== null && (
            <Text
              style={
                styles.hint
              }
            >
              Age: {age}
            </Text>
          )}

          <Text
            style={
              styles.inputLabel
            }
          >
            Weight
          </Text>

          <TextInput
            style={
              styles.input
            }
            placeholder="Weight in lbs"
            placeholderTextColor="#64748b"
            value={weight}
            onChangeText={
              setWeight
            }
            keyboardType="decimal-pad"
          />

          <Text
            style={
              styles.inputLabel
            }
          >
            Height
          </Text>

          <View
            style={
              styles.heightRow
            }
          >
            <TextInput
              style={[
                styles.input,
                styles.heightInput,
              ]}
              placeholder="ft"
              placeholderTextColor="#64748b"
              value={
                heightFt
              }
              onChangeText={
                setHeightFt
              }
              keyboardType="number-pad"
              maxLength={1}
            />

            <TextInput
              style={[
                styles.input,
                styles.heightInput,
              ]}
              placeholder="in"
              placeholderTextColor="#64748b"
              value={
                heightIn
              }
              onChangeText={
                setHeightIn
              }
              keyboardType="number-pad"
              maxLength={2}
            />
          </View>
        </View>

        {OPTION_GROUPS.map(
          (group) => (
            <View
              key={
                group.title
              }
              style={
                styles.section
              }
            >
              <Text
                style={
                  styles.sectionTitle
                }
              >
                {group.title}
              </Text>

              <View
                style={
                  styles.chipRow
                }
              >
                {group.options.map(
                  renderChip
                )}
              </View>
            </View>
          )
        )}

        <View
          style={
            styles.section
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Anything Else?
          </Text>

          {customItems.length >
            0 && (
            <View
              style={
                styles.chipRow
              }
            >
              {customItems.map(
                renderChip
              )}
            </View>
          )}

          <View
            style={
              styles.customRow
            }
          >
            <TextInput
              style={[
                styles.input,
                styles.customInput,
              ]}
              placeholder="Add a condition, allergy, or diet"
              placeholderTextColor="#64748b"
              value={
                customText
              }
              onChangeText={
                setCustomText
              }
              onSubmitEditing={
                addCustom
              }
              returnKeyType="done"
            />

            <Pressable
              style={
                styles.addButton
              }
              onPress={
                addCustom
              }
            >
              <Text
                style={
                  styles.addButtonText
                }
              >
                Add
              </Text>
            </Pressable>
          </View>
        </View>

        <View
          style={
            styles.section
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Health Goal
          </Text>

          <TextInput
            style={[
              styles.input,
              styles.goalInput,
            ]}
            placeholder="Example: lose 15 lbs, lower my cholesterol, build muscle"
            placeholderTextColor="#64748b"
            value={goal}
            onChangeText={
              setGoal
            }
            multiline
            textAlignVertical="top"
          />
        </View>

        <Pressable
          style={
            styles.saveButton
          }
          onPress={() =>
            void saveProfile()
          }
        >
          <Ionicons
            name="save-outline"
            size={20}
            color="white"
          />

          <Text
            style={
              styles.saveButtonText
            }
          >
            Save Health Profile
          </Text>
        </Pressable>

        <View
          style={
            styles.aiGoalsCard
          }
        >
          <View
            style={
              styles.aiGoalsHeader
            }
          >
            <View
              style={
                styles.aiIcon
              }
            >
              <Ionicons
                name="sparkles"
                size={22}
                color="#22c55e"
              />
            </View>

            <View
              style={
                styles.aiGoalsHeaderText
              }
            >
              <Text
                style={
                  styles.aiGoalsTitle
                }
              >
                AI Nutrition Goals
              </Text>

              <Text
                style={
                  styles.aiGoalsSubtitle
                }
              >
                Generate personalized daily
                calories and macros from
                your profile.
              </Text>
            </View>
          </View>

          {nutritionGoals && (
            <View
              style={
                styles.goalsGrid
              }
            >
              <View
                style={
                  styles.goalBox
                }
              >
                <Text
                  style={
                    styles.goalValue
                  }
                >
                  {
                    nutritionGoals.calories
                  }
                </Text>

                <Text
                  style={
                    styles.goalLabel
                  }
                >
                  Calories
                </Text>
              </View>

              <View
                style={
                  styles.goalBox
                }
              >
                <Text
                  style={
                    styles.goalValue
                  }
                >
                  {
                    nutritionGoals.protein
                  }
                  g
                </Text>

                <Text
                  style={
                    styles.goalLabel
                  }
                >
                  Protein
                </Text>
              </View>

              <View
                style={
                  styles.goalBox
                }
              >
                <Text
                  style={
                    styles.goalValue
                  }
                >
                  {
                    nutritionGoals.carbs
                  }
                  g
                </Text>

                <Text
                  style={
                    styles.goalLabel
                  }
                >
                  Carbs
                </Text>
              </View>

              <View
                style={
                  styles.goalBox
                }
              >
                <Text
                  style={
                    styles.goalValue
                  }
                >
                  {
                    nutritionGoals.fat
                  }
                  g
                </Text>

                <Text
                  style={
                    styles.goalLabel
                  }
                >
                  Fat
                </Text>
              </View>
            </View>
          )}

          {nutritionGoals && (
            <Text
              style={
                styles.goalsExplanation
              }
            >
              {
                nutritionGoals.explanation
              }
            </Text>
          )}

          <Pressable
            style={[
              styles.generateButton,
              generatingGoals &&
                styles.generateButtonDisabled,
            ]}
            onPress={
              generateGoals
            }
            disabled={
              generatingGoals
            }
          >
            {generatingGoals ? (
              <ActivityIndicator
                color="white"
              />
            ) : (
              <Ionicons
                name="sparkles"
                size={20}
                color="white"
              />
            )}

            <Text
              style={
                styles.generateButtonText
              }
            >
              {generatingGoals
                ? 'Generating...'
                : nutritionGoals
                  ? 'Regenerate My Goals'
                  : 'Generate My Goals'}
            </Text>
          </Pressable>

          <Text
            style={
              styles.aiDisclaimer
            }
          >
            AI-generated fitness estimates.
            They are not medical nutrition
            advice.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        '#0f172a',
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
      backgroundColor:
        '#1e293b',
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
      backgroundColor:
        '#1e293b',
      borderWidth: 1,
      borderColor:
        '#334155',
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 20,
    },

    chipActive: {
      backgroundColor:
        '#22c55e',
      borderColor:
        '#22c55e',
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
      backgroundColor:
        '#111827',
      color: 'white',
      fontSize: 17,
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor:
        '#334155',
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
      backgroundColor:
        '#22c55e',
      justifyContent:
        'center',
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
      backgroundColor:
        '#334155',
      paddingVertical: 17,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent:
        'center',
      flexDirection: 'row',
      gap: 8,
      marginTop: 4,
      marginBottom: 18,
    },

    saveButtonText: {
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
    },

    aiGoalsCard: {
      backgroundColor:
        '#1e293b',
      borderRadius: 18,
      padding: 18,
      borderWidth: 1,
      borderColor:
        '#334155',
    },

    aiGoalsHeader: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    aiIcon: {
      width: 44,
      height: 44,
      borderRadius: 13,
      backgroundColor:
        '#16251d',
      justifyContent:
        'center',
      alignItems: 'center',
      marginRight: 12,
    },

    aiGoalsHeaderText: {
      flex: 1,
    },

    aiGoalsTitle: {
      color: 'white',
      fontSize: 19,
      fontWeight: 'bold',
    },

    aiGoalsSubtitle: {
      color: '#94a3b8',
      fontSize: 13,
      lineHeight: 19,
      marginTop: 3,
    },

    goalsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 18,
    },

    goalBox: {
      width: '48%',
      backgroundColor:
        '#0f172a',
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
    },

    goalValue: {
      color: 'white',
      fontSize: 20,
      fontWeight: 'bold',
    },

    goalLabel: {
      color: '#94a3b8',
      fontSize: 12,
      marginTop: 3,
    },

    goalsExplanation: {
      color: '#cbd5e1',
      fontSize: 14,
      lineHeight: 20,
      marginTop: 16,
    },

    generateButton: {
      backgroundColor:
        '#22c55e',
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent:
        'center',
      flexDirection: 'row',
      gap: 8,
      marginTop: 18,
    },

    generateButtonDisabled: {
      opacity: 0.65,
    },

    generateButtonText: {
      color: 'white',
      fontSize: 17,
      fontWeight: 'bold',
    },

    aiDisclaimer: {
      color: '#64748b',
      fontSize: 11,
      lineHeight: 16,
      textAlign: 'center',
      marginTop: 10,
    },
  });