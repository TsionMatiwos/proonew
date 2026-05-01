# BDU Cafe Mobile App

A React Native mobile application for BDU University students to manage their meal services.

## Features

- **Student Authentication**: Login with student credentials
- **Dashboard**: View meal status and daily statistics
- **Meal Status**: Track breakfast, lunch, and dinner consumption
- **Daily Menu**: View today's meal offerings
- **Meal History**: Access historical meal consumption data
- **Face Registration**: Register face for quick meal verification
- **Bilingual Support**: English and Amharic language support
- **Dark/Light Theme**: Toggle between themes

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npx expo start --offline
```

3. Run on device:
   - **iOS**: `npx expo start --ios`
   - **Android**: `npx expo start --android`
   - **Web**: `npx expo start --web`

## Network Issues

If you encounter network connectivity issues when starting the app:

1. Use offline mode:
```bash
npx expo start --offline
```

2. Or set environment variable:
```bash
EXPO_NO_DOTENV=1 npx expo start
```

3. Alternatively, use the web version:
```bash
npx expo start --web
```

## Project Structure

```
src/
├── components/          # Reusable UI components
├── context/           # React Context providers
├── navigation/         # Navigation configuration
├── screens/           # App screens
├── services/          # API services
└── constants/         # App constants
```

## API Configuration

The app connects to the existing backend API at:
- Development: `http://localhost:5000/api`
- Production: Update `API_BASE_URL` in `src/constants/api.js`

## Screens

1. **Login**: Student authentication
2. **Dashboard**: Main overview with meal status
3. **Meal Status**: Detailed meal tracking
4. **Menu**: Daily meal offerings
5. **History**: Historical meal data
6. **Face Register**: Face registration for verification

## Language Support

The app supports:
- English (en)
- Amharic (am)

Toggle between languages using the language switcher.

## Theme Support

Toggle between dark and light themes using the theme switcher.

## Dependencies

- React Native with Expo
- React Navigation
- AsyncStorage
- Axios for API calls
- Expo Camera for face registration
- React Native Paper for UI components

## Notes

- The app uses the same backend API as the web application
- All student-specific features from the web app are replicated
- Interface matches the web application design
- Supports offline functionality for basic features
