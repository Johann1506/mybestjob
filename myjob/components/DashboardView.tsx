import React, { useState, useEffect, useMemo } from 'react';
import { Screen, ScreenData, DashboardItem } from '../types';
import { 
    PlusIcon, 
    CloseIcon, 
    TrashIcon, 
    EditIcon, 
    BookmarkIcon, 
    SprintIcon, 
    ReviewIcon,
    SparklesIcon,
    ChatIcon,
    UsersIcon,
    ShieldCheckIcon,
    BookOpenIcon,
    LightbulbIcon,
    SearchIcon,
    CheckCircleIcon,
    CircleIcon,
    LibraryIcon,
} from './icons/NavigationIcons';

interface DashboardViewProps {
  screen: Screen;
  dashboardData: Record<Screen, ScreenData>;
  setDashboardData: React.Dispatch<React.SetStateAction<Record<Screen, ScreenData>>>;
  centralLibraryData: DashboardItem[];
  setCentralLibraryData: React.Dispatch<React.SetStateAction<DashboardItem[]>>;
}

interface SearchResultItem extends DashboardItem {
    originalContext: 'main' | 'tab';
    originalTabName?: string;
    originalIndex: number;
}

// Type for storing information about the item being dragged
interface DragItemInfo {
    context: 'main' | 'tab';
    index: number;
    tabName: string; // Using activeTab or CENTRAL_LIBRARY_TAB
}

const TABS = ['Sprints', 'Drills', 'Artefakte', 'Microlearning', 'Bibliothek - zentral', 'Review'];
const CENTRAL_LIBRARY_TAB = 'Bibliothek - zentral';

const getIconForScreen = (screen: Screen): React.ReactNode => {
    switch (screen) {
        case Screen.WIRKUNG_PRASENZ:
            return <SparklesIcon />;
        case Screen.KOMMUNIKATION_EINFLUSS:
            return <ChatIcon />;
        case Screen.NETZWERKE_MENTOREN:
            return <UsersIcon />;
        case Screen.KARRIEREPLANUNG_STRATEGIE:
            return <SprintIcon />;
        case Screen.LEISTUNG_EXZELLENZ:
            return <ReviewIcon />;
        case Screen.PERSONLICHKEIT:
            return <LightbulbIcon />;
        case Screen.FUHRUNG_VERANTWORTUNG:
            return <ShieldCheckIcon />;
        case Screen.KOMPETENZTRAINING:
            return <BookOpenIcon />;
        default:
            return <BookmarkIcon />;
    }
};

const getIconForTab = (tabName: string): React.ReactNode => {
    if (tabName === CENTRAL_LIBRARY_TAB) {
        return <LibraryIcon />;
    }
    // You can add more specific icons for other tabs if needed
    return <BookmarkIcon />;
}


const DashboardCard: React.FC<{ 
    itemInfo: DragItemInfo;
    name: string; 
    link: string; 
    description: string; 
    icon: React.ReactNode; 
    onEdit: () => void; 
    onDelete: () => void; 
    badge?: string; 
    completed: boolean; 
    onToggleComplete: () => void;
    // Drag and Drop props
    isDragging: boolean;
    isDragOver: boolean;
    onDragStart: (info: DragItemInfo) => void;
    onDragEnter: (info: DragItemInfo) => void;
    onDragEnd: () => void;
    onDrop: (info: DragItemInfo) => void;
}> = ({ name, link, description, icon, onEdit, onDelete, badge, completed, onToggleComplete, itemInfo, isDragging, isDragOver, onDragStart, onDragEnter, onDragEnd, onDrop }) => (
    <div 
        draggable="true"
        onDragStart={() => onDragStart(itemInfo)}
        onDragEnter={() => onDragEnter(itemInfo)}
        onDragEnd={onDragEnd}
        onDrop={() => onDrop(itemInfo)}
        onDragOver={(e) => e.preventDefault()}
        className={`bg-teal-900 rounded-lg border hover:border-teal-600 transition-all duration-200 flex flex-col group relative 
            ${completed ? 'opacity-60' : ''} 
            ${isDragging ? 'opacity-40 ring-2 ring-teal-500' : ''}
            ${isDragOver ? 'border-teal-500 scale-105' : 'border-teal-800'}`
    }>
        <button
            onClick={onToggleComplete}
            aria-label={completed ? `Markiere ${name} als unvollständig` : `Markiere ${name} als erledigt`}
            className="absolute top-4 left-4 z-10 p-1 rounded-full bg-teal-900/50"
        >
            {completed 
                ? <CheckCircleIcon className="w-6 h-6 text-teal-400" /> 
                : <CircleIcon className="w-6 h-6 text-stone-500 group-hover:text-stone-300 transition-colors" />
            }
        </button>

        <a href={link} target="_blank" rel="noopener noreferrer" className="p-6 flex flex-col items-start text-left flex-grow hover:bg-teal-800/50 rounded-lg">
            <div className="bg-teal-800 text-stone-300 p-3 rounded-full mb-4">
                <div className="w-6 h-6">{icon}</div>
            </div>
            <h3 className={`font-semibold text-lg mb-1 ${completed ? 'line-through text-stone-400' : 'text-stone-200'}`}>{name}</h3>
            {badge && <p className="text-xs text-teal-300 font-medium mb-2 bg-teal-800 px-2 py-0.5 rounded-full inline-block">{badge}</p>}
            <p className="text-sm text-stone-400 mb-4 flex-grow">{description}</p>
            <p className="text-sm text-stone-400 mt-auto">Öffnen &rarr;</p>
        </a>
        <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
            <button
                onClick={onEdit}
                aria-label={`Bearbeite ${name}`}
                className="p-1.5 rounded-full text-stone-400 hover:bg-teal-700 hover:text-white"
            >
                <EditIcon className="w-5 h-5" />
            </button>
            <button
                onClick={onDelete}
                aria-label={`Lösche ${name}`}
                className="p-1.5 rounded-full text-stone-400 hover:bg-red-800 hover:text-white"
            >
                <TrashIcon className="w-5 h-5" />
            </button>
        </div>
    </div>
);

const AddOrEditItemModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (name: string, link: string, description: string) => void;
    mode: 'add' | 'edit';
    initialData?: { name: string; link: string; description: string; };
}> = ({ isOpen, onClose, onSave, mode, initialData }) => {
    const [name, setName] = useState('');
    const [link, setLink] = useState('');
    const [description, setDescription] = useState('');

    useEffect(() => {
        if (isOpen && mode === 'edit' && initialData) {
            setName(initialData.name);
            setLink(initialData.link);
            setDescription(initialData.description || '');
        } else {
            setName('');
            setLink('');
            setDescription('');
        }
    }, [isOpen, mode, initialData]);

    if (!isOpen) return null;

    const handleSave = () => {
        if (name.trim()) {
            onSave(name, link || '#', description);
            onClose(); // Close modal on save
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-teal-900 rounded-lg p-8 w-full max-w-md border border-teal-700 shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-bold text-stone-100">{mode === 'add' ? 'Neues Element hinzufügen' : 'Element bearbeiten'}</h3>
                    <button onClick={onClose} className="text-stone-400 hover:text-white transition-colors">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                <div className="space-y-4">
                    <div>
                        <label htmlFor="itemName" className="block text-sm font-medium text-stone-300 mb-1">Name</label>
                        <input
                            type="text"
                            id="itemName"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Name des Elements"
                            className="w-full bg-teal-800 border border-teal-700 rounded-md py-2 px-4 text-stone-200 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                    </div>
                    <div>
                        <label htmlFor="itemLink" className="block text-sm font-medium text-stone-300 mb-1">Link (URL)</label>
                        <input
                            type="text"
                            id="itemLink"
                            value={link}
                            onChange={(e) => setLink(e.target.value)}
                            placeholder="https://beispiel.com"
                            className="w-full bg-teal-800 border border-teal-700 rounded-md py-2 px-4 text-stone-200 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                    </div>
                     <div>
                        <label htmlFor="itemDescription" className="block text-sm font-medium text-stone-300 mb-1">Beschreibung</label>
                        <textarea
                            id="itemDescription"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Kurze Beschreibung des Elements"
                            rows={3}
                            className="w-full bg-teal-800 border border-teal-700 rounded-md py-2 px-4 text-stone-200 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                    </div>
                </div>
                <div className="flex justify-end space-x-4 mt-8">
                    <button onClick={onClose} className="px-4 py-2 rounded-md text-stone-200 hover:bg-teal-800 transition-colors">Abbrechen</button>
                    <button onClick={handleSave} className="px-6 py-2 rounded-md bg-teal-600 text-white font-semibold hover:bg-teal-500 transition-colors disabled:bg-teal-800 disabled:cursor-not-allowed" disabled={!name.trim()}>Speichern</button>
                </div>
            </div>
        </div>
    );
};

const DashboardView: React.FC<DashboardViewProps> = ({ screen, dashboardData, setDashboardData, centralLibraryData, setCentralLibraryData }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
    const [editingItem, setEditingItem] = useState<{ context: 'main' | 'tab', index: number, tabName?: string } | null>(null);
    const [modalContext, setModalContext] = useState<'main' | 'tab'>('tab');
    const [activeTab, setActiveTab] = useState('Sprints');
    const [searchQuery, setSearchQuery] = useState('');
    
    // Drag and Drop State
    const [draggedItem, setDraggedItem] = useState<DragItemInfo | null>(null);
    const [dragOverItem, setDragOverItem] = useState<DragItemInfo | null>(null);


    const data = dashboardData[screen];

    const handleOpenAddModal = (context: 'main' | 'tab') => {
        setModalMode('add');
        setEditingItem(null);
        setModalContext(context);
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (context: 'main' | 'tab', index: number, tabName?: string) => {
        setModalMode('edit');
        setEditingItem({ context, index, tabName });
        setModalContext(context);
        setIsModalOpen(true);
    };

    const handleSaveItem = (name: string, link: string, description: string) => {
        const tabToUpdate = editingItem?.tabName || activeTab;
    
        if (modalContext === 'tab' && tabToUpdate === CENTRAL_LIBRARY_TAB) {
            setCentralLibraryData(prevLibrary => {
                const newLibrary = [...prevLibrary];
                if (modalMode === 'add') {
                    newLibrary.push({ name, link, description, completed: false });
                } else if (modalMode === 'edit' && editingItem) {
                    newLibrary[editingItem.index] = { ...newLibrary[editingItem.index], name, link, description };
                }
                return newLibrary;
            });
        } else {
            setDashboardData(prevData => {
                const newScreenData = { ...prevData[screen] };
    
                if (modalMode === 'add') {
                    const newItem = { name, link, description, completed: false };
                    if (modalContext === 'main') {
                        newScreenData.mainItems = [...newScreenData.mainItems, newItem];
                    } else {
                        const newTabs = { ...newScreenData.tabs };
                        const newItems = [...(newTabs[activeTab] || [])];
                        newItems.push(newItem);
                        newTabs[activeTab] = newItems;
                        newScreenData.tabs = newTabs;
                    }
                } else if (modalMode === 'edit' && editingItem) {
                    if (editingItem.context === 'main') {
                        const newMainItems = [...newScreenData.mainItems];
                        newMainItems[editingItem.index] = { ...newMainItems[editingItem.index], name, link, description };
                        newScreenData.mainItems = newMainItems;
                    } else {
                        const newTabs = { ...newScreenData.tabs };
                        const newItems = [...(newTabs[tabToUpdate] || [])];
                        newItems[editingItem.index] = { ...newItems[editingItem.index], name, link, description };
                        newTabs[tabToUpdate] = newItems;
                        newScreenData.tabs = newTabs;
                    }
                }
                return { ...prevData, [screen]: newScreenData };
            });
        }
        setIsModalOpen(false);
        setEditingItem(null);
    };
    
    const handleDeleteItem = (context: 'main' | 'tab', indexToDelete: number, tabName?: string) => {
        const tabToDeleteFrom = tabName || activeTab;

        if (tabToDeleteFrom === CENTRAL_LIBRARY_TAB) {
            setCentralLibraryData(prevLibrary => prevLibrary.filter((_, index) => index !== indexToDelete));
        } else {
            setDashboardData(prevData => {
                const newScreenData = { ...prevData[screen] };

                if (context === 'main') {
                    newScreenData.mainItems = newScreenData.mainItems.filter((_, index) => index !== indexToDelete);
                } else {
                    const newTabs = { ...newScreenData.tabs };
                    const newItems = (newTabs[tabToDeleteFrom] || []).filter((_, index) => index !== indexToDelete);
                    newTabs[tabToDeleteFrom] = newItems;
                    newScreenData.tabs = newTabs;
                }
                return { ...prevData, [screen]: newScreenData };
            });
        }
    };

    const handleToggleComplete = (context: 'main' | 'tab', indexToToggle: number, tabName?: string) => {
        const tabToUpdate = tabName || activeTab;
        
        if (tabToUpdate === CENTRAL_LIBRARY_TAB) {
            setCentralLibraryData(prevLibrary => {
                const newLibrary = [...prevLibrary];
                const item = newLibrary[indexToToggle];
                if (item) {
                    newLibrary[indexToToggle] = { ...item, completed: !item.completed };
                }
                return newLibrary;
            });
        } else {
            setDashboardData(prevData => {
                const newScreenData = { ...prevData[screen] };
    
                if (context === 'main') {
                    const newMainItems = [...newScreenData.mainItems];
                    const item = newMainItems[indexToToggle];
                    if (item) {
                        newMainItems[indexToToggle] = { ...item, completed: !item.completed };
                    }
                    newScreenData.mainItems = newMainItems;
                } else {
                    const newTabs = { ...newScreenData.tabs };
                    const newItems = [...(newTabs[tabToUpdate] || [])];
                    const item = newItems[indexToToggle];
                    if (item) {
                        newItems[indexToToggle] = { ...item, completed: !item.completed };
                    }
                    newTabs[tabToUpdate] = newItems;
                    newScreenData.tabs = newTabs;
                }
                return { ...prevData, [screen]: newScreenData };
            });
        }
    };
    
    // --- Drag and Drop Handlers ---
    const handleDragStart = (info: DragItemInfo) => {
        setDraggedItem(info);
    };

    const handleDragEnter = (info: DragItemInfo) => {
        setDragOverItem(info);
    };

    const handleDragEnd = () => {
        setDraggedItem(null);
        setDragOverItem(null);
    };

    const handleDrop = (dropTargetInfo: DragItemInfo) => {
        if (!draggedItem) return;

        // Ensure we are dropping in the same context (main vs tab, and same tab name)
        if (draggedItem.context !== dropTargetInfo.context || draggedItem.tabName !== dropTargetInfo.tabName) {
            handleDragEnd(); // Cancel drop if contexts don't match
            return;
        }
        
        // Reorder Central Library
        if (draggedItem.tabName === CENTRAL_LIBRARY_TAB) {
            setCentralLibraryData(prevLibrary => {
                const newLibrary = [...prevLibrary];
                const [reorderedItem] = newLibrary.splice(draggedItem.index, 1);
                newLibrary.splice(dropTargetInfo.index, 0, reorderedItem);
                return newLibrary;
            });
        } else {
            // Reorder Dashboard Items (main or tabs)
            setDashboardData(prevData => {
                const newScreenData = { ...prevData[screen] };
                let items: DashboardItem[];

                if (draggedItem.context === 'main') {
                    items = [...newScreenData.mainItems];
                } else { // context is 'tab'
                    items = [...(newScreenData.tabs[draggedItem.tabName] || [])];
                }

                const [reorderedItem] = items.splice(draggedItem.index, 1);
                items.splice(dropTargetInfo.index, 0, reorderedItem);

                if (draggedItem.context === 'main') {
                    newScreenData.mainItems = items;
                } else {
                    newScreenData.tabs[draggedItem.tabName] = items;
                }

                return { ...prevData, [screen]: newScreenData };
            });
        }
        
        handleDragEnd();
    };

    useEffect(() => {
        setActiveTab(TABS[0]);
        setSearchQuery('');
        setIsModalOpen(false);
        setEditingItem(null);
    }, [screen]);

    const searchResults = useMemo((): SearchResultItem[] => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return [];

        const results: SearchResultItem[] = [];

        (data.mainItems || []).forEach((item, index) => {
            if (
                item.name.toLowerCase().includes(query) ||
                item.description.toLowerCase().includes(query) ||
                item.link.toLowerCase().includes(query)
            ) {
                results.push({ ...item, originalContext: 'main', originalIndex: index });
            }
        });
        
        Object.keys(data.tabs).forEach(tabName => {
            (data.tabs[tabName] || []).forEach((item, index) => {
                if (
                    item.name.toLowerCase().includes(query) ||
                    item.description.toLowerCase().includes(query) ||
                    item.link.toLowerCase().includes(query)
                ) {
                    results.push({ ...item, originalContext: 'tab', originalTabName: tabName, originalIndex: index });
                }
            });
        });

        (centralLibraryData || []).forEach((item, index) => {
            if (
                item.name.toLowerCase().includes(query) ||
                item.description.toLowerCase().includes(query) ||
                item.link.toLowerCase().includes(query)
            ) {
                results.push({ ...item, originalContext: 'tab', originalTabName: CENTRAL_LIBRARY_TAB, originalIndex: index });
            }
        });

        return results;
    }, [searchQuery, data, centralLibraryData]);


    if (!data) {
        return (
            <div className="p-8 text-center">
                <h2 className="text-2xl font-bold text-stone-300">Seite nicht gefunden</h2>
            </div>
        );
    }

    const getInitialModalData = () => {
        if (modalMode === 'edit' && editingItem) {
             const tab = editingItem.tabName || activeTab;
            if (tab === CENTRAL_LIBRARY_TAB) {
                return centralLibraryData[editingItem.index];
            }
            if (editingItem.context === 'main') {
                return data.mainItems[editingItem.index];
            }
            return (data.tabs[tab] || [])[editingItem.index];
        }
        return undefined;
    };
    
    const currentTabItems = activeTab === CENTRAL_LIBRARY_TAB ? centralLibraryData : (data.tabs[activeTab] || []);
    const mainItems = data.mainItems || [];
    const isSearching = searchQuery.trim().length > 0;

    return (
        <div className="p-8 lg:p-12 overflow-y-auto h-full">
            <AddOrEditItemModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSave={handleSaveItem} 
                mode={modalMode}
                initialData={getInitialModalData()}
            />
            <header className="mb-8">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                    <div>
                        <h2 className="text-4xl font-bold text-stone-100">{data.title}</h2>
                        <p className="text-lg text-stone-300 mt-2">{data.description}</p>
                    </div>
                    <div className="relative w-full md:w-72">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                             <SearchIcon className="h-5 w-5 text-stone-400" />
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Alle Elemente durchsuchen..."
                            className="block w-full rounded-full border-0 bg-teal-900 py-2.5 pl-10 pr-3 text-stone-200 ring-1 ring-inset ring-teal-700 placeholder:text-stone-400 focus:ring-2 focus:ring-inset focus:ring-teal-500 sm:text-sm"
                        />
                    </div>
                </div>
            </header>

            {isSearching ? (
                <section>
                    <h3 className="text-2xl font-semibold text-stone-200 mb-4 pb-4 border-b border-teal-800">
                        {searchResults.length} {searchResults.length === 1 ? 'Ergebnis' : 'Ergebnisse'} für "{searchQuery}"
                    </h3>
                    {searchResults.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-8">
                            {searchResults.map((item) => (
                                <DashboardCard 
                                    key={`${item.originalContext}-${item.originalTabName || 'main'}-${item.originalIndex}`}
                                    itemInfo={{ context: item.originalContext, index: item.originalIndex, tabName: item.originalTabName || 'main' }}
                                    name={item.name} 
                                    link={item.link} 
                                    description={item.description}
                                    icon={item.originalTabName === CENTRAL_LIBRARY_TAB ? getIconForTab(CENTRAL_LIBRARY_TAB) : getIconForScreen(screen)} 
                                    badge={item.originalTabName || (item.originalContext === 'main' ? 'Übersicht' : undefined)}
                                    completed={item.completed}
                                    onToggleComplete={() => handleToggleComplete(item.originalContext, item.originalIndex, item.originalTabName)}
                                    onEdit={() => handleOpenEditModal(item.originalContext, item.originalIndex, item.originalTabName)}
                                    onDelete={() => handleDeleteItem(item.originalContext, item.originalIndex, item.originalTabName)}
                                    // DnD disabled for search results
                                    isDragging={false}
                                    isDragOver={false}
                                    onDragStart={() => {}}
                                    onDragEnter={() => {}}
                                    onDragEnd={() => {}}
                                    onDrop={() => {}}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center text-stone-400 bg-teal-900/50 rounded-lg p-16 border-2 border-dashed border-teal-800">
                            <p className="text-lg">Keine Ergebnisse gefunden.</p>
                        </div>
                    )}
                </section>
            ) : (
                <>
                    {/* Main Items Section */}
                    <section className="mb-12">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-2xl font-semibold text-stone-200">Übersicht & Schnellzugriff</h3>
                            <button 
                                onClick={() => handleOpenAddModal('main')}
                                className="flex items-center space-x-2 bg-teal-700 text-white font-semibold px-4 py-2 rounded-lg hover:bg-teal-600 transition-colors whitespace-nowrap text-sm"
                            >
                                <PlusIcon className="w-5 h-5" />
                                <span>Element hinzufügen</span>
                            </button>
                        </div>
                        {mainItems.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {mainItems.map((item, index) => {
                                    const itemInfo: DragItemInfo = { context: 'main', index, tabName: 'main' };
                                    return (
                                        <DashboardCard 
                                            key={`main-${item.name}-${index}`} 
                                            itemInfo={itemInfo}
                                            name={item.name} 
                                            link={item.link} 
                                            description={item.description}
                                            icon={getIconForScreen(screen)} 
                                            completed={item.completed}
                                            onToggleComplete={() => handleToggleComplete('main', index)}
                                            onEdit={() => handleOpenEditModal('main', index)}
                                            onDelete={() => handleDeleteItem('main', index)}
                                            isDragging={draggedItem?.context === 'main' && draggedItem?.index === index}
                                            isDragOver={dragOverItem?.context === 'main' && dragOverItem?.index === index}
                                            onDragStart={handleDragStart}
                                            onDragEnter={handleDragEnter}
                                            onDragEnd={handleDragEnd}
                                            onDrop={handleDrop}
                                        />
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center text-stone-400 bg-teal-900/50 rounded-lg p-10 border-2 border-dashed border-teal-800">
                                <p className="text-md">Füge wichtige Links und Ressourcen hinzu, die du immer griffbereit haben möchtest.</p>
                            </div>
                        )}
                    </section>

                    {/* Tabs Section */}
                    <section>
                        <div className="border-b border-teal-800">
                            <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                                {TABS.map(tab => (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveTab(tab)}
                                        className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                                            activeTab === tab
                                            ? 'border-teal-400 text-teal-300'
                                            : 'border-transparent text-stone-400 hover:text-stone-200 hover:border-stone-500'
                                        }`}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </nav>
                        </div>

                        <div className="mt-8">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-2xl font-semibold text-stone-200">{activeTab}</h3>
                                <button 
                                    onClick={() => handleOpenAddModal('tab')}
                                    className="flex items-center space-x-2 bg-teal-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-teal-500 transition-colors whitespace-nowrap"
                                >
                                    <PlusIcon className="w-5 h-5" />
                                    <span>Element hinzufügen</span>
                                </button>
                            </div>
                            {currentTabItems.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                    {currentTabItems.map((item, index) => {
                                        const itemInfo: DragItemInfo = { context: 'tab', index, tabName: activeTab };
                                        return (
                                            <DashboardCard 
                                                key={`${activeTab}-${item.name}-${index}`} 
                                                itemInfo={itemInfo}
                                                name={item.name} 
                                                link={item.link} 
                                                description={item.description}
                                                icon={activeTab === CENTRAL_LIBRARY_TAB ? getIconForTab(CENTRAL_LIBRARY_TAB) : getIconForScreen(screen)}
                                                completed={item.completed}
                                                onToggleComplete={() => handleToggleComplete('tab', index)}
                                                onEdit={() => handleOpenEditModal('tab', index)}
                                                onDelete={() => handleDeleteItem('tab', index)}
                                                isDragging={draggedItem?.tabName === activeTab && draggedItem?.index === index}
                                                isDragOver={dragOverItem?.tabName === activeTab && dragOverItem?.index === index}
                                                onDragStart={handleDragStart}
                                                onDragEnter={handleDragEnter}
                                                onDragEnd={handleDragEnd}
                                                onDrop={handleDrop}
                                            />
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center text-stone-400 bg-teal-900/50 rounded-lg p-16 border-2 border-dashed border-teal-800">
                                    <p className="text-lg">In '{activeTab}' ist noch nichts.</p>
                                    <p className="mt-2 text-sm">Füge dein erstes Element hinzu.</p>
                                </div>
                            )}
                        </div>
                    </section>
                </>
            )}
        </div>
    );
};

export default DashboardView;