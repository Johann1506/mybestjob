export enum Screen {
  HEUTE = 'Heute',
  WIRKUNG_PRASENZ = 'Wirkung und Präsenz',
  KOMMUNIKATION_EINFLUSS = 'Kommunikation & Einfluss',
  NETZWERKE_MENTOREN = 'Netzwerke & Mentoren',
  KARRIEREPLANUNG_STRATEGIE = 'Karriereplanung & Strategie',
  LEISTUNG_EXZELLENZ = 'Leistung & Exzellenz',
  PERSONLICHKEIT = 'Persönlichkeit',
  FUHRUNG_VERANTWORTUNG = 'Führung & Verantwortung',
  KOMPETENZTRAINING = 'Kompetenztraining',
}

export interface ChatMessage {
  sender: 'user' | 'bot';
  content: string;
  timestamp: string;
}

export interface DashboardItem {
    name: string;
    link: string;
    description: string;
    completed: boolean;
}

export interface ScreenData {
    title: string;
    description: string;
    mainItems: DashboardItem[];
    tabs: Record<string, DashboardItem[]>;
}

export const LOCAL_STORAGE_KEY = 'karriere-xl-dashboard-data';
export const LOCAL_STORAGE_BACKUP_KEY = 'karriere-xl-dashboard-data-backup';


export const createInitialData = (): Record<Screen, ScreenData> => {
    const defaultDescription = "Verwalte hier deine Sprints, Drills, Artefakte und Ressourcen für dieses Trainingsfeld.";
    const trainingScreens = Object.values(Screen).filter(s => s !== Screen.HEUTE);

    const data = {
        [Screen.HEUTE]: {
            title: 'Heute',
            description: 'Dieser Screen wird im Chat-Fenster angezeigt.',
            mainItems: [],
            tabs: {},
        }
    } as Record<Screen, ScreenData>;

    trainingScreens.forEach(screen => {
        data[screen] = {
            title: screen,
            description: defaultDescription,
            mainItems: [],
            tabs: {
                'Sprints': [],
                'Drills': [],
                'Artefakte': [],
                'Microlearning': [],
                'Review': [],
            },
        };
    });

    return data;
};