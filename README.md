# Gamified Task Management Platform

A Slack + Jira hybrid platform with gamification features. Built with React, TypeScript, Tailwind CSS, and Supabase.

## Features

### Core Features Implemented

#### Authentication
- User registration with email and password
- Secure login with bcrypt password hashing
- Session management with local storage
- Protected routes requiring authentication

#### Workspace Management
- Create multiple workspaces
- Workspace selection interface
- Workspace owner and admin roles
- Automatic default "general" channel creation

#### Team Management
- Add existing users to workspaces
- Search users by username or email
- View team member profiles with stats
- Display member roles (admin/member)

#### Task Management (Kanban Board)
- Create tasks with title, description, priority, and EXP rewards
- Three-column board view (To Do, In Progress, Completed)
- Assign tasks to team members
- Set deadlines for tasks
- Priority levels (Low, Medium, High, Critical)
- Task status transitions
- Automatic EXP calculation on completion

#### Gamification System
- EXP rewards for completing tasks
- Automatic level progression (Level = floor(sqrt(EXP/100)) + 1)
- User stats tracking (tasks completed, streaks)
- Streak system for consecutive daily activity
- Achievement system with predefined achievements
- Visual EXP progress bars

#### Leaderboard
- Workspace-wide rankings
- Sort by Total EXP
- Display user level, EXP, tasks completed, and current streak
- Top 3 special highlighting (gold, silver, bronze)
- Time period filters (Week, Month, All Time)
- Real-time rank updates

### Database Schema

All tables created with Row Level Security (RLS) enabled:

- **users** - User accounts with profile data and gamification stats
- **workspaces** - Top-level organizational units
- **workspace_members** - Links users to workspaces with roles
- **teams** - Teams within workspaces
- **team_members** - Links users to teams
- **channels** - Communication channels (public/private/shared)
- **channel_members** - Channel access control
- **messages** - Channel messages with threading support
- **direct_conversations** - DM conversation threads
- **direct_conversation_members** - DM participants
- **direct_messages** - Direct messages
- **tasks** - Task tracking with gamification
- **task_comments** - Comments on tasks
- **task_completions** - Task completion history and EXP transactions
- **user_stats** - Cached user statistics
- **reactions** - Emoji reactions
- **notifications** - User notifications
- **achievements** - Available achievements
- **user_achievements** - Earned achievements

### Placeholder Pages

These features have UI placeholders ready for implementation:
- Channels (messaging)
- Direct Messages
- Analytics Dashboard
- Settings

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase account (already configured)

### Installation

```bash
npm install
```

### Environment Variables

The project is already configured with Supabase credentials in `.env`:

```
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

## Usage

1. **Register an account** - Create a new user account with email/password
2. **Create a workspace** - Set up your first workspace
3. **Add team members** - Search and invite other registered users
4. **Create tasks** - Add tasks with EXP rewards and assign them
5. **Complete tasks** - Move tasks through the workflow and earn EXP
6. **Level up** - Watch your level increase as you gain EXP
7. **Check the leaderboard** - See how you rank against your team

## Gamification Mechanics

### EXP & Levels
- Level 1: 0-99 EXP
- Level 2: 100-399 EXP
- Level 3: 400-899 EXP
- Level 4: 900-1599 EXP
- Formula: Level = floor(sqrt(EXP/100)) + 1

### Achievements
Pre-loaded achievements include:
- First Steps (1 task) - 50 EXP bonus
- Getting Started (10 tasks) - 100 EXP bonus
- Task Master (50 tasks) - 250 EXP bonus
- Dedicated (7-day streak) - 200 EXP bonus
- Unstoppable (30-day streak) - 500 EXP bonus
- And more...

### Streaks
- Track consecutive days of task completion
- Streaks increase motivation and provide bonus EXP
- Current and longest streak displayed on leaderboard

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Routing**: React Router v7
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Custom email/password with bcrypt
- **Icons**: Lucide React
- **Build Tool**: Vite

## Security

- Row Level Security (RLS) enabled on all database tables
- Workspace-based access control
- Password hashing with bcrypt
- Protected routes requiring authentication
- Secure session management

## Future Enhancements

- Real-time messaging in channels
- Direct messaging system
- Voice/video calls with Stream SDK
- Advanced analytics dashboard
- File uploads and sharing
- Task comments and attachments
- Notification system
- Search functionality
- Mobile app
