// Mobile Login Screen for HASHA
// Displays SingleWorkerAuthCard centered on clean clinical canvas

import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useHashaStore } from '../../src/store/useHashaStore';
import { SingleWorkerAuthCard } from '../../src/components/SingleWorkerAuthCard';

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
      <SingleWorkerAuthCard onSuccess={handleSuccess} />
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
