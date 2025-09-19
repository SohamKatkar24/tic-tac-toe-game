const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/tic_tac_toe_db',
});

// Initialize database tables
const initDB = async () => {
  try {
    // Create games table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS games (
        id SERIAL PRIMARY KEY,
        player1_name VARCHAR(100) DEFAULT 'Player X',
        player2_name VARCHAR(100) DEFAULT 'Player O',
        current_player CHAR(1) DEFAULT 'X',
        board TEXT DEFAULT '["","","","","","","","",""]',
        status VARCHAR(20) DEFAULT 'active',
        winner CHAR(1) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create moves table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS moves (
        id SERIAL PRIMARY KEY,
        game_id INTEGER REFERENCES games(id) ON DELETE CASCADE,
        player CHAR(1) NOT NULL,
        position INTEGER NOT NULL,
        move_number INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create player_stats table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS player_stats (
        id SERIAL PRIMARY KEY,
        player_name VARCHAR(100) UNIQUE NOT NULL,
        games_played INTEGER DEFAULT 0,
        wins INTEGER DEFAULT 0,
        losses INTEGER DEFAULT 0,
        draws INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
};

// Helper function to check for winner
const checkWinner = (board) => {
  const winningCombinations = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6] // Diagonals
  ];

  for (const [a, b, c] of winningCombinations) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }

  return null;
};

// Helper function to check if board is full
const isBoardFull = (board) => {
  return board.every(square => square !== '');
};

// Helper function to update player stats
const updatePlayerStats = async (player1Name, player2Name, winner) => {
  try {
    // Ensure players exist in stats table
    await pool.query(`
      INSERT INTO player_stats (player_name, games_played)
      VALUES ($1, 0), ($2, 0)
      ON CONFLICT (player_name) DO NOTHING
    `, [player1Name, player2Name]);

    if (winner === 'draw') {
      // Update draws for both players
      await pool.query(`
        UPDATE player_stats 
        SET games_played = games_played + 1, draws = draws + 1, updated_at = CURRENT_TIMESTAMP
        WHERE player_name IN ($1, $2)
      `, [player1Name, player2Name]);
    } else {
      const winnerName = winner === 'X' ? player1Name : player2Name;
      const loserName = winner === 'X' ? player2Name : player1Name;

      // Update winner stats
      await pool.query(`
        UPDATE player_stats 
        SET games_played = games_played + 1, wins = wins + 1, updated_at = CURRENT_TIMESTAMP
        WHERE player_name = $1
      `, [winnerName]);

      // Update loser stats
      await pool.query(`
        UPDATE player_stats 
        SET games_played = games_played + 1, losses = losses + 1, updated_at = CURRENT_TIMESTAMP
        WHERE player_name = $1
      `, [loserName]);
    }
  } catch (error) {
    console.error('Error updating player stats:', error);
  }
};

// API Routes

// Create new game
app.post('/api/games', async (req, res) => {
  try {
    const { player1Name = 'Player X', player2Name = 'Player O' } = req.body;
    
    const result = await pool.query(`
      INSERT INTO games (player1_name, player2_name)
      VALUES ($1, $2)
      RETURNING *
    `, [player1Name, player2Name]);

    const game = result.rows[0];
    game.board = JSON.parse(game.board);

    res.status(201).json({ game });
  } catch (error) {
    console.error('Error creating game:', error);
    res.status(500).json({ error: 'Failed to create game' });
  }
});

// Get specific game
app.get('/api/games/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const gameResult = await pool.query('SELECT * FROM games WHERE id = $1', [id]);
    
    if (gameResult.rows.length === 0) {
      return res.status(404).json({ error: 'Game not found' });
    }

    const game = gameResult.rows[0];
    game.board = JSON.parse(game.board);

    // Get moves for this game
    const movesResult = await pool.query(
      'SELECT * FROM moves WHERE game_id = $1 ORDER BY move_number',
      [id]
    );

    res.json({ game, moves: movesResult.rows });
  } catch (error) {
    console.error('Error fetching game:', error);
    res.status(500).json({ error: 'Failed to fetch game' });
  }
});

// Make a move
app.put('/api/games/:id/move', async (req, res) => {
  try {
    const { id } = req.params;
    const { position } = req.body;

    // Get current game state
    const gameResult = await pool.query('SELECT * FROM games WHERE id = $1', [id]);
    
    if (gameResult.rows.length === 0) {
      return res.status(404).json({ error: 'Game not found' });
    }

    const game = gameResult.rows[0];
    
    if (game.status !== 'active') {
      return res.status(400).json({ error: 'Game is not active' });
    }

    const board = JSON.parse(game.board);
    
    if (board[position] !== '') {
      return res.status(400).json({ error: 'Position already occupied' });
    }

    // Make the move
    board[position] = game.current_player;
    
    // Check for winner
    const winner = checkWinner(board);
    let status = 'active';
    let gameWinner = null;
    
    if (winner) {
      status = 'won';
      gameWinner = winner;
    } else if (isBoardFull(board)) {
      status = 'draw';
      gameWinner = 'draw';
    }

    // Get move number
    const moveCountResult = await pool.query(
      'SELECT COUNT(*) FROM moves WHERE game_id = $1',
      [id]
    );
    const moveNumber = parseInt(moveCountResult.rows[0].count) + 1;

    // Record the move
    await pool.query(`
      INSERT INTO moves (game_id, player, position, move_number)
      VALUES ($1, $2, $3, $4)
    `, [id, game.current_player, position, moveNumber]);

    // Update game state
    const nextPlayer = game.current_player === 'X' ? 'O' : 'X';
    await pool.query(`
      UPDATE games 
      SET board = $1, current_player = $2, status = $3, winner = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
    `, [JSON.stringify(board), nextPlayer, status, gameWinner, id]);

    // Update player stats if game is finished
    if (status !== 'active') {
      await updatePlayerStats(game.player1_name, game.player2_name, gameWinner);
    }

    // Get updated game
    const updatedGameResult = await pool.query('SELECT * FROM games WHERE id = $1', [id]);
    const updatedGame = updatedGameResult.rows[0];
    updatedGame.board = JSON.parse(updatedGame.board);

    res.json({ game: updatedGame });
  } catch (error) {
    console.error('Error making move:', error);
    res.status(500).json({ error: 'Failed to make move' });
  }
});

// Get game history
app.get('/api/games/history', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, player1_name, player2_name, status, winner, created_at, updated_at
      FROM games 
      ORDER BY updated_at DESC 
      LIMIT 20
    `);

    res.json({ games: result.rows });
  } catch (error) {
    console.error('Error fetching game history:', error);
    res.status(500).json({ error: 'Failed to fetch game history' });
  }
});

// Get player statistics
app.get('/api/stats', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM player_stats 
      ORDER BY wins DESC, games_played DESC
    `);

    res.json({ stats: result.rows });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Get specific player statistics
app.get('/api/stats/:playerName', async (req, res) => {
  try {
    const { playerName } = req.params;
    
    const result = await pool.query(
      'SELECT * FROM player_stats WHERE player_name = $1',
      [playerName]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Player not found' });
    }

    res.json({ stats: result.rows[0] });
  } catch (error) {
    console.error('Error fetching player stats:', error);
    res.status(500).json({ error: 'Failed to fetch player statistics' });
  }
});

// Reset game (for development/testing)
app.put('/api/games/:id/reset', async (req, res) => {
  try {
    const { id } = req.params;
    
    await pool.query(`
      UPDATE games 
      SET board = '["","","","","","","","",""]', 
          current_player = 'X', 
          status = 'active', 
          winner = NULL, 
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [id]);

    // Clear moves for this game
    await pool.query('DELETE FROM moves WHERE game_id = $1', [id]);

    const result = await pool.query('SELECT * FROM games WHERE id = $1', [id]);
    const game = result.rows[0];
    game.board = JSON.parse(game.board);

    res.json({ game });
  } catch (error) {
    console.error('Error resetting game:', error);
    res.status(500).json({ error: 'Failed to reset game' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Tic Tac Toe API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Initialize database and start server
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});

module.exports = app;