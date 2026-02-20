\\# SmartRepTracker - Mobile App







Cross-platform mobile app for real-time BLE communication with the \\\[TinyML Squat Counter](https://github.com/joserizoaznar04-cell/tinyml-squat-counter).







!\\\[Platform](https://img.shields.io/badge/Platform-React%20Native-61DAFB)



!\\\[Expo](https://img.shields.io/badge/Expo-SDK%2053-000020)







\\## 🎥 Demo







\\\[Watch on LinkedIn, link on the bottom!]







\\## ✨ Features







\\- \\\*\\\*Real-time BLE connection\\\*\\\* with ESP32 device



\\- \\\*\\\*Live rep counter\\\*\\\* with animation feedback



\\- \\\*\\\*Activity classification\\\*\\\* display (Idle/Squat/Walk/Noise)



\\- \\\*\\\*Vibration feedback\\\*\\\* on each detected rep



\\- \\\*\\\*Cross-platform\\\*\\\* (Android tested, iOS compatible)



\\- \\\*\\\*Adaptive UI\\\*\\\* with color-coded activity states







\\## 🛠️ Tech Stack







\\- \\\*\\\*Framework\\\*\\\*: React Native (Expo)



\\- \\\*\\\*BLE Library\\\*\\\*: react-native-ble-plx



\\- \\\*\\\*Language\\\*\\\*: TypeScript



\\- \\\*\\\*Platform\\\*\\\*: Android (iOS compatible)







\\## 🚀 Quick Start







\\### Prerequisites







\\- Node.js 18+



\\- Android device with BLE support



\\- \\\[Expo CLI](https://docs.expo.dev/get-started/installation/)







\\### Installation



```bash



git clone https://github.com/joserizoaznar04-cell/smartreptracker-app.git



cd smartreptracker-app



npm install



```







\\### Run on Android



```bash



npx expo run:android



```







For development with Metro:



```bash



\\# Terminal 1



npx expo start







\\# Terminal 2 (with USB connected)



adb reverse tcp:8081 tcp:8081



```







\\## 📡 BLE Protocol







Connects to service UUID: `12345678-1234-1234-1234-123456789abc`







Subscribes to:



\\- `...ab1` - Rep count notifications (uint8)



\\- `...ab2` - Activity class notifications (string)







\\## 🎨 UI States







| Activity | Color | Description |



|----------|-------|-------------|



| Idle | Blue | Standing still |



| Squat | Orange | Active squat detected |



| Walk | Green | Walking motion |



| Noise | Gray | Unclassified movement |







\\## 📂 Project Structure



```



App.tsx              # Main app component with BLE logic



package.json         # Dependencies



app.json            # Expo configuration



android/            # Native Android project (generated)



```







\\## 🔧 Configuration







Edit BLE UUIDs in `App.tsx` if using custom firmware:



```typescript



const SERVICE\\\_UUID = '12345678-1234-1234-1234-123456789abc';



const CHAR\\\_REP\\\_COUNT\\\_UUID = '12345678-1234-1234-1234-123456789ab1';



const CHAR\\\_ACTIVITY\\\_UUID = '12345678-1234-1234-1234-123456789ab2';



```







\\## 🐛 Troubleshooting







\\### BLE Connection Issues







1\\. Ensure ESP32 firmware is running



2\\. Check BLE permissions in Android settings



3\\. Try: Settings → Apps → SmartRepTracker → Permissions → Location (required for BLE scan)







\\### Metro Connection Issues



```bash



\\# Reset Metro bundler



adb reverse tcp:8081 tcp:8081



npx expo start --clear



```







\\## 🔗 Related Projects







\\- \\\[Firmware](https://github.com/joserizoaznar04-cell/tinyml-squat-counter) - ESP32 TinyML firmware







\\## 📝 License







MIT License







\\## 🤝 Contributing







PRs welcome! Potential improvements:



\\- \\\[ ] iOS testing and optimization



\\- \\\[ ] Historical data persistence



\\- \\\[ ] Workout session tracking



\\- \\\[ ] Multi-device support







\\## 📧 Contact







\\\[My LinkedIn](https://www.linkedin.com/in/jos%C3%A9-rizo-aznar-a57abb2a0/es/?lipi=urn%3Ali%3Apage%3Ad\\\_flagship3\\\_profile\\\_view\\\_base\\\_contact\\\_details%3B9dlTXncuTkCt6O2%2FnlrngQ%3D%3D)

