import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { generateDailyInsight } from '@/lib/api';

import {
  getDailyInsightCache,
  getDailyInsightSignature,
  getNutritionContextForAI,
  getNutritionGoals,
  getTodaysFoods,
  getTodaysNutrition,
  saveDailyInsightCache,
} from '@/lib/storage';

import type {
  NutritionGoals,
  NutritionTotals,
} from '@/lib/storage';

import { PROFILE_KEY } from './profile';

function roundNumber(value: number) {
  return Math.round(value * 10) / 10;
}

function progressPercent(
  current: number,
  target: number
) {
  if (target <= 0) {
    return 0;
  }

  return Math.min(
    Math.max(
      current / target,
      0
    ),
    1
  );
}

export default function HomeScreen() {
  const router = useRouter();

  const [goals, setGoals] =
    useState<NutritionGoals | null>(
      null
    );

  const [nutrition, setNutrition] =
    useState<NutritionTotals>({
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    });

  const [foodCount, setFoodCount] =
    useState(0);

  const [dailyInsight, setDailyInsight] =
    useState('');

  const [insightLoading, setInsightLoading] =
    useState(false);

  const loadDashboard =
    useCallback(
      async () => {
        try {
          const [
            savedGoals,
            totals,
            todaysFoods,
          ] =
            await Promise.all([
              getNutritionGoals(),
              getTodaysNutrition(),
              getTodaysFoods(),
            ]);

          setGoals(savedGoals);
          setNutrition(totals);
          setFoodCount(
            todaysFoods.length
          );

          /*
           * If the user has not generated
           * nutrition goals yet, there is
           * nothing for the AI to compare
           * today's food against.
           */
          if (!savedGoals) {
            setDailyInsight('');
            setInsightLoading(false);
            return;
          }

          /*
           * Don't waste an AI request when
           * the user hasn't logged anything
           * today yet.
           */
          if (todaysFoods.length === 0) {
            setDailyInsight(
              'Log a food today and Fitness AI will give you a personalized nutrition insight.'
            );

            setInsightLoading(false);

            return;
          }

          /*
           * Create a signature of today's
           * foods + goals.
           *
           * If nothing changed since the
           * last insight, we'll reuse it.
           */
          const signature =
            await getDailyInsightSignature();

          const cachedInsight =
            await getDailyInsightCache();

          if (
            cachedInsight &&
            cachedInsight.signature ===
              signature
          ) {
            setDailyInsight(
              cachedInsight.insight
            );

            setInsightLoading(false);

            return;
          }

          /*
           * Something changed:
           *
           * - food was added
           * - food was deleted
           * - nutrition goals changed
           *
           * Generate a fresh AI insight.
           */
          setInsightLoading(true);

          const savedProfile =
            await AsyncStorage.getItem(
              PROFILE_KEY
            );

          const profile =
            savedProfile
              ? JSON.parse(
                  savedProfile
                )
              : null;

          const nutritionContext =
            await getNutritionContextForAI();

          const newInsight =
            await generateDailyInsight(
              profile,
              nutritionContext
            );

          setDailyInsight(
            newInsight
          );

          /*
           * Cache the result so going back
           * and forth between screens does
           * not keep calling the AI.
           */
          await saveDailyInsightCache(
            newInsight,
            signature
          );
        } catch (error) {
          console.error(
            'Could not load dashboard:',
            error
          );

          setDailyInsight(
            'Your nutrition totals are available, but Fitness AI could not generate an insight right now.'
          );
        } finally {
          setInsightLoading(false);
        }
      },
      []
    );

  /*
   * Reload every time the user returns
   * to the Home tab.
   *
   * This means saving or deleting a food
   * immediately updates the dashboard.
   */
  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard])
  );

  const remainingCalories =
    goals
      ? Math.max(
          goals.calories -
            nutrition.calories,
          0
        )
      : 0;

  const remainingProtein =
    goals
      ? Math.max(
          goals.protein -
            nutrition.protein,
          0
        )
      : 0;

  const remainingCarbs =
    goals
      ? Math.max(
          goals.carbs -
            nutrition.carbs,
          0
        )
      : 0;

  const remainingFat =
    goals
      ? Math.max(
          goals.fat -
            nutrition.fat,
          0
        )
      : 0;

  return (
    <SafeAreaView
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={
          styles.content
        }
      >
        <Text
          style={styles.title}
        >
          Fitness AI
        </Text>

        <Text
          style={styles.subtitle}
        >
          Understand your food and stay on
          top of your health.
        </Text>

        {/* SCANNER HERO */}

        <View
          style={styles.heroCard}
        >
          <Text
            style={
              styles.heroLabel
            }
          >
            Ready to scan?
          </Text>

          <Text
            style={
              styles.heroText
            }
          >
            Scan a food barcode to view
            nutrition information and get
            personalized AI insights.
          </Text>

          <TouchableOpacity
            style={
              styles.primaryButton
            }
            onPress={() =>
              router.push(
                '/scanner'
              )
            }
          >
            <Ionicons
              name="barcode-outline"
              size={22}
              color="white"
            />

            <Text
              style={
                styles.primaryButtonText
              }
            >
              Scan Food
            </Text>
          </TouchableOpacity>
        </View>

        {/* TODAY */}

        <Text
          style={
            styles.sectionTitle
          }
        >
          Today
        </Text>

        {!goals ? (
          <TouchableOpacity
            style={
              styles.noGoalsCard
            }
            onPress={() =>
              router.push(
                '/profile'
              )
            }
          >
            <View
              style={
                styles.noGoalsIcon
              }
            >
              <Ionicons
                name="sparkles"
                size={26}
                color="#22c55e"
              />
            </View>

            <View
              style={
                styles.noGoalsText
              }
            >
              <Text
                style={
                  styles.noGoalsTitle
                }
              >
                Generate Your Daily Goals
              </Text>

              <Text
                style={
                  styles.noGoalsSubtitle
                }
              >
                Complete your health profile
                and let Fitness AI create
                personalized calorie and
                macro targets.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={24}
              color="#64748b"
            />
          </TouchableOpacity>
        ) : (
          <>
            {/* DAILY NUTRITION */}

            <View
              style={
                styles.todayCard
              }
            >
              <View
                style={
                  styles.todayHeader
                }
              >
                <View>
                  <Text
                    style={
                      styles.todayTitle
                    }
                  >
                    Daily Nutrition
                  </Text>

                  <Text
                    style={
                      styles.todaySubtitle
                    }
                  >
                    {foodCount === 0
                      ? 'No foods logged today'
                      : `${foodCount} ${
                          foodCount ===
                          1
                            ? 'food'
                            : 'foods'
                        } logged today`}
                  </Text>
                </View>

                <View
                  style={
                    styles.todayIcon
                  }
                >
                  <Ionicons
                    name="nutrition-outline"
                    size={25}
                    color="#22c55e"
                  />
                </View>
              </View>

              {/* CALORIES */}

              <View
                style={
                  styles.calorieRow
                }
              >
                <View>
                  <Text
                    style={
                      styles.bigNumber
                    }
                  >
                    {Math.round(
                      nutrition.calories
                    )}
                  </Text>

                  <Text
                    style={
                      styles.bigLabel
                    }
                  >
                    of{' '}
                    {goals.calories}{' '}
                    calories
                  </Text>
                </View>

                <View
                  style={
                    styles.remainingContainer
                  }
                >
                  <Text
                    style={
                      styles.remainingNumber
                    }
                  >
                    {Math.round(
                      remainingCalories
                    )}
                  </Text>

                  <Text
                    style={
                      styles.remainingLabel
                    }
                  >
                    remaining
                  </Text>
                </View>
              </View>

              {/* CALORIE PROGRESS BAR */}

              <View
                style={
                  styles.progressTrack
                }
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${progressPercent(
                        nutrition.calories,
                        goals.calories
                      ) * 100}%`,
                    },
                  ]}
                />
              </View>

              {/* MACROS */}

              <View
                style={
                  styles.macroGrid
                }
              >
                <View
                  style={
                    styles.macroCard
                  }
                >
                  <Text
                    style={
                      styles.macroValue
                    }
                  >
                    {roundNumber(
                      nutrition.protein
                    )}
                    g
                  </Text>

                  <Text
                    style={
                      styles.macroLabel
                    }
                  >
                    Protein
                  </Text>

                  <Text
                    style={
                      styles.macroGoal
                    }
                  >
                    {roundNumber(
                      remainingProtein
                    )}
                    g left
                  </Text>
                </View>

                <View
                  style={
                    styles.macroCard
                  }
                >
                  <Text
                    style={
                      styles.macroValue
                    }
                  >
                    {roundNumber(
                      nutrition.carbs
                    )}
                    g
                  </Text>

                  <Text
                    style={
                      styles.macroLabel
                    }
                  >
                    Carbs
                  </Text>

                  <Text
                    style={
                      styles.macroGoal
                    }
                  >
                    {roundNumber(
                      remainingCarbs
                    )}
                    g left
                  </Text>
                </View>

                <View
                  style={
                    styles.macroCard
                  }
                >
                  <Text
                    style={
                      styles.macroValue
                    }
                  >
                    {roundNumber(
                      nutrition.fat
                    )}
                    g
                  </Text>

                  <Text
                    style={
                      styles.macroLabel
                    }
                  >
                    Fat
                  </Text>

                  <Text
                    style={
                      styles.macroGoal
                    }
                  >
                    {roundNumber(
                      remainingFat
                    )}
                    g left
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={
                  styles.historyButton
                }
                onPress={() =>
                  router.push(
                    '/saved'
                  )
                }
              >
                <Text
                  style={
                    styles.historyButtonText
                  }
                >
                  View Today's Foods
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color="#22c55e"
                />
              </TouchableOpacity>
            </View>

            {/* AUTOMATIC AI INSIGHT */}

            <View
              style={
                styles.insightCard
              }
            >
              <View
                style={
                  styles.insightHeader
                }
              >
                <View
                  style={
                    styles.insightIcon
                  }
                >
                  <Ionicons
                    name="sparkles"
                    size={20}
                    color="#22c55e"
                  />
                </View>

                <View>
                  <Text
                    style={
                      styles.insightTitle
                    }
                  >
                    AI Insight
                  </Text>

                  <Text
                    style={
                      styles.insightSubtitle
                    }
                  >
                    Based on today's nutrition
                  </Text>
                </View>
              </View>

              <Text
                style={
                  styles.insightText
                }
              >
                {insightLoading
                  ? 'Analyzing your day...'
                  : dailyInsight ||
                    'Log some foods today to receive a personalized insight.'}
              </Text>
            </View>
          </>
        )}

        {/* DASHBOARD */}

        <Text
          style={
            styles.sectionTitle
          }
        >
          Your Dashboard
        </Text>

        <View
          style={styles.row}
        >
          <TouchableOpacity
            style={
              styles.smallCard
            }
            onPress={() =>
              router.push(
                '/saved'
              )
            }
          >
            <Ionicons
              name="bookmark-outline"
              size={28}
              color="#22c55e"
            />

            <Text
              style={
                styles.cardTitle
              }
            >
              Saved Foods
            </Text>

            <Text
              style={
                styles.cardText
              }
            >
              View foods you've saved.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={
              styles.smallCard
            }
            onPress={() =>
              router.push(
                '/profile'
              )
            }
          >
            <Ionicons
              name="person-outline"
              size={28}
              color="#22c55e"
            />

            <Text
              style={
                styles.cardTitle
              }
            >
              Health Profile
            </Text>

            <Text
              style={
                styles.cardText
              }
            >
              Manage your health
              information.
            </Text>
          </TouchableOpacity>
        </View>

        {/* AI CHAT */}

        <TouchableOpacity
          style={
            styles.wideCard
          }
          onPress={() =>
            router.push(
              '/insights'
            )
          }
        >
          <View
            style={
              styles.iconBox
            }
          >
            <Ionicons
              name="sparkles-outline"
              size={30}
              color="#22c55e"
            />
          </View>

          <View
            style={
              styles.wideCardText
            }
          >
            <Text
              style={
                styles.cardTitle
              }
            >
              AI Insights
            </Text>

            <Text
              style={
                styles.cardText
              }
            >
              Chat with your personal fitness
              AI coach.
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={24}
            color="#94a3b8"
          />
        </TouchableOpacity>

        {/* QUICK ACTIONS */}

        <Text
          style={
            styles.sectionTitle
          }
        >
          Quick Actions
        </Text>

        <TouchableOpacity
          style={
            styles.actionRow
          }
          onPress={() =>
            router.push(
              '/scanner'
            )
          }
        >
          <Ionicons
            name="camera-outline"
            size={24}
            color="#22c55e"
          />

          <Text
            style={
              styles.actionText
            }
          >
            Scan a new food
          </Text>

          <Ionicons
            name="chevron-forward"
            size={22}
            color="#64748b"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={
            styles.actionRow
          }
          onPress={() =>
            router.push(
              '/insights'
            )
          }
        >
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={24}
            color="#22c55e"
          />

          <Text
            style={
              styles.actionText
            }
          >
            Ask Fitness AI
          </Text>

          <Ionicons
            name="chevron-forward"
            size={22}
            color="#64748b"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={
            styles.actionRow
          }
          onPress={() =>
            router.push(
              '/profile'
            )
          }
        >
          <Ionicons
            name="heart-outline"
            size={24}
            color="#22c55e"
          />

          <Text
            style={
              styles.actionText
            }
          >
            Update health profile
          </Text>

          <Ionicons
            name="chevron-forward"
            size={22}
            color="#64748b"
          />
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

  noGoalsCard: {
    backgroundColor: '#1e293b',
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#334155',
  },

  noGoalsIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#16251d',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },

  noGoalsText: {
    flex: 1,
  },

  noGoalsTitle: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold',
  },

  noGoalsSubtitle: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },

  todayCard: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },

  todayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  todayTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },

  todaySubtitle: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 4,
  },

  todayIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#16251d',
    alignItems: 'center',
    justifyContent: 'center',
  },

  calorieRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },

  bigNumber: {
    color: 'white',
    fontSize: 38,
    fontWeight: 'bold',
  },

  bigLabel: {
    color: '#94a3b8',
    fontSize: 14,
    marginTop: 2,
  },

  remainingContainer: {
    alignItems: 'flex-end',
  },

  remainingNumber: {
    color: '#22c55e',
    fontSize: 24,
    fontWeight: 'bold',
  },

  remainingLabel: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },

  progressTrack: {
    width: '100%',
    height: 9,
    borderRadius: 10,
    backgroundColor: '#0f172a',
    overflow: 'hidden',
    marginTop: 16,
    marginBottom: 18,
  },

  progressFill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: '#22c55e',
  },

  macroGrid: {
    flexDirection: 'row',
    gap: 8,
  },

  macroCard: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },

  macroValue: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  macroLabel: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 3,
  },

  macroGoal: {
    color: '#22c55e',
    fontSize: 11,
    marginTop: 3,
  },

  historyButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 17,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },

  historyButtonText: {
    color: '#22c55e',
    fontSize: 14,
    fontWeight: '600',
  },

  insightCard: {
    backgroundColor: '#16251d',
    borderRadius: 18,
    padding: 18,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#23452f',
  },

  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 11,
  },

  insightIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  insightTitle: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold',
  },

  insightSubtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },

  insightText: {
    color: '#cbd5e1',
    fontSize: 15,
    lineHeight: 22,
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