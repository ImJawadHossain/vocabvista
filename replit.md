# VocabBuilder

## Overview

VocabBuilder is a comprehensive English vocabulary learning application designed specifically for Bangla speakers. The system helps learners build their English vocabulary through interactive flashcards, spaced repetition, and organized study sets. Users can study words in manageable groups of 20, track their progress, and review words at scientifically-optimized intervals to improve retention.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client is built with React and TypeScript using Vite as the build tool. The frontend follows a component-based architecture with:
- **Router**: Uses Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management and caching
- **UI Framework**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **Authentication**: Session-based authentication integrated with Replit Auth
- **Form Handling**: React Hook Form with Zod validation for type-safe form management

Key architectural decisions:
- Component isolation with clear separation of concerns
- Centralized API request handling through a custom query client
- Responsive design with mobile-first approach using Tailwind CSS
- Accessibility-first UI components from Radix UI

### Backend Architecture
The server is built with Express.js and TypeScript, following a RESTful API design:
- **Database Layer**: Drizzle ORM with PostgreSQL for type-safe database operations
- **Authentication**: Replit OpenID Connect integration with session storage
- **File Upload**: Multer middleware for CSV/Excel vocabulary bulk uploads
- **Database Connection**: Neon serverless PostgreSQL with connection pooling

The backend uses a storage abstraction layer that provides a clean interface for all data operations, making it easier to test and maintain.

### Data Storage Architecture
**Database Schema Design**:
- **Users**: Store user profiles with Replit Auth integration
- **Vocabulary Groups**: Organize words into categories (Admission Words, Spoken English, etc.)
- **Vocabulary Words**: Individual words with English, Bangla, definitions, and set assignments
- **User Progress**: Track learning state, review intervals, and statistics per user
- **Sessions**: Secure session storage for authentication state

**Spaced Repetition System**: Implements scientifically-based review intervals (1, 3, 7, 14, 30, 90, 180, 365 days) to optimize long-term retention.

### Key Features Implementation
- **Automatic Set Generation**: Words are automatically divided into sets of 20 when uploaded
- **Interactive Flashcards**: Front shows English word, back shows Bangla meaning and definition
- **Audio Pronunciation**: Uses Web Speech API for word pronunciation
- **Progress Tracking**: Comprehensive statistics on learned words, review performance, and streaks
- **Admin Panel**: Bulk upload functionality for vocabulary management

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React 18 with TypeScript, React Query for state management
- **Express.js**: Node.js web framework for API development
- **Drizzle ORM**: Type-safe database operations with PostgreSQL

### UI and Styling
- **Shadcn/ui**: Component library built on Radix UI primitives
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Radix UI**: Accessible, unstyled UI primitives for complex components

### Database and Authentication
- **Neon Database**: Serverless PostgreSQL database service
- **Replit Auth**: OpenID Connect authentication system
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### Development and Build Tools
- **Vite**: Frontend build tool and development server
- **TypeScript**: Static type checking for both client and server
- **Zod**: Runtime type validation and schema definition

### File Processing
- **Multer**: Multipart form data handling for file uploads
- **csv-parser**: CSV file parsing for bulk vocabulary import

### Utility Libraries
- **date-fns**: Date manipulation and formatting
- **clsx**: Conditional CSS class composition
- **wouter**: Lightweight client-side routing