"use client";

import { useEffect } from "react";

interface Settings {
  font?: string; // Font name for data-font attribute
  fontFamily?: string; // Legacy support
  theme?: 'light' | 'dark' | 'system'; // Theme mode
  primaryBackground: string;
  primaryForeground: string;
  secondaryBackground: string;
  // Dark mode specific colors (optional, fallback to auto-calculated)
  darkPrimaryBackground?: string;
  darkPrimaryForeground?: string;
  darkSecondaryBackground?: string;
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Determine if dark mode should be active
    const isDarkMode = (): boolean => {
      const saved = localStorage.getItem("noda-settings");
      if (saved) {
        const settings: Settings = JSON.parse(saved);
        const theme = settings.theme || 'system';
        if (theme === 'system') {
          return window.matchMedia('(prefers-color-scheme: dark)').matches;
        }
        return theme === 'dark';
      }
      return false;
    };

    // Load and apply settings from localStorage on mount
    const loadSettings = () => {
      try {
        const saved = localStorage.getItem("noda-settings");
        if (saved) {
          const settings: Settings = JSON.parse(saved);
          const darkMode = isDarkMode();

          // Apply font via data-font attribute (read by globals.css)
          if (settings.font) {
            console.log('[SettingsProvider] Applying font:', settings.font);
            document.documentElement.setAttribute('data-font', settings.font);
            const computedFont = getComputedStyle(document.documentElement).getPropertyValue('--font-sans');
            console.log('[SettingsProvider] Computed --font-sans:', computedFont);
          }

          // Apply dark/light class
          if (darkMode) {
            document.documentElement.classList.add('dark');
            document.documentElement.classList.remove('light');
          } else {
            document.documentElement.classList.add('light');
            document.documentElement.classList.remove('dark');
          }

          // Apply colors based on theme mode
          const bgColor = darkMode && settings.darkPrimaryBackground
            ? settings.darkPrimaryBackground
            : settings.primaryBackground;
          const fgColor = darkMode && settings.darkPrimaryForeground
            ? settings.darkPrimaryForeground
            : settings.primaryForeground;
          const secondaryColor = darkMode && settings.darkSecondaryBackground
            ? settings.darkSecondaryBackground
            : settings.secondaryBackground;

          // Apply colors (convert hex to HSL for CSS variables)
          if (bgColor) {
            const primaryHSL = hexToHSL(bgColor);
            document.documentElement.style.setProperty('--background', primaryHSL);
          }

          if (fgColor) {
            const foregroundHSL = hexToHSL(fgColor);
            document.documentElement.style.setProperty('--foreground', foregroundHSL);
            // Also update card and popover foregrounds to match
            document.documentElement.style.setProperty('--card-foreground', foregroundHSL);
            document.documentElement.style.setProperty('--popover-foreground', foregroundHSL);
          }

          if (secondaryColor) {
            const secondaryHSL = hexToHSL(secondaryColor);
            document.documentElement.style.setProperty('--muted', secondaryHSL);
            document.documentElement.style.setProperty('--secondary', secondaryHSL);
          }

          // Auto-calculate border color based on background
          if (bgColor) {
            const borderHSL = hexToHSL(adjustColorForBorder(bgColor));
            document.documentElement.style.setProperty('--border', borderHSL);
            document.documentElement.style.setProperty('--input', borderHSL);
          }
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
      }
    };

    loadSettings();

    // Listen for storage changes (when settings are updated in another tab or the settings page)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "noda-settings") {
        loadSettings();
      }
    };

    window.addEventListener("storage", handleStorageChange);

    // Also listen for custom event when settings change in the same tab
    const handleSettingsChange = () => {
      loadSettings();
    };
    window.addEventListener("settings-changed", handleSettingsChange);

    // Listen for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      const saved = localStorage.getItem("noda-settings");
      if (saved) {
        const settings: Settings = JSON.parse(saved);
        if (settings.theme === 'system' || !settings.theme) {
          loadSettings(); // Reload settings when system theme changes
        }
      }
    };
    mediaQuery.addEventListener('change', handleSystemThemeChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("settings-changed", handleSettingsChange);
      mediaQuery.removeEventListener('change', handleSystemThemeChange);
    };
  }, []);

  return <>{children}</>;
}

// Helper function to adjust background color for border (darker for light themes, lighter for dark themes)
function adjustColorForBorder(hex: string): string {
  hex = hex.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Calculate luminance to determine if it's a light or dark background
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // If light background (luminance > 0.5), darken for border
  // If dark background (luminance <= 0.5), lighten for border
  const adjustment = luminance > 0.5 ? -30 : 30;

  const newR = Math.max(0, Math.min(255, r + adjustment));
  const newG = Math.max(0, Math.min(255, g + adjustment));
  const newB = Math.max(0, Math.min(255, b + adjustment));

  return '#' + [newR, newG, newB].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

// Helper function to convert hex color to HSL format for CSS variables
function hexToHSL(hex: string): string {
  // Remove # if present
  hex = hex.replace('#', '');

  // Convert hex to RGB
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  h = Math.round(h * 360);
  s = Math.round(s * 100);
  const lPercent = Math.round(l * 100);

  return `${h} ${s}% ${lPercent}%`;
}
