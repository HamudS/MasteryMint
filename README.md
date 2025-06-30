# MasteryMint - AI-Powered Learning Platform

A comprehensive learning platform that transforms documents and questions into personalized study materials including flashcards, quizzes, audio lessons, and progress tracking.

## Features

- **AI-Powered Content Generation**: Upload documents (PDF, DOCX, TXT) or ask questions to generate study materials
- **Study Modules**: Interactive learning modules with summaries, diagrams, and multimedia content
- **Flashcards**: Spaced repetition system for effective memorization
- **Quizzes**: Adaptive quizzing with instant feedback
- **Audio Lessons**: Generated audio content for auditory learners
- **Progress Tracking**: Comprehensive analytics and knowledge tracking
- **Responsive Design**: Works seamlessly on desktop and mobile devices

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Authentication, Real-time)
- **UI Components**: Custom component library with Subframe
- **Icons**: Lucide React
- **Build Tool**: Vite

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd masterymint
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Configure your Supabase credentials in `.env`:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

5. Run the database migrations:
   - Go to your Supabase dashboard
   - Navigate to the SQL Editor
   - Run the migration file from `supabase/migrations/001_initial_schema.sql`

6. Start the development server:
```bash
npm run dev
```

## Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your project URL and anon key
3. Run the database migration to set up the schema
4. Configure authentication providers if needed

## Database Schema

The application uses the following main tables:
- `profiles` - User profile information
- `study_modules` - Study content and progress
- `flashcard_decks` & `flashcards` - Flashcard system
- `quizzes` - Quiz data and results
- `audio_lessons` - Audio content and progress
- `user_progress` - Learning analytics and progress tracking

## Development

### Project Structure

```
src/
├── components/          # Reusable UI components
├── pages/              # Page components
├── hooks/              # Custom React hooks
├── contexts/           # React contexts
├── services/           # API service functions
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
└── ui/                 # UI component library
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.