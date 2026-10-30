import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import type { ChatMessage } from '@/lib/api';
import { chatWithAI } from '@/lib/api';

import {
  getNutritionContextForAI,
} from '@/lib/storage';

import { PROFILE_KEY } from './profile';

export default function InsightsScreen() {
  const [messages, setMessages] =
    useState<ChatMessage[]>([
      {
        role: 'assistant',
        content:
          "Hey! I'm your Fitness AI Coach. Ask me about workouts, nutrition, your daily goals, what you've eaten today, or what you should focus on next.",
      },
    ]);

  const [input, setInput] =
    useState('');

  const [sending, setSending] =
    useState(false);

  const [profile, setProfile] =
    useState<any>(null);

  const [
    nutritionContext,
    setNutritionContext,
  ] = useState<any>(null);

  const [
    contextLoaded,
    setContextLoaded,
  ] = useState(false);

  const scrollViewRef =
    useRef<ScrollView>(null);

  /*
   * Refresh context whenever the user
   * returns to the AI Insights screen.
   *
   * This means the chatbot sees the
   * latest foods and nutrition totals.
   */
  useFocusEffect(
    useCallback(() => {
      void loadContext();
    }, [])
  );

  async function loadContext() {
    try {
      setContextLoaded(false);

      const [
        savedProfile,
        currentNutritionContext,
      ] =
        await Promise.all([
          AsyncStorage.getItem(
            PROFILE_KEY
          ),

          getNutritionContextForAI(),
        ]);

      if (savedProfile) {
        setProfile(
          JSON.parse(
            savedProfile
          )
        );
      } else {
        setProfile(null);
      }

      setNutritionContext(
        currentNutritionContext
      );
    } catch (error) {
      console.error(
        'Could not load AI context:',
        error
      );
    } finally {
      setContextLoaded(true);
    }
  }

  async function sendMessage() {
    const trimmedMessage =
      input.trim();

    if (
      !trimmedMessage ||
      sending
    ) {
      return;
    }

    const userMessage:
      ChatMessage = {
        role: 'user',
        content:
          trimmedMessage,
      };

    const conversation = [
      ...messages,
      userMessage,
    ];

    setMessages(
      conversation
    );

    setInput('');
    setSending(true);

    try {
      /*
       * Reload nutrition context before
       * every message so the AI always
       * has current food totals.
       */
      const latestNutritionContext =
        await getNutritionContextForAI();

      setNutritionContext(
        latestNutritionContext
      );

      /*
       * Pass profile + nutrition data
       * together as the user's context.
       *
       * The server will receive this in
       * the profile field and include it
       * in the AI system context.
       */
      const fullUserContext = {
        ...(
          profile ?? {}
        ),

        nutritionContext:
          latestNutritionContext,
      };

      const response =
        await chatWithAI(
          conversation,
          fullUserContext
        );

      const assistantMessage:
        ChatMessage = {
          role:
            'assistant',

          content:
            response,
        };

      setMessages(
        (current) => [
          ...current,
          assistantMessage,
        ]
      );
    } catch (error) {
      console.error(
        'Chat message failed:',
        error
      );

      setMessages(
        (current) => [
          ...current,
          {
            role:
              'assistant',

            content:
              "I couldn't connect to Fitness AI right now. Make sure FreeLLMAPI and the AI server are running, then try again.",
          },
        ]
      );
    } finally {
      setSending(false);
    }
  }

  function clearChat() {
    setMessages([
      {
        role:
          'assistant',

        content:
          'Chat cleared. What fitness or nutrition question can I help you with?',
      },
    ]);
  }

  const hasGoals =
    Boolean(
      nutritionContext?.goals
    );

  const hasFoodToday =
    Boolean(
      nutritionContext?.today &&
        (
          nutritionContext.today
            .calories > 0 ||
          nutritionContext.today
            .protein > 0 ||
          nutritionContext.today
            .carbs > 0 ||
          nutritionContext.today
            .fat > 0
        )
    );

  return (
    <SafeAreaView
      style={
        styles.container
      }
      edges={['top']}
    >
      <KeyboardAvoidingView
        style={
          styles.keyboardContainer
        }
        behavior={
          Platform.OS ===
          'ios'
            ? 'padding'
            : undefined
        }
      >
        {/* HEADER */}

        <View
          style={
            styles.header
          }
        >
          <View
            style={
              styles.headerText
            }
          >
            <View
              style={
                styles.titleRow
              }
            >
              <View
                style={
                  styles.aiIcon
                }
              >
                <Ionicons
                  name="sparkles"
                  size={21}
                  color="#22c55e"
                />
              </View>

              <Text
                style={
                  styles.title
                }
              >
                AI Insights
              </Text>
            </View>

            <Text
              style={
                styles.subtitle
              }
            >
              Your personal fitness AI coach
            </Text>
          </View>

          <Pressable
            style={
              styles.clearButton
            }
            onPress={
              clearChat
            }
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color="#94a3b8"
            />
          </Pressable>
        </View>

        {/* CONTEXT STATUS */}

        {contextLoaded && (
          <View
            style={
              styles.contextArea
            }
          >
            <View
              style={
                styles.contextRow
              }
            >
              <Ionicons
                name={
                  profile
                    ? 'person-circle-outline'
                    : 'alert-circle-outline'
                }
                size={18}
                color={
                  profile
                    ? '#22c55e'
                    : '#f59e0b'
                }
              />

              <Text
                style={
                  styles.contextText
                }
              >
                {profile
                  ? 'Health profile connected'
                  : 'No health profile saved'}
              </Text>
            </View>

            <View
              style={
                styles.contextRow
              }
            >
              <Ionicons
                name={
                  hasGoals
                    ? 'flag-outline'
                    : 'alert-circle-outline'
                }
                size={18}
                color={
                  hasGoals
                    ? '#22c55e'
                    : '#f59e0b'
                }
              />

              <Text
                style={
                  styles.contextText
                }
              >
                {hasGoals
                  ? 'AI nutrition goals connected'
                  : 'No nutrition goals generated yet'}
              </Text>
            </View>

            <View
              style={
                styles.contextRow
              }
            >
              <Ionicons
                name="nutrition-outline"
                size={18}
                color={
                  hasFoodToday
                    ? '#22c55e'
                    : '#64748b'
                }
              />

              <Text
                style={
                  styles.contextText
                }
              >
                {hasFoodToday
                  ? 'Today’s logged foods connected'
                  : 'No foods logged today'}
              </Text>
            </View>
          </View>
        )}

        {/* CHAT */}

        <ScrollView
          ref={
            scrollViewRef
          }
          style={
            styles.chat
          }
          contentContainerStyle={
            styles.chatContent
          }
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            scrollViewRef.current?.scrollToEnd({
              animated: true,
            })
          }
        >
          {messages.map(
            (
              message,
              index
            ) => {
              const isUser =
                message.role ===
                'user';

              return (
                <View
                  key={`${index}-${message.role}`}
                  style={[
                    styles.messageRow,

                    isUser
                      ? styles.userMessageRow
                      : styles.aiMessageRow,
                  ]}
                >
                  {!isUser && (
                    <View
                      style={
                        styles.messageAvatar
                      }
                    >
                      <Ionicons
                        name="sparkles"
                        size={16}
                        color="#22c55e"
                      />
                    </View>
                  )}

                  <View
                    style={[
                      styles.messageBubble,

                      isUser
                        ? styles.userBubble
                        : styles.aiBubble,
                    ]}
                  >
                    <Text
                      style={[
                        styles.messageText,

                        isUser &&
                          styles.userMessageText,
                      ]}
                    >
                      {
                        message.content
                      }
                    </Text>
                  </View>
                </View>
              );
            }
          )}

          {sending && (
            <View
              style={[
                styles.messageRow,
                styles.aiMessageRow,
              ]}
            >
              <View
                style={
                  styles.messageAvatar
                }
              >
                <Ionicons
                  name="sparkles"
                  size={16}
                  color="#22c55e"
                />
              </View>

              <View
                style={[
                  styles.messageBubble,
                  styles.aiBubble,
                  styles.typingBubble,
                ]}
              >
                <ActivityIndicator
                  size="small"
                  color="#22c55e"
                />

                <Text
                  style={
                    styles.typingText
                  }
                >
                  Thinking...
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* INPUT */}

        <View
          style={
            styles.inputArea
          }
        >
          <TextInput
            style={
              styles.input
            }
            placeholder="Ask about today, nutrition, workouts..."
            placeholderTextColor="#64748b"
            value={input}
            onChangeText={
              setInput
            }
            multiline
            maxLength={1000}
            editable={
              !sending
            }
          />

          <Pressable
            style={[
              styles.sendButton,

              (
                !input.trim() ||
                sending
              ) &&
                styles.sendButtonDisabled,
            ]}
            onPress={
              sendMessage
            }
            disabled={
              !input.trim() ||
              sending
            }
          >
            <Ionicons
              name="arrow-up"
              size={22}
              color="white"
            />
          </Pressable>
        </View>

        <Text
          style={
            styles.disclaimer
          }
        >
          Fitness AI provides general
          information and is not a substitute
          for professional medical advice.
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        '#0f172a',
    },

    keyboardContainer: {
      flex: 1,
    },

    header: {
      flexDirection:
        'row',

      alignItems:
        'center',

      paddingHorizontal:
        20,

      paddingTop:
        10,

      paddingBottom:
        14,

      borderBottomWidth:
        1,

      borderBottomColor:
        '#1e293b',
    },

    headerText: {
      flex: 1,
    },

    titleRow: {
      flexDirection:
        'row',

      alignItems:
        'center',
    },

    aiIcon: {
      width: 36,
      height: 36,

      borderRadius:
        18,

      backgroundColor:
        '#16251d',

      justifyContent:
        'center',

      alignItems:
        'center',

      marginRight:
        10,
    },

    title: {
      color:
        'white',

      fontSize:
        26,

      fontWeight:
        'bold',
    },

    subtitle: {
      color:
        '#94a3b8',

      fontSize:
        14,

      marginTop:
        5,

      marginLeft:
        46,
    },

    clearButton: {
      width: 44,
      height: 44,

      borderRadius:
        12,

      backgroundColor:
        '#1e293b',

      justifyContent:
        'center',

      alignItems:
        'center',
    },

    contextArea: {
      backgroundColor:
        '#111827',

      paddingHorizontal:
        20,

      paddingVertical:
        9,

      gap: 5,

      borderBottomWidth:
        1,

      borderBottomColor:
        '#1e293b',
    },

    contextRow: {
      flexDirection:
        'row',

      alignItems:
        'center',

      gap: 7,
    },

    contextText: {
      color:
        '#94a3b8',

      fontSize:
        12,

      flex: 1,
    },

    chat: {
      flex: 1,
    },

    chatContent: {
      padding: 16,
      paddingBottom: 24,
    },

    messageRow: {
      width: '100%',

      marginBottom:
        16,

      flexDirection:
        'row',

      alignItems:
        'flex-end',
    },

    userMessageRow: {
      justifyContent:
        'flex-end',
    },

    aiMessageRow: {
      justifyContent:
        'flex-start',
    },

    messageAvatar: {
      width: 32,
      height: 32,

      borderRadius:
        16,

      backgroundColor:
        '#16251d',

      justifyContent:
        'center',

      alignItems:
        'center',

      marginRight:
        8,
    },

    messageBubble: {
      maxWidth:
        '82%',

      paddingHorizontal:
        15,

      paddingVertical:
        12,

      borderRadius:
        18,
    },

    aiBubble: {
      backgroundColor:
        '#1e293b',

      borderBottomLeftRadius:
        5,
    },

    userBubble: {
      backgroundColor:
        '#22c55e',

      borderBottomRightRadius:
        5,
    },

    messageText: {
      color:
        '#e2e8f0',

      fontSize:
        16,

      lineHeight:
        23,
    },

    userMessageText: {
      color:
        'white',
    },

    typingBubble: {
      flexDirection:
        'row',

      alignItems:
        'center',

      gap:
        8,
    },

    typingText: {
      color:
        '#94a3b8',

      fontSize:
        14,
    },

    inputArea: {
      flexDirection:
        'row',

      alignItems:
        'flex-end',

      paddingHorizontal:
        14,

      paddingTop:
        10,

      paddingBottom:
        8,

      borderTopWidth:
        1,

      borderTopColor:
        '#1e293b',

      backgroundColor:
        '#0f172a',

      gap:
        10,
    },

    input: {
      flex: 1,

      minHeight:
        48,

      maxHeight:
        120,

      backgroundColor:
        '#1e293b',

      borderWidth:
        1,

      borderColor:
        '#334155',

      borderRadius:
        18,

      color:
        'white',

      fontSize:
        16,

      paddingHorizontal:
        16,

      paddingTop:
        12,

      paddingBottom:
        12,
    },

    sendButton: {
      width:
        48,

      height:
        48,

      borderRadius:
        24,

      backgroundColor:
        '#22c55e',

      justifyContent:
        'center',

      alignItems:
        'center',
    },

    sendButtonDisabled: {
      backgroundColor:
        '#334155',
    },

    disclaimer: {
      color:
        '#64748b',

      fontSize:
        11,

      textAlign:
        'center',

      paddingHorizontal:
        20,

      paddingBottom:
        5,
    },
  });