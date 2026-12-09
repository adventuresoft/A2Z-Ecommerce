import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Button, SegmentedButtons, Text } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { azColors, radius, spacing } from '@/shared/theme';

const TERMS_SECTIONS = [
  {
    title: '1. Storefront & Order Acceptance',
    body: 'By placing an order through the A to Z Ecommerce mobile app, you agree to these terms, our delivery timelines, and our 7-day return & replacement policy. Prices are displayed in Bangladeshi Taka (BDT) and confirmed upon order verification.',
  },
  {
    title: '2. Payments & Cash on Delivery',
    body: 'We support Cash on Delivery (COD) nationwide along with Visa, Mastercard, bKash, Nagad, and Rocket through PCI-DSS compliant payment partners. Online payment credentials are never stored on our servers.',
  },
  {
    title: '3. Returns, Replacements & Warranty',
    body: 'Damaged, defective, or incorrect items can be returned or replaced within 7 days of delivery with original packaging and invoice. Genuine manufacturer or seller warranties apply as listed on each product page.',
  },
  {
    title: '4. Account Responsibility',
    body: 'Keep your login credentials and OTP codes confidential. You may permanently deactivate your account anytime from the Account tab.',
  },
];

const PRIVACY_SECTIONS = [
  {
    title: '1. Data We Collect',
    body: 'We collect only the details needed to fulfill orders, deliver parcels, and honor warranties: your name, phone number, email, shipping address, and order history.',
  },
  {
    title: '2. How Your Data Is Used',
    body: 'Your contact and shipping details are shared strictly with our verified courier partners to deliver your orders and send tracking updates. We never sell or rent your personal information.',
  },
  {
    title: '3. Security & Encryption',
    body: 'All API traffic is encrypted via HTTPS/TLS. Authentication tokens are stored securely on-device using hardware-backed keystore/keychain storage.',
  },
  {
    title: '4. Your Privacy Rights',
    body: 'You can update your profile, manage push notification permissions, or request account deletion directly in the app or by emailing support@az-ecommerce.com.',
  },
];

export function TermsPrivacyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [tab, setTab] = useState<'terms' | 'privacy'>('terms');

  const sections = tab === 'terms' ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  return (
    <View style={styles.screen} testID="info.termsPrivacyScreen">
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content
          title={t('info.termsPrivacy')}
          titleStyle={styles.headerTitle}
        />
      </Appbar.Header>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.metaBanner}>
          <Text style={styles.metaTitle}>A2Z Retail &amp; Logistics Ltd.</Text>
          <Text style={styles.metaSub}>Effective December 2026 • Bangladesh</Text>
        </View>

        <SegmentedButtons
          value={tab}
          onValueChange={(v) => setTab(v === 'privacy' ? 'privacy' : 'terms')}
          buttons={[
            { value: 'terms', label: 'Terms of Service' },
            { value: 'privacy', label: 'Privacy Policy' },
          ]}
        />

        <View style={styles.card}>
          {sections.map((sec, idx) => (
            <View
              key={sec.title}
              style={[styles.sectionBlock, idx > 0 && styles.sectionBorder]}
            >
              <Text style={styles.sectionTitle}>{sec.title}</Text>
              <Text style={styles.sectionBody}>{sec.body}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footerCard}>
          <Text style={styles.footerText}>
            Questions about your data or legal terms? Reach our privacy desk anytime.
          </Text>
          <Button
            mode="outlined"
            icon="email-outline"
            onPress={() => void Linking.openURL('mailto:support@az-ecommerce.com')}
            contentStyle={styles.btnContent}
            style={styles.btn}
          >
            support@az-ecommerce.com
          </Button>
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
  metaBanner: {
    backgroundColor: azColors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  metaTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: azColors.navy,
  },
  metaSub: {
    fontSize: 12.5,
    color: azColors.muted,
    marginTop: 2,
  },
  card: {
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: azColors.border,
  },
  sectionBlock: {
    paddingVertical: spacing.sm + 2,
  },
  sectionBorder: {
    borderTopWidth: 1,
    borderTopColor: azColors.border,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: azColors.navy,
  },
  sectionBody: {
    fontSize: 13.5,
    lineHeight: 21,
    color: '#475569',
    marginTop: 6,
  },
  footerCard: {
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: azColors.border,
    gap: spacing.sm,
  },
  footerText: {
    fontSize: 13,
    lineHeight: 19,
    color: azColors.muted,
  },
  btn: {
    borderRadius: radius.md,
  },
  btnContent: {
    minHeight: 44,
  },
});
