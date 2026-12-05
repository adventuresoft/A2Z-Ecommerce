import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

const LOGO_SOURCE = require('../../../assets/logo.png');

export function AppLoadingScreen() {
  return (
    <View
      style={styles.container}
      testID="app.loadingScreen"
      accessibilityLabel="Loading A to Z Ecommerce"
    >
      <Image
        source={LOGO_SOURCE}
        contentFit="contain"
        style={styles.logo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 180,
    height: 180,
  },
});

