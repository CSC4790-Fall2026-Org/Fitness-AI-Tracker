import { CameraView, useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Button,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { supabase } from '../lib/supabase';

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [product, setProduct] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function lookupFood(scannedBarcode: string) {
    try {
      setLoading(true);
      setError('');
      setProduct(null);
      setSaved(false);

      const response = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${scannedBarcode}.json`
      );

      const data = await response.json();

      if (data.status !== 1 || !data.product) {
        setError('Food not found in Open Food Facts.');
        return;
      }

      setProduct(data.product);
    } catch (err) {
      console.error(err);
      setError('Something went wrong while looking up this food.');
    } finally {
      setLoading(false);
    }
  }

  function handleBarcodeScanned({ data }: { data: string }) {
    if (scanned) return;

    setScanned(true);
    setBarcode(data);

    lookupFood(data);
  }

  function scanAgain() {
    setScanned(false);
    setBarcode('');
    setProduct(null);
    setError('');
    setSaved(false);
  }

  function roundValue(value: any) {
    if (value === undefined || value === null) {
      return 'N/A';
    }

    return Math.round(Number(value) * 10) / 10;
  }

  async function saveToHistory() {
    if (!product) return;

    try {
      setSaving(true);

      const { error } = await supabase.from('scan_history').insert({
        barcode: barcode,
        product_name:
          product.product_name ||
          product.product_name_en ||
          product.generic_name ||
          'Unknown Product',
        brand: product.brands || 'Unknown Brand',
        serving_size: product.serving_size || null,
        calories:
          product.nutriments?.['energy-kcal_serving'] ?? null,
        protein:
          product.nutriments?.proteins_serving ?? null,
        carbs:
          product.nutriments?.carbohydrates_serving ?? null,
        fat:
          product.nutriments?.fat_serving ?? null,
      });

      if (error) {
        console.error(error);
        Alert.alert(
          'Save Failed',
          'The scan could not be saved to history.'
        );
        return;
      }

      setSaved(true);

      Alert.alert(
        'Saved',
        'This food was saved to your scan history.'
      );
    } catch (err) {
      console.error(err);

      Alert.alert(
        'Save Failed',
        'Something went wrong while saving this scan.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.text}>
          We need permission to use your camera.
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
            onBarcodeScanned={handleBarcodeScanned}
          />

          <View style={styles.scanMessage}>
            <Text style={styles.text}>
              Point your camera at a food barcode
            </Text>
          </View>
        </>
      )}

      {scanned && (
        <View style={styles.result}>
          <Text style={styles.barcode}>
            Barcode: {barcode}
          </Text>

          {loading && (
            <>
              <ActivityIndicator size="large" />
              <Text style={styles.text}>
                Looking up food...
              </Text>
            </>
          )}

          {error !== '' && (
            <Text style={styles.error}>
              {error}
            </Text>
          )}

          {product && (
            <>
              <View style={styles.productCard}>
                {product.image_front_url && (
                  <Image
                    source={{
                      uri: product.image_front_url,
                    }}
                    style={styles.productImage}
                  />
                )}

                <Text style={styles.productName}>
                  {product.product_name ||
                    product.product_name_en ||
                    product.generic_name ||
                    'Unknown Product'}
                </Text>

                <Text style={styles.brand}>
                  {product.brands || 'Unknown Brand'}
                </Text>

                <Text style={styles.servingSize}>
                  Serving Size:{' '}
                  {product.serving_size || 'N/A'}
                </Text>

                <Text style={styles.sectionTitle}>
                  Nutrition per serving
                </Text>

                <Text style={styles.nutrition}>
                  Calories:{' '}
                  {roundValue(
                    product.nutriments?.[
                      'energy-kcal_serving'
                    ]
                  )}
                </Text>

                <Text style={styles.nutrition}>
                  Protein:{' '}
                  {roundValue(
                    product.nutriments
                      ?.proteins_serving
                  )}{' '}
                  {product.nutriments
                    ?.proteins_serving != null
                    ? 'g'
                    : ''}
                </Text>

                <Text style={styles.nutrition}>
                  Carbs:{' '}
                  {roundValue(
                    product.nutriments
                      ?.carbohydrates_serving
                  )}{' '}
                  {product.nutriments
                    ?.carbohydrates_serving != null
                    ? 'g'
                    : ''}
                </Text>

                <Text style={styles.nutrition}>
                  Fat:{' '}
                  {roundValue(
                    product.nutriments?.fat_serving
                  )}{' '}
                  {product.nutriments?.fat_serving !=
                  null
                    ? 'g'
                    : ''}
                </Text>

                <Text style={styles.nutrition}>
                  Fiber:{' '}
                  {roundValue(
                    product.nutriments
                      ?.fiber_serving
                  )}{' '}
                  {product.nutriments
                    ?.fiber_serving != null
                    ? 'g'
                    : ''}
                </Text>

                <Text style={styles.nutrition}>
                  Sugar:{' '}
                  {roundValue(
                    product.nutriments
                      ?.sugars_serving
                  )}{' '}
                  {product.nutriments
                    ?.sugars_serving != null
                    ? 'g'
                    : ''}
                </Text>

                <Text style={styles.nutrition}>
                  Sodium:{' '}
                  {product.nutriments
                    ?.sodium_serving != null
                    ? `${Math.round(
                        Number(
                          product.nutriments
                            .sodium_serving
                        ) * 1000
                      )} mg`
                    : 'N/A'}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  saved && styles.savedButton,
                ]}
                onPress={saveToHistory}
                disabled={saving || saved}
              >
                <Text style={styles.saveButtonText}>
                  {saving
                    ? 'Saving...'
                    : saved
                      ? 'Saved to History'
                      : 'Save to History'}
                </Text>
              </TouchableOpacity>
            </>
          )}

          <View style={styles.scanAgainButton}>
            <Button
              title="Scan Another Food"
              onPress={scanAgain}
            />
          </View>
        </View>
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
    padding: 30,
    justifyContent: 'center',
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

  saveButton: {
    backgroundColor: '#22c55e',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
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
  },
});