import React, { useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Appbar, Button, Chip, Snackbar, Text, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { azColors, radius, spacing } from '@/shared/theme';

const RATING_LABELS: Record<number, string> = {
  1: 'Needs work',
  2: 'Could be better',
  3: 'Good experience',
  4: 'Really great!',
  5: 'Loved it!',
};

const QUICK_TAGS = [
  'Fast delivery',
  'Genuine products',
  'Easy checkout',
  'Great prices',
  'Helpful support',
  'Smooth app',
];

export function RateUsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Genuine products']);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [snackMsg, setSnackMsg] = useState<string | null>(null);

  const androidPackage =
    Constants.expoConfig?.android?.package ?? 'com.atozecommerce.app';

  const handleSelectStar = (star: number) => {
    setRating(star);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((tItem) => tItem !== tag) : [...prev, tag],
    );
  };

  const handleOpenStore = async () => {
    const storeUrl =
      Platform.OS === 'ios'
        ? 'https://apps.apple.com'
        : `https://play.google.com/store/apps/details?id=${androidPackage}`;
    try {
      await Linking.openURL(storeUrl);
    } catch {
      setSnackMsg('Could not open the app store on this device.');
    }
  };

  const handleSubmit = () => {
    setSubmitted(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
    setSnackMsg('Thank you for rating A to Z Ecommerce!');
  };

  return (
    <View style={styles.screen} testID="info.rateUsScreen">
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title={t('info.rateUs')} titleStyle={styles.headerTitle} />
      </Appbar.Header>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.heroCard}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons name="star-circle-outline" size={38} color={azColors.accent} />
          </View>
          <Text style={styles.heroTitle}>Enjoying A to Z Ecommerce?</Text>
          <Text style={styles.heroSub}>
            Your feedback helps us improve product discovery, checkout speed, and delivery across Bangladesh.
          </Text>

          {/* Interactive 1-5 Star Selector */}
          <View style={styles.starsRow} accessibilityRole="radiogroup" accessibilityLabel="App rating">
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= rating;
              return (
                <Pressable
                  key={star}
                  onPress={() => handleSelectStar(star)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: rating === star }}
                  accessibilityLabel={`${star} star${star > 1 ? 's' : ''}`}
                  style={({ pressed }) => [styles.starBtn, pressed && styles.starPressed]}
                >
                  <MaterialCommunityIcons
                    name={filled ? 'star' : 'star-outline'}
                    size={38}
                    color={filled ? '#F59E0B' : '#CBD5E1'}
                  />
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.ratingLabel}>{RATING_LABELS[rating]}</Text>
        </View>

        {submitted ? (
          <View style={styles.thankYouCard}>
            <MaterialCommunityIcons
              name="check-decagram"
              size={40}
              color="#059669"
            />
            <Text style={styles.thankYouTitle}>Thanks for your feedback!</Text>
            <Text style={styles.thankYouSub}>
              We recorded your {rating}-star rating. If you have a moment, leaving a public review on the store helps other shoppers find genuine tech.
            </Text>
            <Button
              mode="contained"
              icon={Platform.OS === 'ios' ? 'apple' : 'google-play'}
              onPress={() => void handleOpenStore()}
              contentStyle={styles.btnContent}
              style={styles.fullBtn}
            >
              {Platform.OS === 'ios' ? 'Rate on App Store' : 'Rate on Google Play'}
            </Button>
            <Button
              mode="text"
              onPress={() => setSubmitted(false)}
            >
              Edit feedback
            </Button>
          </View>
        ) : (
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>What stood out?</Text>
            <View style={styles.tagsWrap}>
              {QUICK_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <Chip
                    key={tag}
                    selected={active}
                    onPress={() => toggleTag(tag)}
                    style={[styles.tagChip, active && styles.tagChipActive]}
                    textStyle={[styles.tagText, active && styles.tagTextActive]}
                  >
                    {tag}
                  </Chip>
                );
              })}
            </View>

            <TextInput
              mode="outlined"
              label="Share a quick note (optional)"
              placeholder="Tell us what you loved or what we should improve..."
              multiline
              numberOfLines={4}
              value={comment}
              onChangeText={setComment}
              style={styles.input}
            />

            <Button
              mode="contained"
              onPress={handleSubmit}
              contentStyle={styles.btnContent}
              style={styles.fullBtn}
            >
              Submit Feedback
            </Button>

            <Button
              mode="outlined"
              icon={Platform.OS === 'ios' ? 'apple' : 'google-play'}
              onPress={() => void handleOpenStore()}
              contentStyle={styles.btnContent}
              style={styles.fullBtn}
            >
              {Platform.OS === 'ios' ? 'Review on App Store' : 'Review on Google Play'}
            </Button>
          </View>
        )}
      </ScrollView>

      <Snackbar
        visible={Boolean(snackMsg)}
        onDismiss={() => setSnackMsg(null)}
        duration={2500}
      >
        {snackMsg}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: azColors.page,
  },
  header: {
    backgroundColor: azColors.surface,
    elevation: 0,
    borderBottomWidth: 1,
    borderBottomColor: azColors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: azColors.navy,
  },
  scroll: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heroCard: {
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: azColors.border,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: azColors.navy,
    textAlign: 'center',
  },
  heroSub: {
    fontSize: 13.5,
    lineHeight: 20,
    color: azColors.muted,
    textAlign: 'center',
    marginTop: 6,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  starBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  starPressed: {
    transform: [{ scale: 0.92 }],
  },
  ratingLabel: {
    marginTop: spacing.xs,
    fontSize: 14,
    fontWeight: '700',
    color: azColors.primary,
  },
  formCard: {
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: azColors.border,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: azColors.navy,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tagChip: {
    backgroundColor: azColors.page,
    borderWidth: 1,
    borderColor: azColors.border,
  },
  tagChipActive: {
    backgroundColor: azColors.primarySoft,
    borderColor: azColors.primary,
  },
  tagText: {
    fontSize: 12.5,
    color: azColors.navy,
  },
  tagTextActive: {
    color: azColors.primary,
    fontWeight: '700',
  },
  input: {
    backgroundColor: azColors.surface,
  },
  fullBtn: {
    borderRadius: radius.md,
  },
  btnContent: {
    minHeight: 46,
  },
  thankYouCard: {
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: azColors.border,
    alignItems: 'center',
    gap: spacing.sm,
  },
  thankYouTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: azColors.navy,
  },
  thankYouSub: {
    fontSize: 13.5,
    lineHeight: 20,
    color: azColors.muted,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});
