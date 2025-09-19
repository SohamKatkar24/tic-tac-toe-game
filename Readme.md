# Tic Tac Toe Game

A modern, full-stack Tic Tac Toe game built with React.js and PostgreSQL, featuring game persistence, statistics tracking, and a clean user interface.

## Features

### Core Features
- **Interactive Tic Tac Toe gameplay** with X and O players
- **Game state persistence** - games are saved to PostgreSQL database
- **Win detection** for rows, columns, and diagonals
- **Draw detection** when the board is full
- **Game history** - view and replay previous games
- **Player statistics** - track wins, losses, and draws

### Additional Features
- **Game resumption** - continue interrupted games
- **Move history** - see the sequence of moves in each game
- **Responsive design** - works on desktop and mobile
- **Clean UI** with smooth animations and hover effects
- **Game reset** functionality
- **Player name customization**

## Tech Stack

- **Frontend**: React.js with Hooks (useState, useEffect)
- **Styling**: Tailwind CSS
- **Backend**: Node.js with Express
- **Database**: PostgreSQL
- **HTTP Client**: Axios for API calls

## Database Structure

### Tables

#### `games`
```sql
CREATE TABLE games (
    id SERIAL PRIMARY KEY,
    player1_name VARCHAR(100) DEFAULT 'Player X',
    player2_name VARCHAR(100) DEFAULT 'Player O',
    current_player CHAR(1) DEFAULT 'X',
    board TEXT DEFAULT '["","","","","","","","",""]',
    status VARCHAR(20) DEFAULT 'active', -- 'active', 'won', 'draw'
    winner CHAR(1) NULL, -- 'X', 'O', or NULL
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### `moves`
```sql
CREATE TABLE moves (
    id SERIAL PRIMARY KEY,
    game_id INTEGER REFERENCES games(id) ON DELETE CASCADE,
    player CHAR(1) NOT NULL,
    position INTEGER NOT NULL, -- 0-8 for board positions
    move_number INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### `player_stats`
```sql
CREATE TABLE player_stats (
    id SERIAL PRIMARY KEY,
    player_name VARCHAR(100) UNIQUE NOT NULL,
    games_played INTEGER DEFAULT 0,
    wins INTEGER DEFAULT 0,
    losses INTEGER DEFAULT 0,
    draws INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## CRUD Operations

### Games
- **CREATE**: Start new game with initial board state
- **READ**: Fetch current game state, game history, specific game by ID
- **UPDATE**: Update board state, current player, game status after each move
- **DELETE**: Remove completed games (optional cleanup)

### Moves
- **CREATE**: Record each move made by players
- **READ**: Fetch move history for game replay functionality

### Player Stats
- **CREATE**: Initialize stats for new players
- **READ**: Fetch player statistics for leaderboard
- **UPDATE**: Increment wins/losses/draws after game completion

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn package manager

### Database Setup

1. **Install PostgreSQL** and create a database:
```bash
createdb tic_tac_toe_db
```

2. **Set environment variables** in `.env` file:
```
DATABASE_URL=postgresql://username:password@localhost:5432/tic_tac_toe_db
PORT=5000
```

3. **Run database migrations** (tables will be created automatically when the server starts):

### Backend Setup

1. **Navigate to backend directory**:
```bash
cd backend
```

2. **Install dependencies**:
```bash
npm install express pg cors dotenv
```

3. **Start the server**:
```bash
npm start
```

The backend will run on `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory**:
```bash
cd frontend
```

2. **Install dependencies**:
```bash
npm install react react-dom axios tailwindcss
```

3. **Start the development server**:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## Project Structure

```
tic-tac-toe-game/
├── backend/
│   ├── server.js          # Express server and API routes
│   ├── database.js        # PostgreSQL connection and queries
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Game.js    # Main game component
│   │   │   ├── Board.js   # Game board component
│   │   │   ├── Square.js  # Individual square component
│   │   │   └── Stats.js   # Statistics component
│   │   ├── App.js         # Root component
│   │   └── index.js       # Entry point
│   ├── package.json
│   └── tailwind.config.js
└── README.md
```

## API Endpoints

### Games
- `POST /api/games` - Create new game
- `GET /api/games/:id` - Get specific game
- `PUT /api/games/:id/move` - Make a move
- `GET /api/games/history` - Get game history

### Statistics
- `GET /api/stats` - Get all player statistics
- `GET /api/stats/:playerName` - Get specific player stats

## Design Choices & Assumptions

### Database Design
- **Game state persistence**: Each game is stored with complete board state as JSON string for easy serialization/deserialization
- **Move tracking**: Separate moves table allows for detailed game replay and analysis
- **Player statistics**: Aggregated stats table for quick leaderboard queries

### Game Logic
- **Board representation**: 3x3 grid stored as array of 9 elements (0-8 positions)
- **Win conditions**: Check all possible winning combinations (rows, columns, diagonals)
- **Player turns**: Alternate between X and O, with X always starting first
- **Game states**: Active, Won, or Draw status tracking

### UI/UX Choices
- **Responsive grid**: CSS Grid for perfect 3x3 layout that scales
- **Visual feedback**: Hover effects and smooth transitions
- **Game status**: Clear indicators for current player, winner, or draw
- **Accessibility**: Proper button labels and keyboard navigation

### Error Handling
- **Database errors**: Graceful fallback with user-friendly messages
- **Invalid moves**: Prevent clicks on occupied squares
- **Network issues**: Loading states and retry mechanisms

## Future Enhancements

- **Multiplayer support**: Real-time games with WebSocket integration
- **AI opponent**: Computer player with different difficulty levels
- **Tournament mode**: Bracket-style competitions
- **Game themes**: Customizable board and piece designs
- **Sound effects**: Audio feedback for moves and wins
- **Game export**: Download game history as JSON/CSV

## Development Notes

- **State management**: Uses React hooks for local state, with API calls for persistence
- **Error boundaries**: Implemented for graceful error handling
- **Code organization**: Modular components with clear separation of concerns
- **Performance**: Optimized re-renders with proper dependency arrays
- **Testing**: Unit tests for game logic and components (to be implemented)

## Running Tests

```bash
# Frontend tests
cd frontend && npm test

# Backend tests  
cd backend && npm test
```

## Deployment Considerations

While hosting is not required, the application is designed to be easily deployable to:
- **Frontend**: Vercel, Netlify, or static hosting
- **Backend**: Heroku, Railway, or containerized deployment
- **Database**: Heroku Postgres, AWS RDS, or managed PostgreSQL service