// Web Login Screen for HASHA
// Displays SingleWorkerAuthCard centered on clean clinical canvas

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { useHashaStore } from '../../src/store/useHashaStore';
import { SingleWorkerAuthCard } from '../../src/components/SingleWorkerAuthCard';

export default function WebLoginScreen() {
  const router = useRouter();
  const { isLoggedIn, isLoaded } = useHashaStore();

  if (isLoaded && isLoggedIn) {
    return <Redirect href="/web-workspace" />;
  }

  const handleSuccess = () => {
    router.replace('/web-workspace');
  };

  return (
    <View style={styles.container}>
      <SingleWorkerAuthCard onSuccess={handleSuccess} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: '100vh' as any,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
});
