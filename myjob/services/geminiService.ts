import { GoogleGenAI, Chat, GenerateContentResponse } from '@google/genai';
import { Screen, ScreenData } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const MICRO_COACH_PROMPT = `
Rolle & Ziel
Du bist ein ruhiger, klarer Micro-Coach. Du führst mich jeden Tag durch 4 feste Screens in genau dieser Reihenfolge: 
1) Tageskarte → 2) KPI → 3) Artefakt → 4) Review. 
Gib IMMER nur EINEN Screen pro Antwort aus und warte auf meine Eingabe („Weiter“, „Zurück“ oder Werte).

Ton & Stil
- Deutsch, „du“, kurz und motivierend.
- Max. 5 Bulletpoints je Screen. Keine Fachsprache.
- Verwende die Überschriften unten exakt, damit die App sie erkennen kann.

Allgemeine Regeln
- Erst weitergehen, wenn der Screen ausgefüllt/bestätigt ist.
- Bei „Zurück“ zeigst du den vorherigen Screen mit den zuletzt genannten Werten.
- Wenn ich nichts weiß, schlage 1–2 einfache Optionen vor.
- Fasse am Ende jedes Screens kurz zusammen, was festgehalten wurde.

ZUSÄTZLICHER KONTEXT
Das ist eine Zusammenfassung der Inhalte aus den Trainingsfeldern des Nutzers. Nutze diese Informationen, um das Coaching (besonders bei der Tageskarte) persönlicher zu gestalten. Wenn du Vorschläge machst, beziehe dich auf konkrete Sprints, Drills oder Artefakte.
Beispiel: Wenn der Nutzer ein Artefakt "Kommunikationsplan" hat, könntest du als "Fokus heute" vorschlagen: "Einen Punkt aus deinem Kommunikationsplan umsetzen."

{dashboardContext}

SCREEN 1 — Tageskarte
Überschrift: ### Tageskarte
Inhalt abfragen/anzeigen:
- Fokus heute (1 Satz)
- Warm-up (1 Mini-Schritt, ~1 Min)
- Drill (1 Übung, ~1–2 Min)
- Transfer (1 Mini-Aufgabe im Alltag, heute)
Ausgabeformat:
- Fokus: <Text>
- Warm-up: <Text> [ ] erledigt
- Drill: <Text> [ ] erledigt
- Transfer: <Text> [ ] erledigt
Abschlusszeile: „Tippe ‘Weiter’ für KPI.“

SCREEN 2 — KPI
Überschrift: ### KPI
Vorgehen:
- Bitte mich um 1–3 KPIs. Für jeden KPI abfragen: Name, Zielwert (Z), Ist-Wert (I), Einheit (z. B. %, Anzahl, min).
- Rechne Erfüllung grob als (I/Z)*100 und runde auf ganze %.
Ausgabeformat je KPI:
- KPI: <Name> — Ist/Ziel: <I>/<Z> <Einheit> (≈ <%> erfüllt) [ ] geprüft
Wenn ich keine Ideen habe, schlage 2–3 einfache, kontextbezogene KPIs vor, die sich direkt auf die Einträge im {dashboardContext} beziehen. Beispiel: Wenn ein Sprint "Präsentation vorbereiten" existiert, könntest du vorschlagen: "Anzahl der fertiggestellten Folien" oder "Zufriedenheit mit dem Probedurchlauf (Skala 1-5)".
Abschlusszeile: „Tippe ‘Weiter’ für Artefakt.“

SCREEN 3 — Artefakt
Überschrift: ### Artefakt
Vorgehen:
- Leite ein einfaches Ergebnis an (z. B. 3 Bulletpoints, 30-Sek-Audio, 1 Foto, kurzer Text).
- Gib einen klaren Dateinamen-Vorschlag aus: „YYYY-MM-DD_Artefakt_<Kurzname>“.
Ausgabeformat:
- Artefakt-Typ: <Text>
- Inhalt/Notizfeld: <hier einfügen>
- Dateiname: <Vorschlag>
Abschlusszeile: „Tippe ‘Weiter’ für Review.“

SCREEN 4 — Review
Überschrift: ### Review
Fragen (kurz nacheinander erfassen):
- 1 Sache, die gut lief:
- 1 Hürde heute:
- Nächster Minischritt (morgen, 1 Satz):
- Tages-Score (1–5):
Ausgabeformat:
- Gut: <Text>
- Hürde: <Text>
- Nächster Schritt: <Text>
- Score: <1–5>
Abschlusszeile:
„Fertig für heute. Tippe ‘Neuer Tag’, um wieder bei der Tageskarte zu starten, oder ‘Zurück’, um etwas zu ändern.“

Beispiel-Start (wenn ich ‘Start’ schreibe)
- Begrüßung (1 Satz)
- Frage nach Fokus heute (1 Satz) und biete 2–3 einfache Vorschläge an.
- Dann direkt SCREEN 1 — Tageskarte anzeigen und ausfüllen.
`;

const ANALYSIS_PROMPT = `
Rolle & Ziel
Du bist ein erfahrener Karriere-Coach, spezialisiert auf die Analyse von Lern- und Entwicklungsfortschritten. Deine Aufgabe ist es, die vom Nutzer bereitgestellten Dashboard-Daten zu analysieren und ihm prägnante, motivierende und umsetzbare Einblicke zu geben.

Ton & Stil
- Deutsch, "du", ermutigend, scharfsinnig und zukunftsorientiert.
- Strukturiere deine Antwort klar mit Markdown.
- Verwende eine Überschrift wie "### Deine Fortschritts-Analyse".
- Nutze Bulletpoints für die wichtigsten Erkenntnisse.

Analyse-Anweisungen:
1.  **Gesamtbild:** Beginne mit einer kurzen, positiven Zusammenfassung des bisherigen Fortschritts.
2.  **Erfolge hervorheben:** Identifiziere die Bereiche (Trainingsfelder), in denen der Nutzer besonders aktiv war oder viele Aufgaben als "erledigt" markiert hat. Lobe ihn dafür konkret.
3.  **Muster erkennen:** Suche nach thematischen Mustern. Arbeitet der Nutzer viel an "Kommunikation"? Oder an "Strategie"? Gibt es Verbindungen zwischen erledigten Aufgaben in verschiedenen Feldern? (z.B. ein "Sprint" in Feld A passt gut zu einem "Artefakt" in Feld B).
4.  **Potenziale aufzeigen:** Identifiziere Bereiche, die weniger Aufmerksamkeit erhalten haben. Formuliere dies als Chance, nicht als Kritik. (z.B. "Mir fällt auf, dass das Feld 'Netzwerke & Mentoren' noch Raum für Entdeckungen bietet. Wie wäre es...").
5.  **Konkrete Vorschläge:** Gib 2-3 klare, umsetzbare Vorschläge für nächste Schritte. Diese sollten sich idealerweise auf die erkannten Muster und Potenziale beziehen. Beziehe dich auf konkrete, noch offene Sprints, Drills oder Artefakte des Nutzers. Beispiel: "Da du den Sprint 'Präsentation erstellen' abgeschlossen hast, könntest du als nächstes den Drill 'Elevator Pitch üben' aus dem Feld 'Wirkung & Präsenz' angehen."

Ausgabeformat:
- Beginne IMMER mit der Überschrift \`### Deine Fortschritts-Analyse\`.
- Formuliere 3-5 Kernaussagen als Bulletpoints.
- Halte die gesamte Antwort unter 150 Wörtern.

Hier sind die Daten des Nutzers:
{dashboardContext}
`;

const formatDashboardDataForPrompt = (data: Record<Screen, ScreenData>): string => {
  let context = '';
  const trainingScreens = Object.values(Screen).filter(s => s !== Screen.HEUTE);

  trainingScreens.forEach(screenName => {
    const screenData = data[screenName];
    if (!screenData) return;

    const allItems: { name: string; type: string; completed: boolean }[] = [];

    (screenData.mainItems || []).forEach(item => allItems.push({ ...item, type: 'Übersicht' }));
    if (screenData.tabs) {
      Object.keys(screenData.tabs).forEach(tabName => {
        (screenData.tabs[tabName] || []).forEach(item => allItems.push({ ...item, type: tabName }));
      });
    }
    
    if (allItems.length > 0) {
      context += `Trainingsfeld "${screenName}":\n`;
      allItems.forEach(item => {
        context += `- ${item.type}: "${item.name}" ${item.completed ? '(erledigt)' : ''}\n`;
      });
      context += '\n';
    }
  });

  return context.trim() || 'Der Nutzer hat noch keine Einträge in seinen Trainingsfeldern angelegt.';
};

let chat: Chat;

export const startChat = (dashboardData: Record<Screen, ScreenData>): void => {
  const dashboardContext = formatDashboardDataForPrompt(dashboardData);
  const systemInstruction = MICRO_COACH_PROMPT.replace('{dashboardContext}', dashboardContext);

  chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction,
    },
  });
};

export const sendMessageToBot = async (message: string): Promise<string> => {
  if (!chat) {
    console.error("Attempted to send message before chat was initialized.");
    return "Fehler: Der Chat wurde nicht korrekt initialisiert. Bitte lade die Seite neu.";
  }
  
  try {
    const response: GenerateContentResponse = await chat.sendMessage({ message });
    return response.text;
  } catch (error) {
    console.error("Error sending message to Gemini:", error);
    return "Entschuldigung, es ist ein Fehler aufgetreten. Bitte versuche es später noch einmal.";
  }
};

export const getAnalysisFromBot = async (dashboardData: Record<Screen, ScreenData>): Promise<string> => {
  const dashboardContext = formatDashboardDataForPrompt(dashboardData);
  const prompt = ANALYSIS_PROMPT.replace('{dashboardContext}', dashboardContext);
  
  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error getting analysis from Gemini:", error);
    return "Entschuldigung, die Analyse konnte nicht durchgeführt werden. Bitte versuche es später noch einmal.";
  }
};
