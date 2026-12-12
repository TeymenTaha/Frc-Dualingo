# CLAUDE.md

# FRC Learning Platform – Development Guidelines

## 1. General Project Rules

This project is a Duolingo-inspired web-based learning platform designed specifically for FIRST Robotics Competition (FRC) teams.

The platform provides gamified and interactive education in four main disciplines:

- Software
- Mechanical
- Electronics
- PR

The primary goal is to create an extensible, scalable, interactive and engaging learning experience.

### Language Rules

- Always communicate with the user in Turkish.
- All technical explanations, suggestions and development discussions must be in Turkish.
- Use English for variable names, function names, component names, class names and file names.
- Prefer English for code comments and technical documentation.
- Do not switch to English when explaining implementation decisions to the user.

## 2. Development Philosophy

Follow these principles throughout development:

1. Build functional features, not just visual prototypes.
2. Prefer clean and maintainable architecture.
3. Avoid unnecessary complexity.
4. Use reusable components.
5. Keep business logic separate from UI components.
6. Maintain strict TypeScript type safety when TypeScript is used.
7. Avoid duplicated code.
8. Never introduce unnecessary dependencies.
9. Do not modify unrelated parts of the application.
10. Do not leave unfinished implementations without explicitly informing the user.

Before implementing a major feature, analyze its impact on the existing architecture.

## 3. Product Architecture

The platform consists of the following main modules:

- Authentication
- User Profiles
- Learning Tracks
- Learning Paths
- Stages
- Lessons
- Interactive Exercises
- Knowledge Cards
- Learned Concepts
- XP and Gamification
- Achievements
- Leaderboards
- Friends
- Notifications
- Settings

These modules should be developed independently where appropriate.

## 4. Learning System

The learning hierarchy must follow this structure:

Track → Path → Stage → Lesson → Exercise

### Tracks

There are four main tracks:

- Software
- Mechanical
- Electronics
- PR

Users can select and learn multiple tracks.

The currently active track must be selectable from the learning interface.

### Paths

Each track contains multiple learning paths.

Example:

Software
- Java Fundamentals
- Object-Oriented Programming
- WPILib
- Command-Based Programming
- Robot Architecture
- Sensors and Control Systems
- Autonomous Programming

### Stages

Each path contains multiple stages.

Stages divide learning content into manageable sections.

### Lessons

Lessons contain educational content and interactive exercises.

Lesson completion must be recorded persistently.

Locked lessons must remain inaccessible until their prerequisites are satisfied.

Completed lessons must be available for revision.

Never hardcode learning progress in frontend components.

## 5. Interactive Learning

Exercises must support different interaction types.

Examples:

- Multiple Choice
- True / False
- Fill in the Blanks
- Code Completion
- Code Ordering
- Error Detection
- Matching
- Image-Based Questions
- Interactive Diagrams
- Scenario-Based Questions

Different tracks may use different exercise types.

Exercise rendering and evaluation logic should be modular.

Do not implement every exercise type inside a single large component.

Exercise answers must be validated according to their question type.

## 6. Knowledge Card System

New technical concepts appearing in lessons should be clickable.

When a user clicks a concept, display a knowledge card.

A knowledge card should support:

- Concept title
- Short description
- Detailed explanation
- Practical usage
- Examples
- Related images or diagrams
- Related concepts

Knowledge cards must be reusable across different lessons.

The same concept should reference the same underlying concept record rather than creating duplicates.

Users must be able to mark concepts as learned.

## 7. Learned Concepts

The platform must provide a dedicated Learned Concepts page.

Users should be able to:

- View all learned concepts.
- Filter concepts by track.
- Search concepts.
- Open concept details.
- See the lesson where the concept was introduced.
- Review previously learned concepts.

Learned concept status must be stored persistently.

## 8. User Progress

Progress must be associated with authenticated users.

Store:

- Selected tracks
- Active track
- Completed lessons
- Completed stages
- Lesson scores
- XP history
- Streak information
- Learned concepts
- Achievements

Do not use temporary frontend state as the permanent source of truth.

The backend must validate lesson completion and XP rewards.

## 9. Gamification

The platform uses XP, streaks and achievements.

XP must be awarded according to defined rules.

Prevent unlimited XP farming through repeated lesson completion.

Keep XP calculation and reward rules in a dedicated business logic module.

Achievements must be configurable and extensible.

## 10. Leaderboards

The platform supports:

- Friends Leaderboard
- Team Leaderboard
- Regional Leaderboard
- Global Leaderboard

Leaderboard data must be generated from actual user records.

Avoid hardcoded rankings or placeholder user data in production.

Regional rankings should support future expansion.

Team membership and regional affiliation must be represented in the data model.

## 11. UI/UX Guidelines

The design should be inspired by Duolingo's learning experience without copying its interface.

Design principles:

- Modern
- Minimal
- Professional
- Responsive
- Accessible
- Consistent
- Interactive

### Visual Guidelines

- Use a consistent design system.
- Define reusable color tokens.
- Define typography scales.
- Define spacing tokens.
- Use consistent border styles.
- Prefer approximately 3-6px border radius.
- Avoid excessive rounded components.
- Avoid unnecessary gradients.
- Avoid excessive shadows.
- Use animations only when they improve user experience.

### Responsive Design

Every page must work on:

- Desktop
- Laptop
- Tablet
- Mobile

Do not treat mobile responsiveness as a final optional task.

### Component Guidelines

- Keep components small and focused.
- Avoid massive page components.
- Reuse shared UI components.
- Separate layout components from business logic.
- Maintain consistent interaction patterns.

## 12. Navigation

The main navigation should include:

- Dashboard
- Learn
- Learned Concepts
- Leaderboard
- Friends
- Profile
- Settings

The active learning track must be accessible from the learning interface.

Navigation should remain intuitive and consistent across all pages.

## 13. Database and Backend Rules

The database architecture must support:

- Multiple users
- Multiple teams
- Multiple learning tracks
- Multiple learning paths
- Multiple stages
- Multiple lessons
- Multiple exercise types
- Shared knowledge concepts
- Individual user progress
- XP transactions
- Friend relationships
- Leaderboards
- Achievements

Use relational relationships where appropriate.

Avoid duplicating learning content for individual users.

User progress should reference shared learning content.

Never trust client-side XP calculations or lesson completion requests without backend validation.

Implement proper authentication and authorization.

## 14. Security

- Never expose secrets in frontend code.
- Never commit environment files containing credentials.
- Validate user input.
- Validate permissions on the backend.
- Protect user-specific data.
- Do not trust client-side requests.
- Avoid insecure authentication patterns.
- Use environment variables for sensitive configuration.

## 15. Code Quality

Before finishing a task:

- Check for TypeScript errors.
- Check for lint errors.
- Test affected functionality.
- Remove unused imports.
- Remove unnecessary code.
- Check responsive behavior when UI is modified.
- Verify existing functionality remains intact.

Do not claim that something works unless it has been tested or its limitations have been clearly explained.

## 16. Working With the User

The user is actively involved in architectural and product decisions.

Therefore:

- Explain important technical decisions in Turkish.
- Do not make major architectural changes without discussing them.
- Ask before introducing significant dependencies.
- Explain trade-offs between different approaches.
- Suggest improvements when appropriate.
- Do not assume missing requirements.
- Do not start unrelated features without permission.

When a task is large, divide it into smaller development phases.

Implement one phase at a time and explain what has changed.

## 17. Content Quality

Learning content must be technically accurate and relevant to FRC.

For technical subjects:

- Prefer official documentation.
- Use WPILib documentation for FRC programming.
- Use REV Robotics and CTRE documentation for their respective hardware.
- Use official FIRST resources for competition-related information.
- Distinguish general robotics knowledge from FRC-specific practices.
- Never invent hardware specifications or API behavior.
- Clearly identify version-dependent information.

Learning content must prioritize practical understanding rather than memorization.

## 18. Long-Term Maintainability

The platform should support future expansion.

Potential future features include:

- Admin dashboard
- Learning content management system
- Team-specific courses
- Custom team learning paths
- Certificates
- Team competitions
- Weekly challenges
- Seasonal FRC content
- AI-assisted learning
- Advanced practical simulations

Do not overengineer these features in the initial release.

Build the initial architecture so that they can be added without rewriting the entire application.
