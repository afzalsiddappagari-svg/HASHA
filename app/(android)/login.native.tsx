// Mobile Login Screen for HASHA
// Displays SingleHelperAuthCard centered on clean clinical canvas

import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useHashaStore } from '../../src/store/useHashaStore';
import { SingleHelperAuthCard } from '../../src/components/SingleHelperAuthCard';

export default function AndroidLoginScreen() {
  const router = useRouter();
  const { isLoggedIn, isLoaded } = useHashaStore();

  useEffect(() => {
    if (isLoaded && isLoggedIn) {
      router.replace('/(android)/voice');
    }
  }, [isLoaded, isLoggedIn]);

  const handleSuccess = () => {
    router.replace('/(android)/voice');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <SingleHelperAuthCard onSuccess={handleSuccess} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
});
