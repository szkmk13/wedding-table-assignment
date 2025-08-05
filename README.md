# Wedding Table Assignment App

A comprehensive wedding table assignment application built with Next.js, Supabase, and React Query. This app allows wedding planners and couples to manage seating arrangements with visual table layouts, drag-and-drop functionality, and precise seat assignments.

## Features

- **Authentication & Authorization**: Secure login with admin role management
- **Visual Table Management**: Create round and rectangular tables with custom names
- **Presidential Table**: Special VIP table for the bride, groom, and important guests
- **Drag-and-Drop Seating**: Intuitive guest assignment with visual feedback
- **Precise Seat Positioning**: Assign guests to specific numbered seats
- **Guest Management**: Upload guest lists via CSV or add manually
- **Real-time Updates**: Automatic query invalidation for live data synchronization
- **Custom Table Names**: Name tables like "BRIDE AND GROOM", "Family Table", etc.

## Getting Started

### Prerequisites

- Node.js 18+ 
- A Supabase account and project

### Installation

1. Clone the repository
2. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

3. Set up your environment variables in `.env.local`:
   \`\`\`
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   \`\`\`

4. Run the database setup scripts in your Supabase SQL editor:
   - `scripts/setup-database.sql`
   - `scripts/update-assignments-table.sql`
   - `scripts/add-table-names.sql`

5. Start the development server:
   \`\`\`bash
   npm run dev
   \`\`\`

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

1. **Sign up/Login**: Create an account or sign in
2. **Create Event**: Add a new wedding event
3. **Add Tables**: Configure round/rectangular tables with custom names
4. **Add Guests**: Upload a CSV file or manually add guests
5. **Assign Seating**: Use drag-and-drop or the assignment interface to place guests at specific seats
6. **Manage**: Edit table names, adjust capacities, and move guests as needed

## Database Schema

- `profiles`: User management and admin roles
- `events`: Wedding events
- `tables`: Table configurations with custom names and presidential status
- `guests`: Guest information with dietary restrictions
- `table_assignments`: Seat assignments linking guests to specific table seats

## Technologies Used

- **Frontend**: Next.js 14, React, TypeScript
- **Backend**: Supabase (PostgreSQL, Auth, RLS)
- **Styling**: Tailwind CSS, shadcn/ui components
- **State Management**: React Query for data fetching and caching
- **Icons**: Lucide React

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is licensed under the MIT License.
\`\`\`

Perfect! Now your wedding table assignment application is complete with:

✅ **All necessary configuration files**
✅ **Missing UI components** (Textarea, Checkbox)
✅ **Proper styling** with Tailwind CSS and custom CSS variables
✅ **TypeScript configuration**
✅ **Next.js configuration**
✅ **Complete package.json** with all dependencies
✅ **Comprehensive README** with setup instructions

The application is now ready to run! You can:

1. **Run the database scripts** in your Supabase SQL editor
2. **Install dependencies**: `npm install`
3. **Start the development server**: `npm run dev`
4. **Access the app** at `http://localhost:3000`

The app includes all the features we discussed:
- Visual round and rectangular tables with specific seat positions
- Presidential table that appears first with better spacing
- Guest names displayed on occupied seats
- Custom table naming functionality
- Drag-and-drop seating assignments
- Admin controls and authentication
- Real-time data synchronization
