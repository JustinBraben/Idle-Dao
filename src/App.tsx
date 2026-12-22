import React, { useCallback, useState } from 'react';
import { ArtisanView } from './components/ArtisanView';
import { BeastTamingView } from './components/BeastTamingView';
import { CombatView } from './components/CombatView';
import { DeathScreen } from './components/DeathScreen';
import { DaoPathView } from './components/DaoPathView';
import { DivinationView } from './components/DivinationView';
import { FarmingView } from './components/FarmingView';
import { GatheringView } from './components/GatheringView';
import { InventoryView } from './components/InventoryView';
import { OfflineRetreatModal, ToastStack } from './components/ModalsAndToasts';
import { QuestsView } from './components/QuestsView';
import { SettingsView } from './components/SettingsView';
import { ShopView } from './components/ShopView';
import { Sidebar } from './components/Sidebar';
import { SkillEquipmentPopup } from './components/SkillEquipmentPopup';
import { StatisticsView } from './components/StatisticsView';
import { ThemedTooltipLayer } from './components/ThemedTooltipLayer';
import { TopBar } from './components/TopBar';
import { isEquipableSkillView } from './data/skillGear';
import { GameProvider, useGame } from './state/GameContext';
import { useViewportScale } from './utils/uiScale';

const MainRouter: React.FC = () => {
  const { activeView } = useGame();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  const renderView = () => {
    switch (activeView) {
      case 'combat':
        return <CombatView />;
      case 'qiCultivation':
        return <DaoPathView path="cultivation" />;
      case 'bodyCultivation':
        return <DaoPathView path="body" />;
      case 'soulCultivation':
        return <DaoPathView path="soul" />;
      case 'farming':
        return <FarmingView />;
      case 'beastTaming':
        return <BeastTamingView />;
      case 'herbalism':
        return <GatheringView skill="herbalism" />;
      case 'fishing':
        return <GatheringView skill="fishing" />;
      case 'cooking':
        return <ArtisanView skill="cooking" />;
      case 'mining':
        return <GatheringView skill="mining" />;
      case 'forging':
        return <ArtisanView skill="forging" />;
      case 'alchemy':
        return <ArtisanView skill="alchemy" />;
      case 'inscription':
        return <ArtisanView skill="inscription" />;
      case 'arrays':
        return <ArtisanView skill="arrays" />;
      case 'puppetry':
        return <ArtisanView skill="puppetry" />;
      case 'divination':
        return <DivinationView />;
      case 'quests':
        return <QuestsView />;
      case 'inventory':
        return <InventoryView />;
      case 'shop':
        return <ShopView />;
      case 'stats':
        return <StatisticsView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  return (
    <div className="app-shell">
      <TopBar onOpenMobileMenu={() => setMobileMenuOpen((v) => !v)} />
      <div className="app-body">
        <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={closeMobileMenu} />
        <div className="main-column">
          <main className="content-wrap">{renderView()}</main>
        </div>
      </div>
      {isEquipableSkillView(activeView) && <SkillEquipmentPopup skill={activeView} />}
      <OfflineRetreatModal />
      <DeathScreen />
      <ToastStack />
      <ThemedTooltipLayer />
    </div>
  );
};

export const App: React.FC = () => {
  useViewportScale();
  return (
    <GameProvider>
      <MainRouter />
    </GameProvider>
  );
};

export default App;
