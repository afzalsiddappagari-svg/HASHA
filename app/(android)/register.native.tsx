// Mobile Records Screen for HASHA
// Displays RecordsTableView (Date Dropdown + SheetJS Excel Export + Clean Table)

import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { useHashaStore } from '../../src/store/useHashaStore';
import { RecordsTableView } from '../../src/components/RecordsTableView';

export default function AndroidRegisterScreen() {
  const { isLoggedIn, isLoaded } = useHashaStore();

  if (isLoaded && !isLoggedIn) {
    return <Redirect href="/(android)/login" />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <RecordsTableView />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8FA',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
});
