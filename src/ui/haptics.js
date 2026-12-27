import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';
const nat = Capacitor.isNativePlatform(); let last = 0; export const H = { on: true };
export function haptic(k) { if (!nat || !H.on) return; const n = performance.now(); if (n - last < 40) return; last = n; try { if (k === 'success') Haptics.notification({ type: NotificationType.Success }); else Haptics.impact({ style: { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy }[k] }); } catch (e) { } }
