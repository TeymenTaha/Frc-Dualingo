/**
 * English UI dictionary. This is the reference shape: every other locale must
 * provide exactly the same keys (enforced by the `Messages` type).
 * Interpolation placeholders use `{name}` syntax.
 */
export const en = {
  app: {
    name: 'FRC Learn',
    skipToContent: 'Skip to content',
    tagline: 'Learn robotics by doing: software, mechanical, electronics and PR for FRC teams.',
  },
  common: {
    loading: 'Loading…',
    save: 'Save',
    saving: 'Saving…',
    saved: 'Saved',
    retry: 'Try again',
    back: 'Back',
    next: 'Next',
    optional: 'Optional',
  },
  nav: {
    mainLabel: 'Main navigation',
    dashboard: 'Dashboard',
    learn: 'Learn',
    concepts: 'Learned Concepts',
    conceptsShort: 'Concepts',
    leaderboard: 'Leaderboard',
    friends: 'Friends',
    profile: 'Profile',
    settings: 'Settings',
  },
  auth: {
    fields: {
      email: 'Email',
      username: 'Username',
      usernameHint: '3–20 characters: lowercase letters, numbers and underscores. This is your public name.',
      password: 'Password',
      passwordHint: 'At least 8 characters.',
    },
    login: {
      title: 'Welcome back',
      subtitle: 'Sign in to continue learning.',
      submit: 'Sign in',
      submitting: 'Signing in…',
      switchPrompt: 'New here?',
      switchLink: 'Create an account',
    },
    register: {
      title: 'Create your account',
      subtitle: 'Pick the areas you want to learn in the next step.',
      submit: 'Create account',
      submitting: 'Creating account…',
      switchPrompt: 'Already have an account?',
      switchLink: 'Sign in',
    },
    logout: 'Sign out',
  },
  onboarding: {
    title: 'Set up your learning',
    stepOf: 'Step {current} of {total}',
    finish: 'Start learning',
    finishing: 'Saving…',
    tracks: {
      title: 'What do you want to learn?',
      description: 'Choose one or more areas. You can change this later in settings.',
    },
    activeTrack: {
      title: 'Where do you want to start?',
      description: 'This track opens first on the Learn page. You can switch at any time.',
    },
    team: {
      title: 'Which FRC team are you on?',
      description: 'Enter your team number to compete on your team leaderboard. You can skip this.',
    },
    goal: {
      title: 'Pick a daily goal',
      description: 'How much XP do you want to earn each day?',
    },
  },
  tracks: {
    selectLabel: 'Learning tracks',
    activeLabel: 'Active track',
    active: 'Active',
  },
  team: {
    numberLabel: 'FRC team number',
    numberHint: 'For example 254. Leave empty if you are not on a team.',
    display: 'Team {number}',
    none: 'No team',
  },
  dailyGoal: {
    label: 'Daily goal',
    xpPerDay: '{xp} XP per day',
    level10: 'Casual',
    level20: 'Regular',
    level30: 'Serious',
    level50: 'Intense',
  },
  profile: {
    privateName: 'Only you can see your name.',
    team: 'Team',
    tracks: 'Learning tracks',
    joined: 'Joined {date}',
    notFound: 'This user does not exist.',
  },
  pages: {
    dashboard: { description: 'Your daily goal, streak, XP and where you left off.' },
    learn: { description: 'Follow your learning paths in Software, Mechanical, Electronics and PR.' },
    concepts: { description: 'Your personal technical glossary of the concepts you have learned.' },
    leaderboard: { description: 'Weekly rankings among your friends, your team and everyone.' },
    friends: { description: 'Add friends and follow their progress.' },
    profile: { description: 'Your XP, streak, achievements and track progress.' },
    settings: { description: 'Language, learning and account preferences.' },
    notFound: {
      title: 'Page not found',
      description: 'The page you are looking for does not exist.',
      backHome: 'Back to dashboard',
    },
  },
  planned: {
    notice: 'This page is planned for phase {phase} of development.',
  },
  settings: {
    language: {
      label: 'Interface language',
      hint: 'Lesson content will also be shown in this language.',
    },
    account: {
      title: 'Account',
      displayName: 'Name',
      displayNameHint: 'Optional. Only you can see it; others see your username.',
    },
    learning: {
      title: 'Learning',
    },
    team: {
      title: 'Team',
    },
    session: {
      title: 'Session',
      description: 'Sign out of FRC Learn on this device.',
    },
  },
  locales: {
    tr: 'Türkçe',
    en: 'English',
  },
  errors: {
    network: 'Cannot reach the server. Check your connection and try again.',
    loadFailed: 'Something went wrong while loading this page.',
    api: {
      VALIDATION_FAILED: 'Please check the highlighted fields.',
      UNAUTHENTICATED: 'Please sign in to continue.',
      FORBIDDEN: 'You are not allowed to do that.',
      NOT_FOUND: 'Not found.',
      EMAIL_TAKEN: 'An account with this email already exists.',
      USERNAME_TAKEN: 'This username is already taken.',
      INVALID_CREDENTIALS: 'Email or password is incorrect.',
      TOO_MANY_REQUESTS: 'Too many attempts. Please wait a few minutes and try again.',
      INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
    },
    validation: {
      EMAIL_INVALID: 'Enter a valid email address.',
      USERNAME_INVALID: 'Use 3–20 lowercase letters, numbers or underscores.',
      PASSWORD_TOO_SHORT: 'Password must be at least 8 characters.',
      PASSWORD_TOO_LONG: 'Password must be at most 128 characters.',
      REQUIRED: 'This field is required.',
      DISPLAY_NAME_TOO_LONG: 'Name must be at most 50 characters.',
      TEAM_NUMBER_INVALID: 'Enter a valid team number.',
      DAILY_GOAL_INVALID: 'Choose a daily goal.',
      LOCALE_INVALID: 'Choose a language.',
      TIMEZONE_INVALID: 'Your time zone could not be detected.',
      TRACKS_REQUIRED: 'Choose at least one track.',
      TRACKS_DUPLICATE: 'Each track can be selected once.',
      TRACK_INVALID: 'Choose a valid track.',
      ACTIVE_TRACK_NOT_SELECTED: 'The active track must be one of your selected tracks.',
      NO_CHANGES: 'There are no changes to save.',
    },
  },
} as const;
