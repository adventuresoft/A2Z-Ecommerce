import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { HomeHeroSlider } from './home-hero-slider';

jest.mock('expo-image', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Image: (props: Record<string, unknown>) =>
      React.createElement(View, { ...props, testID: 'expo-image' }),
  };
});

describe('HomeHeroSlider', () => {
  const sampleBanners = [
    {
      id: 'hero-1',
      altText: 'Hero Slide 1',
      imageUrl: '/uploads/banners/hero-1.webp',
      linkUrl: '/flash-sale',
      sortOrder: 0,
      isActive: true,
    },
  ];

  const sampleSideBanners = [
    {
      id: 'side-banner-1',
      altText: 'Flash Sale Banner',
      imageUrl: '/uploads/banners/side-1.gif',
      linkUrl: '/collections/flash-sale',
      sortOrder: 0,
      isActive: true,
    },
    {
      id: 'side-banner-2',
      altText: 'Freelance Banner',
      imageUrl: '/uploads/banners/side-banner-freelance.gif',
      linkUrl: '/hire',
      sortOrder: 1,
      isActive: true,
    },
  ];

  it('renders both side banners below the slider with explicit non-zero dimensions and handles press', async () => {
    const onNavigateLink = jest.fn();

    await render(
      <HomeHeroSlider
        banners={sampleBanners}
        sideBanners={sampleSideBanners}
        isLoading={false}
        onNavigateLink={onNavigateLink}
      />,
    );

    expect(screen.getByTestId('home.heroSlider')).toBeOnTheScreen();
    expect(screen.getByTestId('home.heroSideBanners')).toBeOnTheScreen();

    const firstSideCard = screen.getByLabelText('Flash Sale Banner');
    const secondSideCard = screen.getByLabelText('Freelance Banner');
    expect(firstSideCard).toBeOnTheScreen();
    expect(secondSideCard).toBeOnTheScreen();

    const firstStyle = StyleSheet.flatten(firstSideCard.props.style);
    const secondStyle = StyleSheet.flatten(secondSideCard.props.style);
    expect(typeof firstStyle.width).toBe('number');
    expect(firstStyle.width).toBeGreaterThan(0);
    expect(typeof firstStyle.height).toBe('number');
    expect(firstStyle.height).toBeGreaterThan(0);
    expect(secondStyle.width).toBe(firstStyle.width);
    expect(secondStyle.height).toBe(firstStyle.height);

    const images = screen.getAllByTestId('expo-image');
    const sideImages = images.slice(1);
    expect(sideImages).toHaveLength(2);
    expect(sideImages[0]?.props.source?.uri).toContain('/uploads/banners/side-1.gif');
    expect(sideImages[0]?.props.autoplay).toBe(true);
    expect(sideImages[1]?.props.source?.uri).toContain('/uploads/banners/side-banner-freelance.gif');
    expect(sideImages[1]?.props.autoplay).toBe(true);

    fireEvent.press(firstSideCard);
    expect(onNavigateLink).toHaveBeenCalledWith('/collections/flash-sale');
  });

  it('transitions from skeleton to rendered side banners once loading completes', async () => {
    const onNavigateLink = jest.fn();
    const { rerender } = await render(
      <HomeHeroSlider
        banners={[]}
        sideBanners={[]}
        isLoading
        onNavigateLink={onNavigateLink}
      />,
    );

    expect(screen.getByTestId('home.heroSliderSkeleton')).toBeOnTheScreen();

    await rerender(
      <HomeHeroSlider
        banners={sampleBanners}
        sideBanners={sampleSideBanners}
        isLoading={false}
        onNavigateLink={onNavigateLink}
      />,
    );

    expect(screen.getByTestId('home.heroSideBanners')).toBeOnTheScreen();
    expect(screen.getByLabelText('Flash Sale Banner')).toBeOnTheScreen();
    expect(screen.getByLabelText('Freelance Banner')).toBeOnTheScreen();
  });
});
