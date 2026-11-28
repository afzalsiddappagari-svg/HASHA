// Mobile Voice Screen for HASHA
// Displays VoiceStudioView (Mic + AI Greeting + Compound Voice Edit)

import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { useHashaStore } from '../../src/store/useHashaStore';
import { VoiceStudioView } from '../../src/components/VoiceStudioView';

export default function AndroidVoiceScreen() {
  const { isLoggedIn, isLoaded } = useHashaStore();

  if (isLoaded && !isLoggedIn) {
    return <Redirect href="/(android)/login" />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <VoiceStudioView />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
});
