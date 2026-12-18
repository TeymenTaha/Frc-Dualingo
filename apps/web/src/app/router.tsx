import { createBrowserRouter } from 'react-router';
import { AppShell } from '../components/layout/AppShell.tsx';
import { AuthLayout } from '../features/auth/AuthLayout.tsx';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage.tsx';
import { LoginPage } from '../features/auth/LoginPage.tsx';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage.tsx';
import { RegisterPage } from '../features/auth/RegisterPage.tsx';
import { RequireAuth, RequireGuest } from '../features/auth/RouteGuards.tsx';
import { LearnPage } from '../features/learn/LearnPage.tsx';
import { OnboardingPage } from '../features/onboarding/OnboardingPage.tsx';
import { ProfilePage } from '../features/profile/ProfilePage.tsx';
import { PublicProfilePage } from '../features/profile/PublicProfilePage.tsx';
import { SettingsPage } from '../features/settings/SettingsPage.tsx';
import { DashboardPage } from '../features/dashboard/DashboardPage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';

export const router = createBrowserRouter([
  {
    element: <RequireGuest />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
          { path: 'reset-password', element: <ResetPasswordPage /> },
        ],
      },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: 'onboarding', element: <OnboardingPage /> },
      // Lessons are full screen, outside the app shell. Loaded on demand: the lesson player and
      // exercise renderers (with dnd-kit) are a separate chunk the rest of the app does not need.
      {
        path: 'lesson/:lessonSlug',
        lazy: () =>
          import('../features/lesson/LessonPlayerPage.tsx').then((module) => ({ Component: module.LessonPlayerPage })),
      },
      {
        path: 'practice',
        lazy: () =>
          import('../features/practice/PracticePage.tsx').then((module) => ({ Component: module.PracticePage })),
      },
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'learn/:trackSlug?/:pathSlug?', element: <LearnPage /> },
          {
            path: 'concepts',
            lazy: () =>
              import('../features/concepts/ConceptsPage.tsx').then((module) => ({ Component: module.ConceptsPage })),
          },
          {
            path: 'leaderboard',
            lazy: () =>
              import('../features/social/LeaderboardPage.tsx').then((module) => ({
                Component: module.LeaderboardPage,
              })),
          },
          {
            path: 'friends',
            lazy: () =>
              import('../features/social/FriendsPage.tsx').then((module) => ({ Component: module.FriendsPage })),
          },
          {
            path: 'notifications',
            lazy: () =>
              import('../features/notifications/NotificationsPage.tsx').then((module) => ({
                Component: module.NotificationsPage,
              })),
          },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'u/:username', element: <PublicProfilePage /> },
          { path: 'settings', element: <SettingsPage /> },
          {
            path: 'admin',
            lazy: () =>
              import('../features/admin/AdminLayout.tsx').then((module) => ({ Component: module.AdminLayout })),
            children: [
              {
                index: true,
                lazy: () =>
                  import('../features/admin/AdminOverviewPage.tsx').then((module) => ({
                    Component: module.AdminOverviewPage,
                  })),
              },
              {
                path: 'users',
                lazy: () =>
                  import('../features/admin/AdminUsersPage.tsx').then((module) => ({
                    Component: module.AdminUsersPage,
                  })),
              },
              {
                path: 'users/:userId',
                lazy: () =>
                  import('../features/admin/AdminUserPage.tsx').then((module) => ({ Component: module.AdminUserPage })),
              },
              {
                path: 'content',
                lazy: () =>
                  import('../features/admin/AdminContentPage.tsx').then((module) => ({
                    Component: module.AdminContentPage,
                  })),
              },
              {
                path: 'content/lessons/:slug',
                lazy: () =>
                  import('../features/admin/AdminLessonPage.tsx').then((module) => ({
                    Component: module.AdminLessonPage,
                  })),
              },
              {
                path: 'content/editor/new',
                lazy: () =>
                  import('../features/admin/editor/LessonEditorPage.tsx').then((module) => ({
                    Component: module.LessonEditorPage,
                  })),
              },
              {
                path: 'content/editor/:slug',
                lazy: () =>
                  import('../features/admin/editor/LessonEditorPage.tsx').then((module) => ({
                    Component: module.LessonEditorPage,
                  })),
              },
              {
                path: 'teams',
                lazy: () =>
                  import('../features/admin/AdminTeamsPage.tsx').then((module) => ({
                    Component: module.AdminTeamsPage,
                  })),
              },
              {
                path: 'audit',
                lazy: () =>
                  import('../features/admin/AdminAuditPage.tsx').then((module) => ({
                    Component: module.AdminAuditPage,
                  })),
              },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
