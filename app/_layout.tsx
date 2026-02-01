import '@/src/domMatrixPolyfill';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Backdrop } from '../src/components/Backdrop';
import { NavigationProvider, useNavigation } from '../src/navigation/NavigationContext';
import { colors, fonts } from '../src/theme';

// Import screens directly
import ChallengesScreen from './(tabs)/challenges';
import TryScreen from './(tabs)/index';
import LibraryScreen from './(tabs)/library';
import SettingsScreen from './(tabs)/settings';
import ReaderScreen from './reader';

type TabName = 'try' | 'challenges' | 'library' | 'settings';

const tabs: { name: TabName; title: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: 'try', title: 'Try', icon: 'mic-outline' },
  { name: 'challenges', title: 'Challenges', icon: 'trophy-outline' },
  { name: 'library', title: 'Library', icon: 'book-outline' },
  { name: 'settings', title: 'Settings', icon: 'settings-outline' },
];

function MainContent() {
  const [activeTab, setActiveTab] = useState<TabName>('try');
  const { currentScreen } = useNavigation();
  const insets = useSafeAreaInsets();

  const renderTabScreen = () => {
    switch (activeTab) {
      case 'try':
        return <TryScreen />;
      case 'challenges':
        return <ChallengesScreen />;
      case 'library':
        return <LibraryScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <TryScreen />;
    }
  };

  // Reader screen takes over the whole view
  if (currentScreen === 'reader') {
    return (
      <View style={styles.container}>
        <ReaderScreen />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Backdrop />
      <View style={styles.content}>
        {renderTabScreen()}
      </View>
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.name;
          return (
            <Pressable
              key={tab.name}
              style={styles.tabItem}
              onPress={() => setActiveTab(tab.name)}
            >
              <Ionicons
                name={tab.icon}
                size={24}
                color={isActive ? colors.accent : colors.mutedInk}
              />
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <NavigationProvider>
        <MainContent />
      </NavigationProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 11,
    color: colors.mutedInk,
    fontFamily: fonts.mono,
  },
  tabLabelActive: {
    color: colors.accent,
  },
});
