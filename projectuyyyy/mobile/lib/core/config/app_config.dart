class AppConfig {
  static const String appName = 'AI Learning';
  static const String appVersion = '1.0.0';
  
  // API Configuration
  static const String baseUrl = 'http://localhost:3001/api';
  static const String aiServiceUrl = 'http://localhost:8000/api';
  
  // Firebase Configuration
  static const String firebaseProjectId = 'your-project-id';
  
  // App Configuration
  static const Duration animationDuration = Duration(milliseconds: 300);
  static const Duration apiTimeout = Duration(seconds: 30);
  
  // Feature Flags
  static const bool enableAttentionTracking = true;
  static const bool enableOfflineMode = true;
  static const bool enablePushNotifications = true;
  static const bool enableAnalytics = true;
  
  // UI Configuration
  static const double defaultPadding = 16.0;
  static const double defaultRadius = 12.0;
  static const double defaultElevation = 4.0;
  
  // Video Configuration
  static const Duration videoBufferDuration = Duration(seconds: 3);
  static const List<String> supportedVideoFormats = ['mp4', 'webm', 'mov'];
  
  // Quiz Configuration
  static const int maxQuizTime = 30; // minutes
  static const int minQuizTime = 5; // minutes
  static const int maxQuestionsPerQuiz = 20;
  
  // Attention Tracking Configuration
  static const double attentionThreshold = 0.7;
  static const double distractionThreshold = 0.3;
  static const int attentionWindowSize = 30; // seconds
  
  // Storage Keys
  static const String userDataKey = 'user_data';
  static const String themeKey = 'theme_mode';
  static const String languageKey = 'language';
  static const String offlineDataKey = 'offline_data';
  
  // Error Messages
  static const String networkError = 'Network connection error';
  static const String serverError = 'Server error occurred';
  static const String unknownError = 'An unknown error occurred';
  static const String authError = 'Authentication failed';
  
  // Success Messages
  static const String loginSuccess = 'Login successful';
  static const String registerSuccess = 'Registration successful';
  static const String profileUpdateSuccess = 'Profile updated successfully';
  static const String courseEnrollSuccess = 'Successfully enrolled in course';
  static const String quizSubmitSuccess = 'Quiz submitted successfully';
}
