import type { Metadata } from "next";
import {
  Inter,
  JetBrains_Mono,
  Roboto,
  Poppins,
  Lato,
  Open_Sans,
  Montserrat,
  Source_Sans_3,
  Merriweather,
  Playfair_Display
} from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { CommandPaletteWrapper } from "@/components/command/CommandPaletteWrapper";
import { QuickCaptureModal } from "@/components/command/QuickCaptureModal";
import { SyncProvider } from "@/components/sync/SyncProvider";
import { VoiceRecorder } from "@/components/voice/VoiceRecorder";
import { PomodoroProvider } from "@/components/pomodoro/PomodoroProvider";
import { SettingsProvider } from "@/components/settings/SettingsProvider";
import { TasksModal } from "@/components/tasks/TasksModal";
import { AIChatModal } from "@/components/ai/AIChatModal";

const inter = Inter({
  subsets: ["latin"],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: '--font-jetbrains',
  display: 'swap',
});

const roboto = Roboto({
  weight: ['300', '400', '500', '700'],
  subsets: ["latin"],
  variable: '--font-roboto',
  display: 'swap',
});

const poppins = Poppins({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ["latin"],
  variable: '--font-poppins',
  display: 'swap',
});

const lato = Lato({
  weight: ['300', '400', '700'],
  subsets: ["latin"],
  variable: '--font-lato',
  display: 'swap',
});

const openSans = Open_Sans({
  subsets: ["latin"],
  variable: '--font-opensans',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: '--font-montserrat',
  display: 'swap',
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: '--font-sourcesans',
  display: 'swap',
});

const merriweather = Merriweather({
  weight: ['300', '400', '700'],
  subsets: ["latin"],
  variable: '--font-merriweather',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Noda OS",
  description: "A calm, modular, local-first personal OS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var settings = JSON.parse(localStorage.getItem('noda-settings') || '{}');
                  var font = settings.font || 'Inter';
                  console.log('[Font Debug] Loading font from localStorage:', font);
                  document.documentElement.setAttribute('data-font', font);
                  console.log('[Font Debug] Set data-font attribute to:', document.documentElement.getAttribute('data-font'));
                } catch (e) {
                  console.error('[Font Debug] Error loading font:', e);
                  document.documentElement.setAttribute('data-font', 'Inter');
                }
              })();
            `
          }} />
        </head>
        <body className={`${inter.variable} ${jetbrainsMono.variable} ${roboto.variable} ${poppins.variable} ${lato.variable} ${openSans.variable} ${montserrat.variable} ${sourceSans.variable} ${merriweather.variable} ${playfair.variable} antialiased`}>
          <SettingsProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              disableTransitionOnChange
            >
              <SyncProvider>
                {children}
                <CommandPaletteWrapper />
                <QuickCaptureModal />
                <TasksModal />
                <AIChatModal />
                <VoiceRecorder />
                <PomodoroProvider />
              </SyncProvider>
            </ThemeProvider>
          </SettingsProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
