import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { settingsControllerGetPublicSettingsExplicit } from '@repo/api-client';
import { STALE_TIMES } from '@/shared/api/query-client';
import { azColors, radius, spacing } from '@/shared/theme';

const PILLARS: Array<{
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  body: string;
}> = [
  {
    icon: 'shield-check-outline',
    title: '100% Authentic Products',
    body: 'Directly sourced from authorized brand distributors with verified serial/IMEI records.',
  },
  {
    icon: 'truck-fast-outline',
    title: '64-District Delivery',
    body: '1–2 business days inside Dhaka Metro and 3–5 business days nationwide.',
  },
  {
    icon: 'certificate-outline',
    title: 'Official Warranty Care',
    body: 'Backed by official brand warranty and our dedicated Gulshan-1 service desk.',
  },
  {
    icon: 'headset',
    title: '7-Day Local Support',
    body: 'Real product specialists available 10:00 AM – 08:00 PM every day.',
  },
];

export function AboutScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const settingsQ = useQuery({
    queryKey: ['/api/v1/settings/public'],
    queryFn: () => settingsControllerGetPublicSettingsExplicit(),
    staleTime: STALE_TIMES.TAXONOMY_AND_SETTINGS,
  });

  const raw = settingsQ.data?.data as Record<string, unknown> | undefined;
  const storeName =
    typeof raw?.store_name === 'string' && raw.store_name.trim()
      ? raw.store_name
      : 'A to Z Ecommerce';
  const legalName =
    typeof raw?.store_legal_name === 'string' && raw.store_legal_name.trim()
      ? raw.store_legal_name
      : 'A2Z Retail & Logistics Ltd.';
  const hotline =
    typeof raw?.contact_phone === 'string' && raw.contact_phone.trim()
      ? raw.contact_phone
      : '09678-123456';
  const email =
    typeof raw?.contact_email === 'string' && raw.contact_email.trim()
      ? raw.contact_email
      : 'support@az-ecommerce.com';
  const address = [raw?.store_address, raw?.store_city, raw?.store_country]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .join(', ') || 'Gulshan-1, Dhaka 1212, Bangladesh';

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View style={styles.screen} testID="info.aboutScreen">
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title={t('info.aboutUs')} titleStyle={styles.headerTitle} />
      </Appbar.Header>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Identity Card */}
        <View style={styles.heroCard}>
          <View style={styles.brandBadge}>
            <MaterialCommunityIcons name="storefront-outline" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>{storeName}</Text>
          <Text style={styles.heroSub}>{legalName}</Text>
          <Text style={styles.heroBody}>
            Bangladesh&apos;s trusted destination for genuine electronics, smartphones, laptops,
            audio gear, and everyday workspace essentials—packed with tamper-evident seals and
            backed by official warranty.
          </Text>
          <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>64</Text>
              <Text style={styles.statLabel}>Districts</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>100%</Text>
              <Text style={styles.statLabel}>Genuine</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>7 Days</Text>
              <Text style={styles.statLabel}>Support</Text>
            </View>
          </View>
        </View>

        {/* Pillars */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Why shop with us</Text>
          <View style={styles.pillarList}>
            {PILLARS.map((item) => (
              <View key={item.title} style={styles.pillarRow}>
                <View style={styles.pillarIconWrap}>
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={20}
                    color={azColors.primary}
                  />
                </View>
                <View style={styles.pillarContent}>
                  <Text style={styles.pillarTitle}>{item.title}</Text>
                  <Text style={styles.pillarBody}>{item.body}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Contact & Location */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Contact &amp; Operations</Text>

          <Pressable
            style={({ pressed }) => [styles.contactRow, pressed && styles.rowPressed]}
            onPress={() => void Linking.openURL(`tel:${hotline.replace(/[^+\d]/g, '')}`)}
            accessibilityRole="button"
            accessibilityLabel={`Call helpline ${hotline}`}
          >
            <View style={styles.contactIconWrap}>
              <MaterialCommunityIcons name="phone-outline" size={18} color={azColors.primary} />
            </View>
            <View style={styles.contactTextWrap}>
              <Text style={styles.contactLabel}>Helpline</Text>
              <Text style={styles.contactValue}>{hotline}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={azColors.muted} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.contactRow, pressed && styles.rowPressed]}
            onPress={() => void Linking.openURL(`mailto:${email}`)}
            accessibilityRole="button"
            accessibilityLabel={`Email support ${email}`}
          >
            <View style={styles.contactIconWrap}>
              <MaterialCommunityIcons name="email-outline" size={18} color={azColors.primary} />
            </View>
            <View style={styles.contactTextWrap}>
              <Text style={styles.contactLabel}>Email</Text>
              <Text style={styles.contactValue}>{email}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={azColors.muted} />
          </Pressable>

          <View style={styles.contactRow}>
            <View style={styles.contactIconWrap}>
              <MaterialCommunityIcons name="map-marker-outline" size={18} color={azColors.primary} />
            </View>
            <View style={styles.contactTextWrap}>
              <Text style={styles.contactLabel}>Dhaka Headquarters</Text>
              <Text style={styles.contactValue}>{address}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.versionText}>{`A to Z Ecommerce Mobile • Version ${appVersion}`}</Text>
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
  heroCard: {
    backgroundColor: azColors.navy,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  brandBadge: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: azColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 12.5,
    color: '#94A3B8',
    marginTop: 2,
  },
  heroBody: {
    fontSize: 14,
    lineHeight: 21,
    color: '#E2E8F0',
    marginTop: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  sectionCard: {
    backgroundColor: azColors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: azColors.border,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: azColors.navy,
    marginBottom: 4,
  },
  pillarList: {
    gap: spacing.md,
  },
  pillarRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  pillarIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: azColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarContent: {
    flex: 1,
  },
  pillarTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: azColors.navy,
  },
  pillarBody: {
    fontSize: 13,
    lineHeight: 19,
    color: azColors.muted,
    marginTop: 2,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    minHeight: 48,
  },
  rowPressed: {
    opacity: 0.7,
  },
  contactIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.sm + 2,
    backgroundColor: azColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTextWrap: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 11.5,
    color: azColors.muted,
  },
  contactValue: {
    fontSize: 14,
    fontWeight: '600',
    color: azColors.navy,
    marginTop: 1,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: azColors.muted,
    marginTop: spacing.xs,
  },
});
