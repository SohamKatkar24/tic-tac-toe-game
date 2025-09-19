import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Square Component
const Square = ({ value, onClick, isWinning }) => (
  <button
    className={`
      w-24 h-24 border-2 border-gray-400 text-4xl font-bold
      transition-all duration-200 hover:bg-gray-100
      ${isWinning ? 'bg-green-200' : 'bg-white'}
      ${value === 'X' ? 'text-blue-600' : 'text-red-600'}
      disabled:cursor-not-allowed
    `}
    onClick={onClick}
    disabled={value !== ''}
  >
    {value}
  </button>
);

// Board Component
const Board = ({ board, onSquareClick, winningLine }) => {
  return (
    <div className="grid grid-cols-3 gap-2 w-80 mx-auto">
      {board.map((value, index) => (
        <Square
          key={index}
          value={value}
          onClick={() => onSquareClick(index)}
          isWinning={winningLine?.includes(index)}
        />
      ))}
    </div>
  );
};

// Game Stats Component
const GameStats = ({ stats, loading }) => {
  if (loading) {
    return <div className="text-center">Loading stats...</div>;
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-xl font-bold mb-4">Player Statistics</h3>
      {stats.length === 0 ? (
        <p className="text-gray-500">No games played yet</p>
      ) : (
        <div className="space-y-2">
          {stats.map((player, index) => (
            <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span className="font-medium">{player.player_name}</span>
              <div className="text-sm text-gray-600">
                <span className="text-green-600">W: {player.wins}</span>
                <span className="mx-2 text-red-600">L: {player.losses}</span>
                <span className="text-yellow-600">D: {player.draws}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Game History Component
const GameHistory = ({ history, onSelectGame }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getGameResult = (game) => {
    if (game.status === 'won') {
      const winnerName = game.winner === 'X' ? game.player1_name : game.player2_name;
      return `${winnerName} won`;
    } else if (game.status === 'draw') {
      return 'Draw';
    } else {
      return 'In progress';
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-xl font-bold mb-4">Game History</h3>
      {history.length === 0 ? (
        <p className="text-gray-500">No games played yet</p>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {history.map((game) => (
            <div
              key={game.id}
              className="flex justify-between items-center p-2 bg-gray-50 rounded hover:bg-gray-100 cursor-pointer"
              onClick={() => onSelectGame(game.id)}
            >
              <div>
                <div className="font-medium">
                  {game.player1_name} vs {game.player2_name}
                </div>
                <div className="text-sm text-gray-600">
                  {formatDate(game.created_at)}
                </div>
              </div>
              <div className={`text-sm font-medium ${
                game.status === 'won' ? 'text-green-600' :
                game.status === 'draw' ? 'text-yellow-600' : 'text-blue-600'
              }`}>
                {getGameResult(game)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Player Setup Component
const PlayerSetup = ({ onStartGame }) => {
  const [player1Name, setPlayer1Name] = useState('Player X');
  const [player2Name, setPlayer2Name] = useState('Player O');

  const handleSubmit = (e) => {
    e.preventDefault();
    onStartGame(player1Name, player2Name);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-xl font-bold mb-4">Start New Game</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Player X Name:
          </label>
          <input
            type="text"
            value={player1Name}
            onChange={(e) => setPlayer1Name(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter Player X name"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Player O Name:
          </label>
          <input
            type="text"
            value={player2Name}
            onChange={(e) => setPlayer2Name(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            placeholder="Enter Player O name"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
        >
          Start Game
        </button>
      </form>
    </div>
  );
};

// Main App Component
const App = () => {
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState([]);
  const [history, setHistory] = useState([]);
  const [winningLine, setWinningLine] = useState(null);

  // Helper function to find winning line
  const findWinningLine = (board) => {
    const winningCombinations = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
      [0, 4, 8], [2, 4, 6] // Diagonals
    ];

    for (const combination of winningCombinations) {
      const [a, b, c] = combination;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return combination;
      }
    }
    return null;
  };

  // Load initial data
  useEffect(() => {
    loadStats();
    loadHistory();
  }, []);

  // Update winning line when game changes
  useEffect(() => {
    if (game && game.status === 'won') {
      setWinningLine(findWinningLine(game.board));
    } else {
      setWinningLine(null);
    }
  }, [game]);

  const loadStats = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/stats`);
      setStats(response.data.stats);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/games/history`);
      setHistory(response.data.games);
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const startNewGame = async (player1Name, player2Name) => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${API_BASE_URL}/games`, {
        player1Name,
        player2Name
      });
      setGame(response.data.game);
    } catch (error) {
      setError('Failed to start new game. Please try again.');
      console.error('Error starting game:', error);
    } finally {
      setLoading(false);
    }
  };

  const makeMove = async (position) => {
    if (!game || game.status !== 'active' || loading) return;

    setLoading(true);
    try {
      const response = await axios.put(`${API_BASE_URL}/games/${game.id}/move`, {
        position
      });
      setGame(response.data.game);
      
      // Refresh stats and history after game completion
      if (response.data.game.status !== 'active') {
        await loadStats();
        await loadHistory();
      }
    } catch (error) {
      setError('Failed to make move. Please try again.');
      console.error('Error making move:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetGame = async () => {
    if (!game) return;

    setLoading(true);
    try {
      const response = await axios.put(`${API_BASE_URL}/games/${game.id}/reset`);
      setGame(response.data.game);
      setError('');
    } catch (error) {
      setError('Failed to reset game. Please try again.');
      console.error('Error resetting game:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGame = async (gameId) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/games/${gameId}`);
      setGame(response.data.game);
      setError('');
    } catch (error) {
      setError('Failed to load game. Please try again.');
      console.error('Error loading game:', error);
    } finally {
      setLoading(false);
    }
  };

  const getGameStatus = () => {
    if (!game) return '';
    
    if (game.status === 'won') {
      const winnerName = game.winner === 'X' ? game.player1_name : game.player2_name;
      return `🎉 ${winnerName} wins!`;
    } else if (game.status === 'draw') {
      return "🤝 It's a draw!";
    } else {
      const currentPlayerName = game.current_player === 'X' ? game.player1_name : game.player2_name;
      return `${currentPlayerName}'s turn (${game.current_player})`;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="container mx-auto px-4">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-8">
          🎮 Tic Tac Toe Game
        </h1>

        {error && (
          <div className="max-w-md mx-auto mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Game Board Section */}
          <div className="lg:col-span-2">
            {!game ? (
              <PlayerSetup onStartGame={startNewGame} />
            ) : (
              <div className="bg-white p-8 rounded-lg shadow-md">
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">
                    {game.player1_name} vs {game.player2_name}
                  </h2>
                  <p className={`text-lg font-medium ${
                    game.status === 'won' ? 'text-green-600' :
                    game.status === 'draw' ? 'text-yellow-600' : 'text-blue-600'
                  }`}>
                    {getGameStatus()}
                  </p>
                </div>

                <Board
                  board={game.board}
                  onSquareClick={makeMove}
                  winningLine={winningLine}
                />

                <div className="flex justify-center space-x-4 mt-8">
                  <button
                    onClick={resetGame}
                    disabled={loading}
                    className="bg-yellow-500 text-white px-6 py-2 rounded-md hover:bg-yellow-600 transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Resetting...' : 'Reset Game'}
                  </button>
                  <button
                    onClick={() => setGame(null)}
                    className="bg-gray-500 text-white px-6 py-2 rounded-md hover:bg-gray-600 transition-colors"
                  >
                    New Game
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar with Stats and History */}
          <div className="space-y-6">
            <GameStats stats={stats} loading={loading} />
            <GameHistory history={history} onSelectGame={loadGame} />
          </div>
        </div>

        {/* Game Rules */}
        <div className="max-w-4xl mx-auto mt-12 bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-xl font-bold mb-4">How to Play</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-700">
            <div>
              <h4 className="font-semibold mb-2">Game Rules:</h4>
              <ul className="space-y-1">
                <li>• Players take turns placing X and O on the board</li>
                <li>• Player X always goes first</li>
                <li>• Get three in a row (horizontal, vertical, or diagonal) to win</li>
                <li>• If the board fills up with no winner, it's a draw</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Features:</h4>
              <ul className="space-y-1">
                <li>• Games are automatically saved to database</li>
                <li>• View game history and replay past games</li>
                <li>• Track player statistics and win/loss records</li>
                <li>• Reset current game or start fresh anytime</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-gray-600">
          <p>Built with React.js, Express.js, and PostgreSQL</p>
        </div>
      </div>
    </div>
  );
};

export default App;