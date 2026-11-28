import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useHashaStore } from '../src/store/useHashaStore';
import { HashaLogo } from '../src/components/HashaLogo';

export default function NativeIndexScreen() {
  const router = useRouter();
  const { isLoggedIn, isLoaded } = useHashaStore();

  useEffect(() => {
    if (!isLoaded) return;

    const timer = setTimeout(() => {
      if (isLoggedIn) {
        router.replace('/(android)/voice');
      } else {
        router.replace('/(android)/login');
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [isLoaded, isLoggedIn]);

  return (
    <View style={styles.splashContainer}>
      <HashaLogo size={64} variant="vertical" showTagline={true} />
      <ActivityIndicator size="large" color="#0F766E" style={{ marginTop: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
