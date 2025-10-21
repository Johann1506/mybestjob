import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import DashboardView from './components/DashboardView';
import { Screen, ScreenData, createInitialData, LOCAL_STORAGE_KEY, DashboardItem, LOCAL_STORAGE_BACKUP_KEY } from './types';

interface AppData {
    dashboard: Record<Screen, ScreenData>;
    library: DashboardItem[];
}

// A helper function to safely process and hydrate arrays of DashboardItems,
// ensuring every item has a valid structure and a boolean 'completed' status.
const hydrateItemsArray = (items: unknown): DashboardItem[] => {
    if (!Array.isArray(items)) {
        return [];
    }
    return items
        .filter((item: any): item is Partial<DashboardItem> => item && typeof item.name === 'string')
        .map((item) => ({
            name: item.name,
            link: typeof item.link === 'string' ? item.link : '#',
            description: typeof item.description === 'string' ? item.description : '',
            completed: typeof item.completed === 'boolean' ? item.completed : false,
        }));
};

// A new, more resilient hydration function to prevent data loss.
const loadAndHydrateAppData = (savedData: any): AppData => {
    // 1. Get the pristine, default structure. This is our ground truth.
    const defaultState: AppData = {
        dashboard: createInitialData(),
        library: [],
    };

    // 2. If there's no saved data or it's not a valid object, return the default state.
    if (!savedData || typeof savedData !== 'object') {
        return defaultState;
    }

    // 3. Hydrate the library using the safe helper.
    const hydratedLibrary = hydrateItemsArray(savedData.library);

    // 4. Hydrate the dashboard.
    const hydratedDashboard = { ...defaultState.dashboard };
    const savedDashboard = savedData.dashboard;

    if (savedDashboard && typeof savedDashboard === 'object') {
        // Iterate over the keys of the DEFAULT dashboard to ensure we have all screens.
        Object.keys(defaultState.dashboard).forEach(screenKey => {
            const screen = screenKey as Screen;
            const defaultScreenData = defaultState.dashboard[screen];
            const savedScreenData = savedDashboard[screen];

            // If there is valid saved data for this screen, merge it carefully.
            if (savedScreenData && typeof savedScreenData === 'object') {
                const newScreen = { ...defaultScreenData }; // Start with the default structure for safety

                // Overwrite properties only if they are valid in the saved data.
                if (typeof savedScreenData.title === 'string') newScreen.title = savedScreenData.title;
                if (typeof savedScreenData.description === 'string') newScreen.description = savedScreenData.description;

                // Carefully merge mainItems using the safe helper.
                newScreen.mainItems = hydrateItemsArray(savedScreenData.mainItems);

                // Carefully merge tabs, ensuring each tab's items are hydrated.
                if (savedScreenData.tabs && typeof savedScreenData.tabs === 'object') {
                    Object.keys(defaultScreenData.tabs).forEach(tabKey => {
                        newScreen.tabs[tabKey] = hydrateItemsArray(savedScreenData.tabs[tabKey]);
                    });
                }
                
                hydratedDashboard[screen] = newScreen;
            }
            // If no saved data for this screen, the default one from `hydratedDashboard` remains.
        });
    }

    return {
        dashboard: hydratedDashboard,
        library: hydratedLibrary,
    };
};

// Checks if the app state contains any user-generated content.
const isStateMeaningfullyEmpty = (data: AppData): boolean => {
    if (!data) return true;
    // Check if the library has any items
    if (data.library && data.library.length > 0) {
        return false;
    }

    // Check if any dashboard screen has any items
    if (data.dashboard) {
        for (const screenKey in data.dashboard) {
            // It's safe to cast here as we're iterating over the object's own keys.
            const screen = data.dashboard[screenKey as Screen];
            if (screen.mainItems && screen.mainItems.length > 0) {
                return false;
            }
            if (screen.tabs) {
                for (const tabKey in screen.tabs) {
                    if (screen.tabs[tabKey] && screen.tabs[tabKey].length > 0) {
                        return false;
                    }
                }
            }
        }
    }

    // If we've checked everything and found no items, the state is empty.
    return true;
};


const App: React.FC = () => {
  const [activeScreen, setActiveScreen] = useState<Screen>(Screen.HEUTE);

  // Unified state with robust, multi-stage loading from localStorage
  const [appData, setAppData] = useState<AppData>(() => {
    try {
        // Attempt 1: Load main data
        const savedData = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (savedData) {
            const parsed = JSON.parse(savedData);
            return loadAndHydrateAppData(parsed);
        }
        throw new Error("No main data found."); // Proceed to backup if main data is null/empty
    } catch (error) {
        console.warn("Could not load main data, attempting to restore from backup.", error);
        try {
            // Attempt 2: Load backup data
            const backupData = window.localStorage.getItem(LOCAL_STORAGE_BACKUP_KEY);
            if (backupData) {
                const parsedBackup = JSON.parse(backupData);
                // After restoring, save the restored data back to the main key to fix it
                window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(parsedBackup));
                alert("Die letzte Sitzung konnte nicht geladen werden und wurde aus einem Backup wiederhergestellt.");
                return loadAndHydrateAppData(parsedBackup);
            }
        } catch (backupError) {
           console.error("Backup could not be restored.", backupError);
        }
    }
    // Attempt 3: Fallback to fresh data
    console.log("Starting with a fresh slate as no valid data or backup was found.");
    return loadAndHydrateAppData(null);
  });

  const { dashboard: dashboardData, library: centralLibraryData } = appData;

  // Effect to save the unified state with a new, more robust "safe-save" mechanism.
  useEffect(() => {
    try {
        const currentState = appData;

        // 1. VALIDATION: Abort if the current state is invalid.
        if (!currentState || !currentState.dashboard || !currentState.library) {
            console.error("Aborting save: Current appData is in an invalid state.", currentState);
            return;
        }

        const isCurrentStateEmpty = isStateMeaningfullyEmpty(currentState);
        const lastPersistedStateString = window.localStorage.getItem(LOCAL_STORAGE_KEY);

        // 2. CRITICAL DATA-LOSS PREVENTION:
        // If the current in-memory state is empty, but the data on disk is NOT,
        // then something has gone wrong. We must abort the save to protect the user's data.
        if (isCurrentStateEmpty && lastPersistedStateString) {
            try {
                const lastPersistedState = JSON.parse(lastPersistedStateString);
                if (!isStateMeaningfullyEmpty(lastPersistedState)) {
                    console.warn(
                        "SAVE ABORTED: A request was made to overwrite valid data with an empty state. " +
                        "This is a critical safeguard to prevent data loss. The previous data remains intact."
                    );
                    return; // THE MOST IMPORTANT LINE: Stop the function here.
                }
            } catch (e) {
                // If parsing the old state fails, it was corrupt anyway, so it's safe to proceed.
                console.log("Proceeding to save empty state over unparsable old state.");
            }
        }

        // 3. SECURE BACKUP: Before saving, back up the last known GOOD state.
        // We only back up the `lastPersistedStateString` if it's confirmed to be valid and not empty.
        // This prevents an empty state from ever overwriting a good backup.
        if (lastPersistedStateString) {
            try {
                const lastState = JSON.parse(lastPersistedStateString);
                if (!isStateMeaningfullyEmpty(lastState)) {
                   window.localStorage.setItem(LOCAL_STORAGE_BACKUP_KEY, lastPersistedStateString);
                }
            } catch (e) {
                console.warn("Skipped backup of previous state because it was invalid JSON.", e);
            }
        }
        
        // 4. TRANSACTIONAL SAVE: Only now is it safe to persist the new state.
        // If JSON.stringify fails, the old data (and backup) are still safe.
        const newJsonString = JSON.stringify(currentState);
        window.localStorage.setItem(LOCAL_STORAGE_KEY, newJsonString);

    } catch (error) {
        // This broad catch handles errors from JSON.stringify or localStorage.setItem.
        console.error("A critical error occurred while attempting to save data:", error);
        alert(
            "Fehler: Deine letzte Änderung konnte nicht gespeichert werden. " +
            "Um einen Datenverlust zu verhindern, wurde die Aktion blockiert. " +
            "Bitte lade die Anwendung neu und versuche es erneut."
        );
    }
  }, [appData]);

  // Custom setter for dashboard data that updates the unified state
  const setDashboardData = (updater: React.SetStateAction<Record<Screen, ScreenData>>) => {
    setAppData(prev => ({
        ...prev,
        dashboard: typeof updater === 'function' 
            ? (updater as (prevState: Record<Screen, ScreenData>) => Record<Screen, ScreenData>)(prev.dashboard) 
            : updater
    }));
  };

  // Custom setter for library data that updates the unified state
  const setCentralLibraryData = (updater: React.SetStateAction<DashboardItem[]>) => {
    setAppData(prev => ({
        ...prev,
        library: typeof updater === 'function' 
            ? (updater as (prevState: DashboardItem[]) => DashboardItem[])(prev.library) 
            : updater
    }));
  };

  const handleExportData = () => {
    try {
        const jsonString = JSON.stringify(appData, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const date = new Date().toISOString().split('T')[0];
        link.download = `karriere-xl-backup-${date}.json`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Fehler beim Exportieren der Daten:", error);
        alert("Daten-Export fehlgeschlagen. Bitte versuche es erneut.");
    }
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!window.confirm("Bist du sicher, dass du die Daten importieren möchtest? Alle aktuellen Daten werden überschrieben.")) {
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') {
          throw new Error("Datei konnte nicht als Text gelesen werden.");
        }
        const parsedJson = JSON.parse(text);

        // Use the single, robust hydration function and set the entire app state
        const finalData = loadAndHydrateAppData(parsedJson);
        setAppData(finalData);
        alert("Daten erfolgreich importiert!");

      } catch (error) {
        console.error("Fehler beim Importieren der Daten:", error);
        alert(`Import fehlgeschlagen: ${error instanceof Error ? error.message : "Unbekannter Fehler"}`);
      } finally {
         event.target.value = '';
      }
    };
    reader.onerror = () => {
        alert("Fehler beim Lesen der Datei.");
        event.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleRestoreBackup = () => {
    if (!window.confirm("Möchtest du wirklich den letzten Backup-Stand wiederherstellen? Alle aktuellen, nicht gespeicherten Änderungen gehen verloren.")) {
        return;
    }
    try {
        const backupData = window.localStorage.getItem(LOCAL_STORAGE_BACKUP_KEY);
        if (backupData) {
            const parsedBackup = JSON.parse(backupData);
            const finalData = loadAndHydrateAppData(parsedBackup);
            setAppData(finalData);
            alert("Daten erfolgreich aus dem Backup wiederhergestellt!");
        } else {
            alert("Kein Backup gefunden.");
        }
    } catch (error) {
        console.error("Fehler beim Wiederherstellen des Backups:", error);
        alert("Das Backup konnte nicht wiederhergestellt werden.");
    }
  };

  return (
    <div className="flex h-screen bg-[#2E605B] font-sans text-stone-200">
      <Sidebar 
        activeScreen={activeScreen} 
        setActiveScreen={setActiveScreen}
        onExport={handleExportData}
        onImport={handleImportData}
        onRestore={handleRestoreBackup}
      />
      <main className="flex-1 flex flex-col bg-teal-950 overflow-hidden">
        {activeScreen === Screen.HEUTE ? (
          <ChatWindow dashboardData={dashboardData} />
        ) : (
          <DashboardView 
            screen={activeScreen} 
            dashboardData={dashboardData} 
            setDashboardData={setDashboardData}
            centralLibraryData={centralLibraryData}
            setCentralLibraryData={setCentralLibraryData}
          />
        )}
      </main>
    </div>
  );
};

export default App;