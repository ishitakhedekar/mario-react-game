import React, { useRef, useEffect } from 'react';

const GameCanvas = ({ gameState }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const drawMarioPixelArt = (x, y) => {
      // Mario pixel art pattern (8x8 pixels)
      // Each element is a color or null for transparent
      const pixelSize = 5;
      const marioPixels = [
        [null, null, 'red', 'red', 'red', 'red', null, null],
        [null, 'red', 'red', 'red', 'red', 'red', 'red', null],
        ['red', 'red', 'brown', 'red', 'red', 'brown', 'red', 'red'],
        ['red', 'brown', 'brown', 'red', 'red', 'brown', 'brown', 'red'],
        [null, null, 'red', 'red', 'red', 'red', null, null],
        [null, 'blue', 'blue', null, null, 'blue', 'blue', null],
        ['blue', 'blue', 'blue', null, null, 'blue', 'blue', 'blue'],
        ['blue', null, 'blue', null, null, 'blue', null, 'blue'],
      ];

      for (let row = 0; row < marioPixels.length; row++) {
        for (let col = 0; col < marioPixels[row].length; col++) {
          const color = marioPixels[row][col];
          if (color) {
            ctx.fillStyle = color;
            ctx.fillRect(x + col * pixelSize, y + row * pixelSize, pixelSize, pixelSize);
          }
        }
      }
    };

    const draw = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background (light blue sky) with scrolling tiles
      const cameraX = gameState.cameraX || 0;
      ctx.save();
      ctx.translate(-cameraX, 0);

      const tileWidth = 200;
      const tileHeight = canvas.height;
      const numTiles = Math.ceil(canvas.width / tileWidth) + 2;

      for (let i = 0; i < numTiles; i++) {
        const x = i * tileWidth + (cameraX % tileWidth);
        // Alternate tile colors for a simple pattern
        ctx.fillStyle = i % 2 === 0 ? '#87CEEB' : '#7EC0EE'; // two shades of blue
        ctx.fillRect(x, 0, tileWidth, tileHeight);
      }

      // Draw player as pixel art Mario
      const player = gameState.player;
      drawMarioPixelArt(player.x, player.y);

      // Draw coins (yellow circles)
      ctx.fillStyle = 'gold';
      gameState.coins.forEach(coin => {
        if (!coin.collected) {
          ctx.beginPath();
          ctx.arc(coin.x + coin.radius, coin.y + coin.radius, coin.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Draw power-ups as pixel art with single color (e.g., green)
      const drawPowerUpPixelArt = (x, y) => {
        const pixelSize = 4;
        const color = 'green';
        const pattern = [
          [null, color, color, color, null],
          [color, color, color, color, color],
          [color, color, color, color, color],
          [color, color, color, color, color],
          [null, color, color, color, null],
        ];

        for (let row = 0; row < pattern.length; row++) {
          for (let col = 0; col < pattern[row].length; col++) {
            const pixelColor = pattern[row][col];
            if (pixelColor) {
              ctx.fillStyle = pixelColor;
              ctx.fillRect(x + col * pixelSize, y + row * pixelSize, pixelSize, pixelSize);
            }
          }
        }
      };

      if (gameState.powerUps) {
        gameState.powerUps.forEach(powerUp => {
          if (!powerUp.collected) {
            drawPowerUpPixelArt(powerUp.x, powerUp.y);
          }
        });
      }

      // Draw enemies (brown squares)
      ctx.fillStyle = 'brown';
      gameState.enemies.forEach(enemy => {
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
      });

      // Draw score
      ctx.fillStyle = 'black';
      ctx.font = '20px Arial';
      ctx.fillText('Score: ' + gameState.score, 10, 30);

      // Draw power-up timer countdown
      if (gameState.activePowerUp && gameState.powerUpTimer > 0) {
        ctx.fillStyle = 'black';
        ctx.font = '18px Arial';
        ctx.fillText(`Power-up: ${gameState.activePowerUp} (${Math.ceil(gameState.powerUpTimer / 60)}s)`, 10, 60);

        // Draw progress bar background
        const barX = 10;
        const barY = 70;
        const barWidth = 150;
        const barHeight = 10;
        ctx.fillStyle = '#ccc';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        // Draw progress bar foreground
        const progressWidth = (gameState.powerUpTimer / 600) * barWidth; // assuming 600 frames total
        ctx.fillStyle = 'purple';
        ctx.fillRect(barX, barY, progressWidth, barHeight);

        // Draw border
        ctx.strokeStyle = 'black';
        ctx.strokeRect(barX, barY, barWidth, barHeight);
      }

      // Draw platforms
      if (gameState.platforms) {
        ctx.fillStyle = '#654321'; // brown color for platforms
        gameState.platforms.forEach(platform => {
          ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        });
      }
    };

    draw();
  }, [gameState.cameraX, gameState.player, gameState.coins, gameState.powerUps, gameState.enemies, gameState.score, gameState.activePowerUp, gameState.powerUpTimer, gameState.platforms]);

  return <canvas ref={canvasRef} width={1000} height={600} style={{ display: 'block', margin: '0 auto', border: '2px solid black' }} />;
};

export default GameCanvas;
