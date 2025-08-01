import React, { useState, useEffect, useRef } from 'react';
import GameCanvas from './GameCanvas';
import { checkCollision } from '../utils/physics';

const initialPlayer = {
  x: 50,
  y: 300,
  width: 40,
  height: 60,
  velocityY: 0,
  speed: 5,
  jumping: false,
  invincible: false,
};

const initialCoins = [
  { x: 200, y: 350, radius: 10, collected: false },
  { x: 400, y: 350, radius: 10, collected: false },
  { x: 600, y: 350, radius: 10, collected: false },
];

const initialPowerUps = [
  { x: 150, y: 350, radius: 12, type: 'invincibility', collected: false },
  { x: 550, y: 350, radius: 12, type: 'doubleSpeed', collected: false },
];

const initialEnemies = [
  { x: 300, y: 340, width: 40, height: 60, speed: 2, direction: 1 },
  { x: 500, y: 340, width: 40, height: 60, speed: 3, direction: -1 },
];

const initialPlatforms = [
  { x: 0, y: 420, width: 800, height: 40 }, // ground platform
  { x: 250, y: 300, width: 150, height: 20 },
  { x: 450, y: 250, width: 150, height: 20 },
  { x: 700, y: 320, width: 120, height: 20 },
];

const floorY = 360;

const GameLoop = () => {
  const [player, setPlayer] = useState(initialPlayer);
  const [coins, setCoins] = useState(initialCoins);
  const [powerUps, setPowerUps] = useState(initialPowerUps);
  const [enemies, setEnemies] = useState(initialEnemies);
  const [platforms, setPlatforms] = useState(initialPlatforms);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [activePowerUp, setActivePowerUp] = useState(null);
  const [powerUpTimer, setPowerUpTimer] = useState(0);
  const [coinSpawnTimer, setCoinSpawnTimer] = useState(0);
  const [cameraX, setCameraX] = useState(0);

  const keys = useRef({});

  useEffect(() => {
    const handleKeyDown = (e) => {
      keys.current[e.key] = true;
    };

    const handleKeyUp = (e) => {
      keys.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    if (gameOver) return;

    let animationFrameId;

    const gameLoop = () => {
      setPlayer((prev) => {
        let newX = prev.x;
        let newY = prev.y;
        let velocityY = prev.velocityY;
        let jumping = prev.jumping;
        let invincible = prev.invincible;

        // Modify speed and jump height based on active power-up
        let speed = 5;
        let jumpHeight = -15;

        if (activePowerUp === 'doubleSpeed') {
          speed = 10;
        }
        if (activePowerUp === 'higherJump') {
          jumpHeight = -25;
        }
        if (activePowerUp === 'invincibility') {
          invincible = true;
        } else {
          invincible = false;
        }

        // Left and right movement
        if (keys.current['ArrowLeft']) {
          newX = Math.max(0, newX - speed);
        }
        if (keys.current['ArrowRight']) {
          newX = newX + speed; // allow moving beyond canvas width for scrolling
        }

        // Detect if player reached near right edge to add coins and power-ups dynamically
        if (newX >= 700) {
          // Add new coin
          const newCoinX = Math.floor(Math.random() * 200) + 800; // beyond current canvas width
          const newCoin = { x: newCoinX, y: 350, radius: 10, collected: false };
          setCoins((prevCoins) => [...prevCoins, newCoin]);

          // Add new power-up
          const newPowerUpX = Math.floor(Math.random() * 200) + 850;
          const powerUpTypes = ['invincibility', 'doubleSpeed'];
          const randomType = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
          const newPowerUp = { x: newPowerUpX, y: 350, radius: 12, type: randomType, collected: false };
          setPowerUps((prevPowerUps) => [...prevPowerUps, newPowerUp]);

          // Add new enemy dynamically
          const newEnemyX = Math.floor(Math.random() * 200) + 900;
          const enemySpeeds = [2, 3, 4];
          const randomSpeed = enemySpeeds[Math.floor(Math.random() * enemySpeeds.length)];
          const newEnemy = { x: newEnemyX, y: 340, width: 40, height: 60, speed: randomSpeed, direction: 1 };
          setEnemies((prevEnemies) => [...prevEnemies, newEnemy]);
        }

        // Update camera position to follow player smoothly
        const canvasWidth = 1000; // canvas width in pixels
        const margin = canvasWidth / 2; // center player horizontally
        const targetCameraX = newX - margin; // desired camera position
        const smoothingFactor = 0.1; // increased smoothing factor for smoother camera follow
        const diff = targetCameraX - cameraX;
        let newCameraX = cameraX + diff * smoothingFactor;
        newCameraX = Math.max(0, newCameraX);

        setCameraX(newCameraX);

        // Jumping
        if (keys.current[' '] && !jumping) {
          velocityY = jumpHeight;
          jumping = true;
        }

        // Apply gravity
        velocityY += 1; // gravity acceleration
        newY += velocityY;

        // Platform collision detection
        let onPlatform = false;
        for (const platform of platforms) {
          const playerRect = { x: newX, y: newY, width: prev.width, height: prev.height };
          const platformRect = { x: platform.x, y: platform.y, width: platform.width, height: platform.height };

          if (
            velocityY >= 0 && // falling down
            playerRect.x + playerRect.width > platformRect.x &&
            playerRect.x < platformRect.x + platformRect.width &&
            playerRect.y + playerRect.height > platformRect.y &&
            playerRect.y + playerRect.height < platformRect.y + platformRect.height
          ) {
            newY = platform.y - prev.height;
            velocityY = 0;
            jumping = false;
            onPlatform = true;
            break;
          }
        }

        // Floor collision as fallback if not on any platform
        if (!onPlatform && newY >= floorY) {
          newY = floorY;
          velocityY = 0;
          jumping = false;
        }

        return { ...prev, x: newX, y: newY, velocityY, jumping, invincible };
      });

      // Move enemies
      setEnemies((prevEnemies) =>
        prevEnemies.map((enemy) => {
          let newX = enemy.x + enemy.speed * enemy.direction;
          if (newX <= 0 || newX >= 760) {
            enemy.direction *= -1;
            newX = enemy.x + enemy.speed * enemy.direction;
          }
          return { ...enemy, x: newX };
        })
      );

      // Check coin collection
      setCoins((prevCoins) => {
        let newScore = score;
        const updatedCoins = prevCoins.map((coin) => {
          if (!coin.collected && checkCollision(player, { x: coin.x, y: coin.y, width: coin.radius * 2, height: coin.radius * 2 })) {
            newScore += 10;
            return { ...coin, collected: true };
          }
          return coin;
        });
        if (newScore !== score) setScore(newScore);
        return updatedCoins;
      });

      // Spawn new coins as game progresses
      setCoinSpawnTimer((prevTimer) => {
        if (prevTimer <= 0) {
          const newCoinX = Math.floor(Math.random() * 700) + 50;
          const newCoin = { x: newCoinX, y: 350, radius: 10, collected: false };
          setCoins((prevCoins) => [...prevCoins, newCoin]);
          return 300; // spawn every 5 seconds (assuming 60 FPS)
        }
        return prevTimer - 1;
      });

      // Check power-up collection
      setPowerUps((prevPowerUps) => {
        const updatedPowerUps = prevPowerUps.map((powerUp) => {
          if (!powerUp.collected && checkCollision(player, { x: powerUp.x, y: powerUp.y, width: powerUp.radius * 2, height: powerUp.radius * 2 })) {
            activatePowerUp(powerUp.type);
            return { ...powerUp, collected: true };
          }
          return powerUp;
        });
        return updatedPowerUps;
      });

      // Power-up timer decrement
      if (activePowerUp) {
        setPowerUpTimer((prevTimer) => {
          if (prevTimer <= 1) {
            deactivatePowerUp();
            return 0;
          }
          return prevTimer - 1;
        });
      }

      // Check enemy collision and resolve collisions
      enemies.forEach((enemy) => {
        if (checkCollision(player, enemy)) {
          // Check if player is landing on top of enemy
          const playerBottom = player.y + player.height;
          const enemyTop = enemy.y;
          const playerPrevBottom = player.y + player.height - player.velocityY;

          if (playerPrevBottom <= enemyTop && playerBottom >= enemyTop) {
            // Land on top of enemy
            setPlayer((prev) => ({
              ...prev,
              y: enemyTop - prev.height,
              velocityY: 0,
              jumping: false,
            }));
          } else {
            // Collided from side or bottom, end game if not jumping and not invincible
            if (!player.jumping && !player.invincible) {
              setGameOver(true);
            } else {
              // Prevent player from moving behind enemy horizontally
              if (player.x < enemy.x) {
                setPlayer((prev) => ({
                  ...prev,
                  x: enemy.x - prev.width,
                }));
              } else {
                setPlayer((prev) => ({
                  ...prev,
                  x: enemy.x + enemy.width,
                }));
              }
            }
          }
        }
      });

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);

    return () => cancelAnimationFrame(animationFrameId);
  }, [player, enemies, score, gameOver, activePowerUp]);

  const activatePowerUp = (type) => {
    setActivePowerUp(type);
    setPowerUpTimer(600); // 10 seconds duration
  };

  const deactivatePowerUp = () => {
    setActivePowerUp(null);
  };

  if (gameOver) {
    return (
      <div style={{ textAlign: 'center', marginTop: '50px' }}>
        <h2>Game Over!</h2>
        <p>Your score: {score}</p>
        <button onClick={() => {
          setPlayer(initialPlayer);
          setCoins(initialCoins);
          setPowerUps(initialPowerUps);
          setEnemies(initialEnemies);
          setScore(0);
          setGameOver(false);
          setActivePowerUp(null);
          setPowerUpTimer(0);
        }}>Restart</button>
      </div>
    );
  }

  return <GameCanvas gameState={{ player, coins, powerUps, enemies, score, cameraX, activePowerUp, powerUpTimer }} />;
};

export default GameLoop;
