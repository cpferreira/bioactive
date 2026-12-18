// The prototype's day change: Smart Animate, ease-in-out, 350 ms. Layers that exist on both
// days glide to their new size and position, and changed values crossfade.
import { Easing, LayoutAnimation, Platform, UIManager } from 'react-native';
import { useApp } from './store';

export const DURATION = 350;
export const EASE = Easing.bezier(0.42, 0, 0.58, 1); // Figma "ease in and out"

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

// Rows that appear, disappear or change height animate into place instead of jumping
export function smart(duration = DURATION) {
  LayoutAnimation.configureNext({
    duration,
    create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    update: { type: LayoutAnimation.Types.easeInEaseOut },
    delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
  });
}

// Changing day only crossfades the values (DaySwap, on the native thread). A layout
// animation here would run on every mounted screen at once and made day changes stutter.
export function goToDay(k: string) {
  if (k === useApp.getState().day) return;
  useApp.getState().setDay(k);
}
