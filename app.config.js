module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    appEnvironment: process.env.EAS_BUILD_PROFILE || "development",
  },
  plugins: (config.plugins || []).map((plugin) =>
    plugin === "@sentry/react-native"
      ? [
          "@sentry/react-native/expo",
          {
            url: "https://sentry.io/",
            experimental_android: {
              enableAndroidGradlePlugin: true,
              includeProguardMapping: true,
              autoUploadProguardMapping: true,
              uploadNativeSymbols: true,
              autoUploadNativeSymbols: true,
              includeNativeSources: false,
              includeSourceContext: false,
            },
            ...(process.env.SENTRY_ORG && {
              organization: process.env.SENTRY_ORG,
            }),
            ...(process.env.SENTRY_PROJECT && {
              project: process.env.SENTRY_PROJECT,
            }),
          },
        ]
      : plugin,
  ),
});
