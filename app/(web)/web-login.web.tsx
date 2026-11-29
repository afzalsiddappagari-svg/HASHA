// Web Login Screen for HASHA
// Displays SingleHelperAuthCard centered on clean clinical canvas

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { useHashaStore } from '../../src/store/useHashaStore';
import { SingleHelperAuthCard } from '../../src/components/SingleHelperAuthCard';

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
      <SingleHelperAuthCard onSuccess={handleSuccess} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: '100vh' as any,
    backgroundColor: '#FFF8FA',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
});
