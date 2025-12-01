"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MainPane } from "@/components/layout/MainPane";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { AISettings } from "@/components/ai/AISettings";

const FONT_OPTIONS = [
  { value: "Inter", label: "Inter (Default)", variable: "--font-inter" },
  { value: "Roboto", label: "Roboto", variable: "--font-roboto" },
  { value: "Poppins", label: "Poppins", variable: "--font-poppins" },
  { value: "Lato", label: "Lato", variable: "--font-lato" },
  { value: "Open Sans", label: "Open Sans", variable: "--font-opensans" },
  { value: "Montserrat", label: "Montserrat", variable: "--font-montserrat" },
  { value: "Source Sans 3", label: "Source Sans 3", variable: "--font-sourcesans" },
  { value: "Merriweather", label: "Merriweather (Serif)", variable: "--font-merriweather" },
  { value: "Playfair Display", label: "Playfair Display (Serif)", variable: "--font-playfair" },
  { value: "JetBrains Mono", label: "JetBrains Mono (Monospace)", variable: "--font-jetbrains" },
];

const COLOR_PRESETS = [
  { name: "Default", background: "#ffffff", foreground: "#1a1a1a", secondary: "#f8f9fa" },
  { name: "Warm", background: "#fefcf7", foreground: "#2d2a1f", secondary: "#f5f1e8" },
  { name: "Cool", background: "#f7f9fc", foreground: "#1f2937", secondary: "#e8eef5" },
  { name: "Dark", background: "#1a1a1a", foreground: "#f5f5f5", secondary: "#2d2d2d" },
  { name: "Midnight", background: "#0f172a", foreground: "#e2e8f0", secondary: "#1e293b" },
  { name: "Cream", background: "#faf8f3", foreground: "#3e3a2f", secondary: "#f0ede3" },
];

interface Settings {
  font: string;
  theme: 'light' | 'dark' | 'system';
  primaryBackground: string;
  primaryForeground: string;
  secondaryBackground: string;
  darkPrimaryBackground?: string;
  darkPrimaryForeground?: string;
  darkSecondaryBackground?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    font: "Inter",
    theme: "system",
    primaryBackground: "#ffffff",
    primaryForeground: "#1a1a1a",
    secondaryBackground: "#f8f9fa",
    darkPrimaryBackground: "#1a1a1a",
    darkPrimaryForeground: "#f5f5f5",
    darkSecondaryBackground: "#2d2d2d",
  });

  const [customPrimary, setCustomPrimary] = useState("#ffffff");
  const [customForeground, setCustomForeground] = useState("#1a1a1a");
  const [customSecondary, setCustomSecondary] = useState("#f8f9fa");
  const [customDarkPrimary, setCustomDarkPrimary] = useState("#1a1a1a");
  const [customDarkForeground, setCustomDarkForeground] = useState("#f5f5f5");
  const [customDarkSecondary, setCustomDarkSecondary] = useState("#2d2d2d");

  useEffect(() => {
    // Load settings from localStorage
    const saved = localStorage.getItem("noda-settings");
    if (saved) {
      const parsed = JSON.parse(saved);
      setSettings(parsed);
      setCustomPrimary(parsed.primaryBackground);
      setCustomForeground(parsed.primaryForeground || "#1a1a1a");
      setCustomSecondary(parsed.secondaryBackground);
      setCustomDarkPrimary(parsed.darkPrimaryBackground || "#1a1a1a");
      setCustomDarkForeground(parsed.darkPrimaryForeground || "#f5f5f5");
      setCustomDarkSecondary(parsed.darkSecondaryBackground || "#2d2d2d");
      applySettings(parsed);
    }
  }, []);

  const applySettings = (newSettings: Settings) => {
    // Font changes require reload (handled in handleSave)
    // Just apply colors here
    document.documentElement.style.setProperty('--background', newSettings.primaryBackground);
    document.documentElement.style.setProperty('--secondary-bg', newSettings.secondaryBackground);
  };

  const handleSave = () => {
    // Check if font changed
    const saved = localStorage.getItem("noda-settings");
    const oldSettings = saved ? JSON.parse(saved) : null;
    const fontChanged = !oldSettings || oldSettings.font !== settings.font;

    const newSettings = { ...settings };
    localStorage.setItem("noda-settings", JSON.stringify(newSettings));
    applySettings(newSettings);

    // Dispatch custom event so SettingsProvider can update
    window.dispatchEvent(new Event("settings-changed"));

    // If font changed, reload the page to apply it
    if (fontChanged) {
      window.location.reload();
    } else {
      alert("Settings saved!");
    }
  };

  const handleReset = () => {
    const defaultSettings: Settings = {
      font: "Inter",
      theme: "system",
      primaryBackground: "#ffffff",
      primaryForeground: "#1a1a1a",
      secondaryBackground: "#f8f9fa",
      darkPrimaryBackground: "#1a1a1a",
      darkPrimaryForeground: "#f5f5f5",
      darkSecondaryBackground: "#2d2d2d",
    };
    setSettings(defaultSettings);
    setCustomPrimary(defaultSettings.primaryBackground);
    setCustomForeground(defaultSettings.primaryForeground);
    setCustomSecondary(defaultSettings.secondaryBackground);
    setCustomDarkPrimary(defaultSettings.darkPrimaryBackground);
    setCustomDarkForeground(defaultSettings.darkPrimaryForeground);
    setCustomDarkSecondary(defaultSettings.darkSecondaryBackground);
    localStorage.removeItem("noda-settings");
    applySettings(defaultSettings);

    // Dispatch custom event so SettingsProvider can update
    window.dispatchEvent(new Event("settings-changed"));

    // Reload page to apply font reset
    window.location.reload();
  };

  const handlePresetClick = (preset: typeof COLOR_PRESETS[0]) => {
    setSettings({
      ...settings,
      primaryBackground: preset.background,
      primaryForeground: preset.foreground,
      secondaryBackground: preset.secondary,
    });
    setCustomPrimary(preset.background);
    setCustomForeground(preset.foreground);
    setCustomSecondary(preset.secondary);
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <TopBar />
        <MainPane>
          <div className="space-y-6 max-w-4xl">
            <div>
              <h1 className="text-3xl font-bold mb-2">Settings</h1>
              <p className="text-muted-foreground">
                Customize your Noda OS experience
              </p>
            </div>

            <Tabs defaultValue="appearance" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="appearance">Appearance</TabsTrigger>
                <TabsTrigger value="ai">AI Features</TabsTrigger>
                <TabsTrigger value="behavior">Behavior</TabsTrigger>
                <TabsTrigger value="data">Data</TabsTrigger>
              </TabsList>

              <TabsContent value="appearance" className="space-y-6 mt-6">
                {/* Theme Mode */}
                <div className="space-y-3">
                  <Label htmlFor="theme-mode">Theme Mode</Label>
                  <Select
                    value={settings.theme}
                    onValueChange={(value: 'light' | 'dark' | 'system') => setSettings({ ...settings, theme: value })}
                  >
                    <SelectTrigger id="theme-mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="system">System (Auto)</SelectItem>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="dark">Dark</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    Choose how Noda OS appears. System mode will follow your operating system preferences.
                  </p>
                </div>

                {/* Font Selection */}
                <div className="space-y-3">
                  <Label htmlFor="font-family">Font Family</Label>
                  <Select
                    value={settings.font}
                    onValueChange={(value) => setSettings({ ...settings, font: value })}
                  >
                    <SelectTrigger id="font-family">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FONT_OPTIONS.map((font) => (
                        <SelectItem key={font.value} value={font.value}>
                          {font.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p
                    className="text-sm text-muted-foreground mt-2 p-3 rounded border bg-muted/50"
                    style={{
                      fontFamily: `var(${FONT_OPTIONS.find(f => f.value === settings.font)?.variable}), sans-serif`
                    }}
                  >
                    The quick brown fox jumps over the lazy dog 0123456789
                  </p>
                </div>

                {/* Color Presets */}
                <div className="space-y-3">
                  <Label>Color Presets</Label>
                  <div className="grid grid-cols-3 gap-3">
                    {COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        onClick={() => handlePresetClick(preset)}
                        className="p-4 border rounded-lg hover:border-primary transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex gap-1">
                            <div
                              className="w-8 h-8 rounded border"
                              style={{ backgroundColor: preset.background }}
                            />
                            <div
                              className="w-8 h-8 rounded border"
                              style={{ backgroundColor: preset.secondary }}
                            />
                          </div>
                          <span className="text-sm font-medium">{preset.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Colors */}
                <div className="space-y-4">
                  <div className="space-y-3">
                    <Label htmlFor="primary-bg">Primary Background</Label>
                    <div className="flex gap-3">
                      <Input
                        id="primary-bg"
                        type="color"
                        value={customPrimary}
                        onChange={(e) => {
                          setCustomPrimary(e.target.value);
                          setSettings({ ...settings, primaryBackground: e.target.value });
                        }}
                        className="w-20 h-10 cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={customPrimary}
                        onChange={(e) => {
                          setCustomPrimary(e.target.value);
                          setSettings({ ...settings, primaryBackground: e.target.value });
                        }}
                        className="flex-1 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="primary-fg">Primary Text Color</Label>
                    <div className="flex gap-3">
                      <Input
                        id="primary-fg"
                        type="color"
                        value={customForeground}
                        onChange={(e) => {
                          setCustomForeground(e.target.value);
                          setSettings({ ...settings, primaryForeground: e.target.value });
                        }}
                        className="w-20 h-10 cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={customForeground}
                        onChange={(e) => {
                          setCustomForeground(e.target.value);
                          setSettings({ ...settings, primaryForeground: e.target.value });
                        }}
                        className="flex-1 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="secondary-bg">Secondary Background</Label>
                    <div className="flex gap-3">
                      <Input
                        id="secondary-bg"
                        type="color"
                        value={customSecondary}
                        onChange={(e) => {
                          setCustomSecondary(e.target.value);
                          setSettings({ ...settings, secondaryBackground: e.target.value });
                        }}
                        className="w-20 h-10 cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={customSecondary}
                        onChange={(e) => {
                          setCustomSecondary(e.target.value);
                          setSettings({ ...settings, secondaryBackground: e.target.value });
                        }}
                        className="flex-1 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Dark Mode Colors */}
                <div className="space-y-4 pt-4 border-t">
                  <Label className="text-base font-semibold">Dark Mode Colors</Label>
                  <p className="text-sm text-muted-foreground -mt-2">
                    Customize colors when dark mode is active. Leave as default for auto-adjusted colors.
                  </p>

                  <div className="space-y-3">
                    <Label htmlFor="dark-primary-bg">Dark Background</Label>
                    <div className="flex gap-3">
                      <Input
                        id="dark-primary-bg"
                        type="color"
                        value={customDarkPrimary}
                        onChange={(e) => {
                          setCustomDarkPrimary(e.target.value);
                          setSettings({ ...settings, darkPrimaryBackground: e.target.value });
                        }}
                        className="w-20 h-10 cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={customDarkPrimary}
                        onChange={(e) => {
                          setCustomDarkPrimary(e.target.value);
                          setSettings({ ...settings, darkPrimaryBackground: e.target.value });
                        }}
                        className="flex-1 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="dark-primary-fg">Dark Text Color</Label>
                    <div className="flex gap-3">
                      <Input
                        id="dark-primary-fg"
                        type="color"
                        value={customDarkForeground}
                        onChange={(e) => {
                          setCustomDarkForeground(e.target.value);
                          setSettings({ ...settings, darkPrimaryForeground: e.target.value });
                        }}
                        className="w-20 h-10 cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={customDarkForeground}
                        onChange={(e) => {
                          setCustomDarkForeground(e.target.value);
                          setSettings({ ...settings, darkPrimaryForeground: e.target.value });
                        }}
                        className="flex-1 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="dark-secondary-bg">Dark Secondary Background</Label>
                    <div className="flex gap-3">
                      <Input
                        id="dark-secondary-bg"
                        type="color"
                        value={customDarkSecondary}
                        onChange={(e) => {
                          setCustomDarkSecondary(e.target.value);
                          setSettings({ ...settings, darkSecondaryBackground: e.target.value });
                        }}
                        className="w-20 h-10 cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={customDarkSecondary}
                        onChange={(e) => {
                          setCustomDarkSecondary(e.target.value);
                          setSettings({ ...settings, darkSecondaryBackground: e.target.value });
                        }}
                        className="flex-1 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Preview */}
                <div className="space-y-3">
                  <Label>Live Preview</Label>
                  <div
                    className="p-6 rounded-lg border"
                    style={{
                      backgroundColor: settings.primaryBackground,
                      color: settings.primaryForeground,
                      fontFamily: `var(${FONT_OPTIONS.find(f => f.value === settings.font)?.variable}), sans-serif`,
                    }}
                  >
                    <h2 className="text-2xl font-bold mb-2">Sample Heading</h2>
                    <p className="mb-4">This is how your content will look with the selected settings. Save to apply across the entire app.</p>
                    <div
                      className="p-4 rounded"
                      style={{ backgroundColor: settings.secondaryBackground }}
                    >
                      <p className="text-sm">Secondary background area</p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="ai" className="space-y-6 mt-6">
                <AISettings />
              </TabsContent>

              <TabsContent value="behavior" className="space-y-6 mt-6">
                <p className="text-muted-foreground">Behavior settings coming soon...</p>
              </TabsContent>

              <TabsContent value="data" className="space-y-6 mt-6">
                <p className="text-muted-foreground">Data management settings coming soon...</p>
              </TabsContent>
            </Tabs>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-6 border-t">
              <Button onClick={handleSave}>Save Settings</Button>
              <Button variant="outline" onClick={handleReset}>Reset to Defaults</Button>
            </div>
          </div>
        </MainPane>
      </div>
    </div>
  );
}
