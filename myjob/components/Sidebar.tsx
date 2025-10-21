import React from 'react';
import { Screen } from '../types';
import { Logo } from './icons/Logo';
import { 
    HomeIcon, 
    SprintIcon, 
    ReviewIcon, 
    SparklesIcon,
    ChatIcon,
    UsersIcon,
    ShieldCheckIcon,
    BookOpenIcon,
    LightbulbIcon,
    DownloadIcon,
    UploadIcon,
    RestoreIcon
} from './icons/NavigationIcons';

interface SidebarProps {
  activeScreen: Screen;
  setActiveScreen: (screen: Screen) => void;
  onExport: () => void;
  onImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRestore: () => void;
}

const NavItem: React.FC<{
  icon: React.ReactNode;
  label: Screen;
  isActive: boolean;
  onClick: () => void;
}> = ({ icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center w-full px-4 py-3 text-left transition-colors duration-200 rounded-lg ${
      isActive
        ? 'bg-teal-950 text-stone-100'
        : 'text-stone-300 hover:bg-teal-800 hover:text-stone-100'
    }`}
  >
    {icon}
    <span className="ml-3 font-medium">{label}</span>
  </button>
);

const Sidebar: React.FC<SidebarProps> = ({ activeScreen, setActiveScreen, onExport, onImport, onRestore }) => {
  const trainingFields = [
    { id: Screen.WIRKUNG_PRASENZ, icon: <SparklesIcon className="w-6 h-6" /> },
    { id: Screen.KOMMUNIKATION_EINFLUSS, icon: <ChatIcon className="w-6 h-6" /> },
    { id: Screen.NETZWERKE_MENTOREN, icon: <UsersIcon className="w-6 h-6" /> },
    { id: Screen.KARRIEREPLANUNG_STRATEGIE, icon: <SprintIcon className="w-6 h-6" /> },
    { id: Screen.LEISTUNG_EXZELLENZ, icon: <ReviewIcon className="w-6 h-6" /> },
    { id: Screen.PERSONLICHKEIT, icon: <LightbulbIcon className="w-6 h-6" /> },
    { id: Screen.FUHRUNG_VERANTWORTUNG, icon: <ShieldCheckIcon className="w-6 h-6" /> },
    { id: Screen.KOMPETENZTRAINING, icon: <BookOpenIcon className="w-6 h-6" /> },
  ];

  return (
    <aside className="w-64 bg-[#2E605B] p-4 flex flex-col border-r border-teal-800">
      <div>
        <div className="flex items-center mb-8 px-2">
          <Logo className="w-10 h-10 text-stone-100" />
          <h1 className="ml-2 text-2xl font-bold text-stone-100 tracking-tight">KARRIERE-XL</h1>
        </div>
        <nav className="flex flex-col space-y-2">
          <NavItem
              key={Screen.HEUTE}
              icon={<HomeIcon className="w-6 h-6" />}
              label={Screen.HEUTE}
              isActive={activeScreen === Screen.HEUTE}
              onClick={() => setActiveScreen(Screen.HEUTE)}
            />

          <div className="mt-4 mb-2 px-4 text-sm font-semibold text-teal-200 uppercase tracking-wider">
            Trainingsfelder
          </div>

          {trainingFields.map((item) => (
            <NavItem
              key={item.id}
              icon={item.icon}
              label={item.id}
              isActive={activeScreen === item.id}
              onClick={() => setActiveScreen(item.id)}
            />
          ))}
        </nav>
      </div>
      
      <div className="mt-auto pt-4 border-t border-teal-800">
          <div className="px-4 mb-2 text-sm font-semibold text-teal-200 uppercase tracking-wider">
              Daten
          </div>
          <div className="space-y-2">
              <button
                  onClick={onExport}
                  className="flex items-center w-full px-4 py-3 text-left transition-colors duration-200 rounded-lg text-stone-300 hover:bg-teal-800 hover:text-stone-100"
                  aria-label="Daten exportieren"
              >
                  <DownloadIcon className="w-6 h-6" />
                  <span className="ml-3 font-medium">Exportieren</span>
              </button>
              <label
                  htmlFor="import-file"
                  className="flex items-center w-full px-4 py-3 text-left transition-colors duration-200 rounded-lg text-stone-300 hover:bg-teal-800 hover:text-stone-100 cursor-pointer"
                  aria-label="Daten importieren"
              >
                  <UploadIcon className="w-6 h-6" />
                  <span className="ml-3 font-medium">Importieren</span>
                  <input
                      type="file"
                      id="import-file"
                      className="hidden"
                      accept=".json,application/json"
                      onChange={onImport}
                  />
              </label>
              <button
                  onClick={onRestore}
                  className="flex items-center w-full px-4 py-3 text-left transition-colors duration-200 rounded-lg text-stone-300 hover:bg-teal-800 hover:text-stone-100"
                  aria-label="Backup wiederherstellen"
              >
                  <RestoreIcon className="w-6 h-6" />
                  <span className="ml-3 font-medium">Backup laden</span>
              </button>
          </div>
      </div>
    </aside>
  );
};

export default Sidebar;