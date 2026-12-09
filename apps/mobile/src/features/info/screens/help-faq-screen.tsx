import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Button, Chip, Searchbar, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { azColors, radius, spacing } from '@/shared/theme';

type FaqTopic = 'All' | 'Orders' | 'Payments' | 'Returns' | 'Warranty';

const TOPICS: FaqTopic[] = ['All', 'Orders', 'Payments', 'Returns', 'Warranty'];

const MOBILE_FAQS: Array<{
  id: string;
  topic: Exclude<FaqTopic, 'All'>;
  question: string;
  answer: string;
}> = [
  {
    id: 'delivery',
    topic: 'Orders',
    question: 'How fast is delivery inside and outside Dhaka?',
    answer:
      'Dhaka Metro orders are typically delivered within 1–2 business days. Orders outside Dhaka arrive in 3–5 business days across all 64 districts.',
  },
  {
    id: 'tracking',
    topic: 'Orders',
    question: 'How do I track my parcel in the app?',
    answer:
      'Open Account → My Orders and tap any order to see its live status and courier consignment number, or use Account → Track Order.',
  },
  {
    id: 'payment',
    topic: 'Payments',
    question: 'What payment methods are supported?',
    answer:
      'You can pay with Cash on Delivery (COD), Visa/Mastercard, bKash, Nagad, or Rocket securely at checkout.',
  },
  {
    id: 'returns',
    topic: 'Returns',
    question: 'How does the 7-day return & replacement policy work?',
    answer:
      'If an item arrives damaged, defective, or wrong, contact us within 7 days of delivery with the original box and invoice for a free replacement or refund.',
  },
  {
    id: 'refund',
    topic: 'Returns',
    question: 'When will I receive my refund?',
    answer:
      'Once QA approves your return (1–2 business days), bKash/Nagad refunds settle within 2–3 business days and card refunds within 5–7 business days.',
  },
  {
    id: 'warranty',
    topic: 'Warranty',
    question: 'How do I claim official warranty?',
    answer:
      'Keep your digital invoice from My Orders and original serial/IMEI box. Call our helpline or visit our Gulshan-1 service desk for warranty support.',
  },
];

export function HelpFaqScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<FaqTopic>('All');
  const [openId, setOpenId] = useState<string | null>(MOBILE_FAQS[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOBILE_FAQS.filter((item) => {
      if (topic !== 'All' && item.topic !== topic) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [query, topic]);

  return (
    <View style={styles.screen} testID="info.helpFaqScreen">
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content
          title={t('info.helpFaq')}
          titleStyle={styles.headerTitle}
        />
      </Appbar.Header>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Searchbar
          placeholder="Search delivery, refund, warranty..."
          value={query}
          onChangeText={setQuery}
          style={styles.searchbar}
          inputStyle={styles.searchInput}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {TOPICS.map((item) => (
            <Chip
              key={item}
              selected={topic === item}
              onPress={() => setTopic(item)}
              style={[styles.chip, topic === item && styles.chipActive]}
              textStyle={[styles.chipText, topic === item && styles.chipTextActive]}
            >
              {item}
            </Chip>
          ))}
        </ScrollView>

        <View style={styles.faqCard}>
          {filtered.length === 0 ? (
            <View style={styles.emptyBox}>
              <MaterialCommunityIcons
                name="help-circle-outline"
                size={32}
                color={azColors.muted}
              />
              <Text style={styles.emptyTitle}>No matching questions</Text>
              <Text style={styles.emptySub}>
                Try another keyword or contact our support desk below.
              </Text>
            </View>
          ) : (
            filtered.map((item, idx) => {
              const expanded = openId === item.id;
              return (
                <View
                  key={item.id}
                  style={[styles.faqRow, idx > 0 && styles.faqDivider]}
                >
                  <Pressable
                    onPress={() => setOpenId(expanded ? null : item.id)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    style={styles.faqTrigger}
                  >
                    <View style={styles.faqQuestionWrap}>
                      <Text style={styles.topicTag}>{item.topic}</Text>
                      <Text style={styles.faqQuestion}>{item.question}</Text>
                    </View>
                    <MaterialCommunityIcons
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={22}
                      color={expanded ? azColors.primary : azColors.muted}
                    />
                  </Pressable>
                  {expanded ? (
                    <Text style={styles.faqAnswer}>{item.answer}</Text>
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        {/* Support Escalation Card */}
        <View style={styles.supportCard}>
          <Text style={styles.supportTitle}>Need direct assistance?</Text>
          <Text style={styles.supportSub}>
            Our Dhaka support desk is open 10:00 AM – 08:00 PM, 7 days a week.
          </Text>
          <View style={styles.supportActions}>
            <Button
              mode="contained"
              icon="phone-outline"
              onPress={() => void Linking.openURL('tel:09678123456')}
              contentStyle={styles.actionContent}
              style={styles.actionBtn}
            >
              Call Helpline
            </Button>
            <Button
              mode="outlined"
              icon="email-outline"
              onPress={() => void Linking.openURL('mailto:support@az-ecommerce.com')}
              contentStyle={styles.actionContent}
              style={styles.actionBtn}
            >
              Email Support
            </Button>
          </View>
        </View>
      </ScrollView>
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
  searchbar: {
    backgroundColor: azColors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: azColors.border,
    elevation: 0,
  },
  searchInput: {
    fontSize: 14,
  },
  chipRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  chip: {
    backgroundColor: azColors.surface,
    borderWidth: 1,
    borderColor: azColors.border,
  },
  chipActive: {
    backgroundColor: azColors.navy,
    borderColor: azColors.navy,
  },
  chipText: {
    color: azColors.navy,
    fontSize: 12.5,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  faqCard: {
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: azColors.border,
    paddingHorizontal: spacing.md,
  },
  faqRow: {
    paddingVertical: spacing.sm + 4,
  },
  faqDivider: {
    borderTopWidth: 1,
    borderTopColor: azColors.border,
  },
  faqTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 44,
  },
  faqQuestionWrap: {
    flex: 1,
    gap: 3,
  },
  topicTag: {
    fontSize: 11,
    fontWeight: '700',
    color: azColors.primary,
  },
  faqQuestion: {
    fontSize: 14.5,
    fontWeight: '700',
    color: azColors.navy,
    lineHeight: 20,
  },
  faqAnswer: {
    marginTop: spacing.xs + 2,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#475569',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: azColors.navy,
  },
  emptySub: {
    fontSize: 13,
    color: azColors.muted,
    textAlign: 'center',
  },
  supportCard: {
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: azColors.border,
    gap: spacing.xs,
  },
  supportTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: azColors.navy,
  },
  supportSub: {
    fontSize: 13,
    color: azColors.muted,
    lineHeight: 19,
  },
  supportActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    borderRadius: radius.md,
  },
  actionContent: {
    minHeight: 44,
  },
});
