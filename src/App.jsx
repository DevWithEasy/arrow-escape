import React from 'react';
import { useGame } from './hooks/useGame.js';
import { MenuScreen } from './components/MenuScreen.jsx';
import { GenerationLoader } from './components/GenerationLoader.jsx';
import { GameScreen } from './components/GameScreen.jsx';

export default function App() {
  const { screen, menuProps, gameProps } = useGame();

  if (screen === 'menu') return <MenuScreen {...menuProps} />;
  if (gameProps.isGenerating) {
    return <GenerationLoader
      label={gameProps.levelCfg.label}
      showSpinner={gameProps.showGenerationSpinner}
      onCancel={gameProps.goToMenu}
      chapter={gameProps.chapter}
      locale={gameProps.locale}
    />;
  }
  return <GameScreen game={gameProps} />;
}
