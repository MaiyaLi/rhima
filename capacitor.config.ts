export interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  bundledWebRuntime?: boolean;
  server?: {
    androidScheme?: string;
    cleartext?: boolean;
    url?: string;
  };
  android?: {
    backgroundColor?: string;
    allowMixedContent?: boolean;
    captureInput?: boolean;
    webContentsDebuggingEnabled?: boolean;
  };
  plugins?: Record<string, any>;
}

const config: CapacitorConfig = {
  appId: 'com.rhima.personalrecordkeeping',
  appName: 'Rhima',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: false
  },
  android: {
    backgroundColor: '#F5F4EC',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_rhima',
      iconColor: '#456B57',
      sound: 'beep.wav'
    },
    Camera: {
      presentationStyle: 'fullscreen'
    }
  }
};

export default config;
