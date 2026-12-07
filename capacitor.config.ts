import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.samncg.xmux',
  appName: 'XMUX',
  webDir: 'dist',
  android: {
    // The 3D map needs a fresh WebView; older ones fall back to a plain page.
    minWebViewVersion: 90,
  },
  plugins: {
    SystemBars: {
      // Edge-to-edge: the map runs under the status and navigation bars, and the
      // app pads its chrome with the --safe-area-inset-* variables this injects.
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
    },
    SplashScreen: {
      launchShowDuration: 3000,
      launchAutoHide: true,
      launchFadeOutDuration: 250,
      backgroundColor: '#ffffff',
      showSpinner: false,
      androidScaleType: 'CENTER_INSIDE',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_xmux',
      iconColor: '#b4532f',
    },
  },
};

export default config;
