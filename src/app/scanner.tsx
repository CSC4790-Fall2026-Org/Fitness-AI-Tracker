import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Button,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import type { FoodAnalysis } from '@/lib/api';
import { analyzeFood } from '@/lib/api';
import { saveFood } from '@/lib/storage';
import { PROFILE_KEY } from './profile';

function scoreColor(score: number) {
  if (score <= 30) return '#ef4444';
  if (score <= 65) return '#f59e0b';
  return '#22c55e';
}

export default function ScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();

  const [scanned, setScanned] = useState(false);

  // Prevents the camera from firing the same barcode twice
  // before React finishes updating state.
  const scanLock = useRef(false);

  const [barcode, setBarcode] = useState('');
  const [product, setProduct] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [noProfile, setNoProfile] = useState(false);

  async function runAnalysis(productData: any) {
    console.log('AI ANALYSIS STARTED');

    try {
      const savedProfile = await AsyncStorage.getItem(PROFILE_KEY);

      console.log(
        'PROFILE:',
        savedProfile ? 'Found' : 'NOT FOUND'
      );

      if (!savedProfile) {
        setNoProfile(true);
        setAnalysis(null);
        return;
      }

      setNoProfile(false);
      setAnalyzing(true);

      const profile = JSON.parse(savedProfile);

      console.log('CALLING analyzeFood');

      const result = await analyzeFood(
        productData,
        profile
      );

      console.log('AI RESULT:', result);

      setAnalysis(result);
    } catch (err) {
      console.error(
        'Food analysis failed:',
        err
      );

      setError(
        'Food was found, but its personalized analysis failed.'
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function lookupFood(
    scannedBarcode: string
  ) {
    try {
      setLoading(true);
      setError('');
      setProduct(null);
      setAnalysis(null);
      setNoProfile(false);
      setSaved(false);

      const response = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${scannedBarcode}.json`
      );

      const data = await response.json();

      if (
        data.status !== 1 ||
        !data.product
      ) {
        setError(
          'Food not found in Open Food Facts.'
        );

        return;
      }

      setProduct(data.product);

      void runAnalysis(data.product);
    } catch (err) {
      console.error(
        'Food lookup failed:',
        err
      );

      setError(
        'Something went wrong while looking up this food.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleBarcodeScanned({
    data,
  }: {
    data: string;
  }) {
    if (scanLock.current) {
      return;
    }

    scanLock.current = true;

    setScanned(true);
    setBarcode(data);

    void lookupFood(data);
  }

  function scanAgain() {
    scanLock.current = false;

    setScanned(false);
    setBarcode('');
    setProduct(null);
    setError('');
    setAnalysis(null);
    setNoProfile(false);
    setSaved(false);
    setLoading(false);
    setSaving(false);
  }

  function roundValue(value: any) {
    if (
      value === undefined ||
      value === null
    ) {
      return 'N/A';
    }

    const number = Number(value);

    return Number.isFinite(number)
      ? Math.round(number * 10) / 10
      : 'N/A';
  }

  async function saveToHistory() {
    if (
      !product ||
      saving ||
      saved
    ) {
      return;
    }

    try {
      setSaving(true);

      await saveFood({
        barcode,

        productName:
          product.product_name ||
          product.product_name_en ||
          product.generic_name ||
          'Unknown Product',

        brand:
          product.brands ||
          'Unknown Brand',

        servingSize:
          product.serving_size ||
          null,

        calories:
          product.nutriments?.[
            'energy-kcal_serving'
          ] ?? null,

        protein:
          product.nutriments
            ?.proteins_serving ??
          null,

        carbs:
          product.nutriments
            ?.carbohydrates_serving ??
          null,

        fat:
          product.nutriments
            ?.fat_serving ??
          null,

        imageUrl:
          product.image_front_url ||
          null,

        aiScore:
          analysis?.score ?? null,

        aiVerdict:
          analysis?.verdict ?? null,
      });

      setSaved(true);

      Alert.alert(
        'Saved',
        'This food was saved on this device.'
      );
    } catch (err) {
      console.error(
        'Saving food locally failed:',
        err
      );

      Alert.alert(
        'Save Failed',
        'Something went wrong while saving this food.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (!permission) {
    return (
      <View
        style={styles.container}
      />
    );
  }

  if (!permission.granted) {
    return (
      <View
        style={
          styles.permissionContainer
        }
      >
        <Text style={styles.text}>
          We need permission to use your
          camera.
        </Text>

        <Button
          title="Allow Camera"
          onPress={requestPermission}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!scanned && (
        <>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: [
                'ean13',
                'ean8',
                'upc_a',
                'upc_e',
              ],
            }}
            onBarcodeScanned={
              handleBarcodeScanned
            }
          />

          <View
            style={
              styles.scanMessage
            }
          >
            <Text style={styles.text}>
              Point your camera at a food
              barcode
            </Text>
          </View>
        </>
      )}

      {scanned && (
        <ScrollView
          style={styles.result}
          contentContainerStyle={
            styles.resultContent
          }
        >
          <Text
            style={
              styles.barcode
            }
          >
            Barcode: {barcode}
          </Text>

          {loading && (
            <>
              <ActivityIndicator
                size="large"
              />

              <Text
                style={
                  styles.text
                }
              >
                Looking up food...
              </Text>
            </>
          )}

          {error !== '' && (
            <Text
              style={
                styles.error
              }
            >
              {error}
            </Text>
          )}

          {product && (
            <View
              style={
                styles.productCard
              }
            >
              {product.image_front_url && (
                <Image
                  source={{
                    uri: product.image_front_url,
                  }}
                  style={
                    styles.productImage
                  }
                />
              )}

              <Text
                style={
                  styles.productName
                }
              >
                {product.product_name ||
                  product.product_name_en ||
                  product.generic_name ||
                  'Unknown Product'}
              </Text>

              <Text
                style={
                  styles.brand
                }
              >
                {product.brands ||
                  'Unknown Brand'}
              </Text>

              <Text
                style={
                  styles.servingSize
                }
              >
                Serving Size:{' '}
                {product.serving_size ||
                  'N/A'}
              </Text>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                Nutrition per serving
              </Text>

              <Text
                style={
                  styles.nutrition
                }
              >
                Calories:{' '}
                {roundValue(
                  product.nutriments?.[
                    'energy-kcal_serving'
                  ]
                )}
              </Text>

              <Text
                style={
                  styles.nutrition
                }
              >
                Protein:{' '}
                {roundValue(
                  product.nutriments
                    ?.proteins_serving
                )}
                {product.nutriments
                  ?.proteins_serving !=
                null
                  ? ' g'
                  : ''}
              </Text>

              <Text
                style={
                  styles.nutrition
                }
              >
                Carbs:{' '}
                {roundValue(
                  product.nutriments
                    ?.carbohydrates_serving
                )}
                {product.nutriments
                  ?.carbohydrates_serving !=
                null
                  ? ' g'
                  : ''}
              </Text>

              <Text
                style={
                  styles.nutrition
                }
              >
                Fat:{' '}
                {roundValue(
                  product.nutriments
                    ?.fat_serving
                )}
                {product.nutriments
                  ?.fat_serving != null
                  ? ' g'
                  : ''}
              </Text>

              <Text
                style={
                  styles.nutrition
                }
              >
                Fiber:{' '}
                {roundValue(
                  product.nutriments
                    ?.fiber_serving
                )}
                {product.nutriments
                  ?.fiber_serving != null
                  ? ' g'
                  : ''}
              </Text>

              <Text
                style={
                  styles.nutrition
                }
              >
                Sugar:{' '}
                {roundValue(
                  product.nutriments
                    ?.sugars_serving
                )}
                {product.nutriments
                  ?.sugars_serving != null
                  ? ' g'
                  : ''}
              </Text>

              <Text
                style={
                  styles.nutrition
                }
              >
                Sodium:{' '}
                {product.nutriments
                  ?.sodium_serving !=
                null
                  ? `${Math.round(
                      Number(
                        product.nutriments
                          .sodium_serving
                      ) * 1000
                    )} mg`
                  : 'N/A'}
              </Text>

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  saved &&
                    styles.savedButton,
                ]}
                onPress={
                  saveToHistory
                }
                disabled={
                  saving ||
                  saved
                }
              >
                <Text
                  style={
                    styles.saveButtonText
                  }
                >
                  {saving
                    ? 'Saving...'
                    : saved
                      ? 'Saved to History'
                      : 'Save to History'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {noProfile && (
            <View
              style={
                styles.analysisBox
              }
            >
              <Text
                style={
                  styles.text
                }
              >
                Set up your health profile to
                get a personalized score for
                this food.
              </Text>

              <Button
                title="Set Up Profile"
                onPress={() =>
                  router.push(
                    '/profile'
                  )
                }
              />
            </View>
          )}

          {analyzing && (
            <View
              style={
                styles.analysisBox
              }
            >
              <ActivityIndicator />

              <Text
                style={
                  styles.text
                }
              >
                Checking against your
                profile...
              </Text>
            </View>
          )}

          {analysis && (
            <View
              style={[
                styles.analysisBox,
                {
                  borderColor:
                    scoreColor(
                      analysis.score
                    ),
                },
              ]}
            >
              <Text
                style={[
                  styles.score,
                  {
                    color:
                      scoreColor(
                        analysis.score
                      ),
                  },
                ]}
              >
                {analysis.score}/100 ·{' '}
                {analysis.verdict}
              </Text>

              {analysis.allergenWarning
                ?.length > 0 && (
                <Text
                  style={
                    styles.allergenWarning
                  }
                >
                  Contains or may contain:{' '}
                  {analysis.allergenWarning.join(
                    ', '
                  )}
                </Text>
              )}

              <Text
                style={
                  styles.explanation
                }
              >
                {analysis.explanation}
              </Text>

              {analysis.suggestions
                ?.length > 0 && (
                <>
                  <Text
                    style={
                      styles.suggestionsTitle
                    }
                  >
                    Better alternatives
                  </Text>

                  {analysis.suggestions.map(
                    (
                      suggestion,
                      index
                    ) => (
                      <Text
                        key={
                          index
                        }
                        style={
                          styles.suggestionItem
                        }
                      >
                        •{' '}
                        {suggestion}
                      </Text>
                    )
                  )}
                </>
              )}

              <Text
                style={
                  styles.disclaimer
                }
              >
                AI-generated estimate, not
                medical advice. Always check
                the label yourself,
                especially for severe
                allergies.
              </Text>
            </View>
          )}

          <View
            style={
              styles.scanAgainButton
            }
          >
            <Button
              title="Scan Another Food"
              onPress={
                scanAgain
              }
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },

  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#0f172a',
  },

  camera: {
    flex: 1,
  },

  scanMessage: {
    padding: 20,
    backgroundColor: '#0f172a',
  },

  result: {
    flex: 1,
  },

  resultContent: {
    padding: 30,
    paddingTop: 50,
    paddingBottom: 40,
  },

  productCard: {
    backgroundColor: '#1e293b',
    padding: 24,
    borderRadius: 16,
    marginVertical: 20,
  },

  productImage: {
    width: 140,
    height: 140,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginBottom: 20,
  },

  productName: {
    color: 'white',
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  brand: {
    color: '#94a3b8',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 8,
  },

  servingSize: {
    color: '#cbd5e1',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },

  sectionTitle: {
    color: '#22c55e',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  nutrition: {
    color: 'white',
    fontSize: 17,
    marginVertical: 4,
  },

  barcode: {
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 15,
  },

  text: {
    color: 'white',
    fontSize: 18,
    textAlign: 'center',
    marginVertical: 10,
  },

  error: {
    color: '#ef4444',
    fontSize: 18,
    textAlign: 'center',
    marginVertical: 20,
  },

  analysisBox: {
    backgroundColor: '#1e293b',
    borderWidth: 2,
    borderColor: '#334155',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    gap: 8,
  },

  score: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  allergenWarning: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  explanation: {
    color: '#cbd5e1',
    fontSize: 15,
    lineHeight: 21,
  },

  suggestionsTitle: {
    color: '#22c55e',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 6,
  },

  suggestionItem: {
    color: '#cbd5e1',
    fontSize: 15,
  },

  disclaimer: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },

  saveButton: {
    backgroundColor: '#22c55e',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 18,
  },

  savedButton: {
    backgroundColor: '#15803d',
  },

  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },

  scanAgainButton: {
    marginTop: 5,
    marginBottom: 24,
  },
});