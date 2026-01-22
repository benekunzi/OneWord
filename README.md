# OneWord

**OneWord** is a revolutionary speed reading mobile application that helps users read faster and retain more through **Rapid Serial Visual Presentation (RSVP)** technology. By displaying text one word at a time at a fixed focal point, OneWord eliminates eye movement latency and transforms reading into an efficient, focused experience.

Built with React Native and Expo, OneWord combines cutting-edge reading technology with social gamification to make speed reading both effective and engaging.

## ✨ Key Features

- **📖 RSVP Reading Engine**: Display text one word at a time with intelligent pause timing based on punctuation and sentence structure
- **⚡ Variable Speed Control**: Adjust reading speed from 100-2000+ WPM to match your skill level
- **🎯 Speed Challenges**: Compete with friends on weekly challenges with comprehension quizzes
- **📱 PDF Support**: Import and read PDF documents with full outline and pagination support
- **🏆 Leaderboards**: Track your speed and accuracy against friends
- **🎨 Beautiful UI**: Clean, distraction-free interface with smooth animations
- **🌐 Cross-Platform**: Works on iOS, Android, and web

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm or yarn
- Expo CLI
- For iOS: Xcode and CocoaPods
- For Android: Android Studio and Java JDK
- Firebase account (for authentication and database)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/benekunzi/OneWord.git
   cd OneWord
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Firebase**
   
   Create a Firebase project and add your configuration files:
   - Place `google-services.json` in the root directory for Android
   - Place `GoogleService-Info.plist` in the root directory for iOS
   
   Update `src/firebase/firebase.ts` with your Firebase configuration.

4. **Install iOS dependencies** (macOS only)
   ```bash
   cd ios && pod install && cd ..
   ```

### Running the App

Start the development server:
```bash
npm start
```

Run on specific platforms:
```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

## 📱 Usage

### Basic Reading

1. **Import Text**: Paste text directly or import a PDF document
2. **Adjust Speed**: Set your target WPM (Words Per Minute)
3. **Start Reading**: Text appears one word at a time at your chosen speed
4. **Fine-tune**: Adjust punctuation and paragraph pause multipliers for natural pacing

### Speed Challenges

1. **Join a Challenge**: Navigate to the Challenges tab
2. **Select Target Speed**: Choose your WPM (higher speed = higher score multiplier)
3. **Read the Text**: Focus as words flash at your selected speed
4. **Take the Quiz**: Answer comprehension questions to validate your score
5. **Compare**: See how you rank against friends on the leaderboard

### Example: Using the RSVP Engine

```typescript
import { tokenizeText, calculateDelay, DEFAULT_WPM, DEFAULT_PAUSES } from './src/engine/rsvpEngine';

const text = "Your text here...";
const tokens = tokenizeText(text);

tokens.forEach((token, index) => {
  const delay = calculateDelay(token, DEFAULT_WPM, DEFAULT_PAUSES);
  // Display token.text for 'delay' milliseconds
});
```

## 🏗️ Project Structure

```
OneWord/
├── app/                    # Expo Router app directory
│   ├── (tabs)/            # Tab navigation screens
│   │   ├── index.tsx      # Home/Try screen
│   │   ├── challenges.tsx # Challenge screen
│   │   ├── library.tsx    # Library screen
│   │   └── settings.tsx   # Settings screen
│   ├── reader.tsx         # Main RSVP reader screen
│   ├── login.tsx          # Authentication screen
│   └── create-profile.tsx # Profile creation
├── src/
│   ├── engine/            # Core RSVP logic
│   │   ├── rsvpEngine.ts  # Text processing & timing
│   │   └── orp.ts         # Optimal Recognition Point
│   ├── components/        # Reusable UI components
│   ├── context/           # React Context providers
│   ├── hooks/             # Custom React hooks
│   ├── services/          # Firebase & API services
│   ├── store/             # State management
│   └── types/             # TypeScript type definitions
├── docs/                  # Design documentation
└── assets/                # Images and static files
```

## 🎯 How It Works

### RSVP Technology

OneWord uses Rapid Serial Visual Presentation to eliminate the inefficiencies of traditional reading:

1. **Eliminates Saccades**: No eye movement between words (your eyes stay fixed on one spot)
2. **Reduces Regression**: No going back to re-read words
3. **Optimal Recognition Point**: Each word is aligned for maximum reading efficiency
4. **Smart Pausing**: Longer pauses at punctuation and paragraph breaks maintain comprehension

### Challenge System: "The Speed Wager"

The challenge system creates high-stakes, shareable moments:

- **Single Target Text**: Everyone reads the same curated content
- **Speed Betting**: Choose your WPM before reading (higher speed = higher multiplier)
- **Comprehension Gate**: Must pass a quiz to score any points
- **Score Formula**: `Score = WPM × Accuracy`
- **Unlimited Retries**: Optimize your strategy and improve your score

## 🔧 Configuration

### Customize Reading Experience

Adjust pause multipliers in the Settings screen:

- **Punctuation Multiplier** (default: 1.6x): Extra delay after commas, periods, etc.
- **Paragraph Multiplier** (default: 2.3x): Longer pause between paragraphs
- **Sentence Start Multiplier** (default: 1.2x): Slight delay at sentence beginnings

### WPM Speed Guidelines

- **100-200 WPM**: Beginner, learning the RSVP method
- **250-350 WPM**: Average reading speed
- **400-600 WPM**: Proficient speed reader
- **700-1000+ WPM**: Advanced (comprehension check recommended)

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Commit your changes** (`git commit -m 'Add amazing feature'`)
4. **Push to the branch** (`git push origin feature/amazing-feature`)
5. **Open a Pull Request**

### Development Guidelines

- Follow the existing code style
- Write meaningful commit messages
- Add comments for complex logic
- Test on both iOS and Android when possible
- Update documentation for new features

## 📚 Documentation

- [Core Concept](docs/core_concept.md) - Vision and mechanics behind OneWord
- [Challenge System Design](docs/challenge_system_design.md) - Detailed challenge mechanics
- [Design System](docs/design_system.md) - UI/UX design guidelines

## 🐛 Support

If you encounter issues or have questions:

- **Bug Reports**: Open an issue on GitHub with detailed reproduction steps
- **Feature Requests**: Share your ideas in the Issues section
- **Questions**: Check existing issues or start a discussion

## 👨‍💻 Maintainer

**Benedict Kunzmann** ([@benekunzi](https://github.com/benekunzi))

## 📄 License

This project is private and proprietary. All rights reserved.

## 🙏 Acknowledgments

- Built with [Expo](https://expo.dev) and [React Native](https://reactnative.dev)
- PDF processing powered by [pdf.js](https://mozilla.github.io/pdf.js/)
- Firebase for authentication and real-time database
- Inspired by speed reading research and RSVP technology

---

**Transform your reading. One word at a time.** 📖⚡
