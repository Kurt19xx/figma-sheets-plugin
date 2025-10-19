# CLAUDE.md - Figma Google Sheets Data Import Plugin

## Panoramica del Progetto

Questo progetto consiste nello sviluppo di un plugin per Figma che permette di importare dati da Google Sheets e popolare automaticamente i layer di testo all'interno di istanze di componenti Figma.

## Funzionalità Principali

### Core Features
- **Import da Google Sheets**: Connessione a fogli Google accessibili pubblicamente
- **Mappatura Automatica**: Corrispondenza esatta tra header delle colonne e nomi dei layer di testo
- **Popolamento Istanze**: Assegnazione automatica dei valori alle istanze dei componenti selezionati
- **Ordinamento Automatico**: Elaborazione delle istanze seguendo reading order (top-to-bottom, left-to-right)
- **Supporto Nested Layers**: Gestione di layer di testo in sottolivelli del componente

### Workflow Utente
1. L'utente seleziona le istanze di componenti Figma che vuole popolare
2. Inserisce l'URL del Google Sheet (pubblicamente accessibile)
3. Clicca "Import" - il plugin applica immediatamente i dati seguendo l'ordine di lettura automatico

## Architettura Tecnica

### Struttura del Plugin
```
figma-sheets-plugin/
├── manifest.json           # Configurazione plugin Figma
├── code.ts                 # Logica principale del plugin
├── ui.html                 # Interfaccia utente
├── ui.ts                   # Script per l'UI
├── styles.css              # Stili dell'interfaccia
└── utils/
    ├── sheets-api.ts       # Gestione API Google Sheets
    ├── figma-utils.ts      # Utilities per interazione con Figma
    └── mapping.ts          # Logica di mappatura dati
```

### Componenti Chiave

#### 1. Google Sheets Integration
- **Endpoint**: Utilizzo delle API pubbliche di Google Sheets
- **Formato URL**: `https://docs.google.com/spreadsheets/d/{SHEET_ID}/edit#gid={GID}`
- **Parsing**: Conversione dei dati in formato JSON utilizzabile
- **Error Handling**: Gestione di sheet non accessibili o malformattati

#### 2. Figma Component Analysis
- **Selection Detection**: Identificazione delle istanze di componenti selezionate
- **Layer Traversal**: Ricerca ricorsiva dei layer di testo nel componente
- **Text Layer Identification**: Filtraggio dei layer che contengono testo
- **Hierarchy Mapping**: Mantenimento della struttura gerarchica dei layer

#### 3. Data Mapping Engine
- **Header Extraction**: Lettura della prima riga come header
- **Exact Name Matching**: Algoritmo di corrispondenza esatta tra header e layer names
- **Hierarchy Support**: Ricerca di layer di testo in strutture nested

#### 4. Data Population
- **Instance Ordering**: Ordinamento intelligente delle istanze basato su posizione visuale
- **Text Update**: Aggiornamento del contenuto dei layer di testo
- **Immediate Application**: Applicazione diretta dei dati senza preview

## Specifiche Tecniche

### Google Sheets API Integration
```typescript
interface SheetData {
  headers: string[];
  rows: string[][];
  sheetId: string;
  gid: number;
}

interface MappingRule {
  headerName: string;
  layerName: string;
  layerPath: string; // Per layer nested
  confidence: number; // Score di matching automatico
}
```

### Figma API Integration
```typescript
interface ComponentInstance {
  id: string;
  name: string;
  textLayers: TextLayer[];
}

interface TextLayer {
  id: string;
  name: string;
  path: string; // Percorso gerarchico nel componente
  characters: string;
}
```

### Algoritmo di Matching
1. **Exact Match**: Corrispondenza esatta tra header e layer name

### Algoritmo di Ordinamento Istanze
**Reading Order Algorithm**: Ordinamento delle istanze selezionate seguendo un pattern di lettura naturale (top-to-bottom, left-to-right)

```typescript
interface InstancePosition {
  instance: ComponentInstance;
  centerY: number;
  centerX: number;
  tolerance: number; // 50% dell'altezza del componente
}

// Algoritmo di ordinamento
1. Per ogni istanza calcola:
   - centerY = boundingBox.y + (boundingBox.height / 2)
   - centerX = boundingBox.x + (boundingBox.width / 2)
   - tolerance = boundingBox.height * 0.5

2. Raggruppa in "righe":
   - Due istanze appartengono alla stessa riga se |centerY1 - centerY2| ≤ tolerance

3. Ordina:
   - All'interno di ogni riga: per centerX crescente (left-to-right)
   - Tra righe diverse: per centerY crescente (top-to-bottom)
```

**Vantaggi dell'approccio:**
- **Tolleranza dinamica**: Si adatta automaticamente alle dimensioni dei componenti
- **Layout flessibili**: Gestisce allineamenti non perfetti e spacing variabile
- **Intuizione visiva**: L'ordine corrisponde al modo naturale di leggere il layout
- **Scalabilità**: Funziona con componenti di qualsiasi dimensione

## User Interface Design

### Layout Principale
- **Input URL**: Campo per inserimento URL Google Sheet
- **Action Button**: Pulsante "Import" per applicazione immediata dei dati

### Filosofia di Design
Il plugin segue un approccio "utente consapevole":
- **Zero configurazione**: Nessuna interfaccia di mappatura o preview
- **Azione immediata**: Import diretto senza conferme aggiuntive
- **Responsabilità utente**: L'utente gestisce naming consistency e selezioni
- **Semplicità estrema**: Solo le funzionalità core essenziali

## Gestione Errori e Edge Cases

### Scenari da Gestire
- **Sheet Non Accessibile**: URL errato o permessi insufficienti
- **Formato Dati Invalido**: Sheet senza header o con struttura incorretta
- **Componenti Non Selezionati**: Nessuna istanza di componente nella selezione
- **Layer Mancanti**: Nessun layer di testo trovato nei componenti selezionati
- **Nessun Match**: Nessuna corrispondenza tra header e layer names

### Strategie di Fallback
- **Messaggi di Errore Chiari**: Feedback diretto e specifico per ogni errore
- **Operazione Parziale**: Applica solo i dati che hanno match esatto
- **Fail Fast**: Blocca l'operazione se i prerequisiti non sono soddisfatti
- **Zero Fallback Automatici**: Nessun tentativo di "indovinare" le intenzioni dell'utente

## Performance e Ottimizzazioni

### Considerazioni Performance
- **Direct Operation**: Applicazione immediata senza overhead di preview
- **Simple Matching**: Exact match per performance ottimali
- **Minimal UI**: Interfaccia leggera senza componenti complessi

### Limiti e Scalabilità
- **Sheet Size**: Supporto per sheet di dimensioni ragionevoli
- **Memory Management**: Ottimizzazione per operazioni dirette
- **Rate Limiting**: Gestione dei limiti delle API Google

## Testing Strategy

### Unit Tests
- Test delle funzioni di parsing dei dati
- Validazione degli algoritmi di matching
- Test delle utilities di manipolazione Figma

### Integration Tests
- Test dell'integrazione con Google Sheets API
- Test dell'interazione con Figma Plugin API
- Test del workflow completo end-to-end

### User Testing
- Test dell'usabilità dell'interfaccia
- Validazione dei workflow comuni
- Test con dataset reali di diverse dimensioni

## Roadmap di Sviluppo

### Fase 1: Core Plugin
- [ ] Setup base del plugin Figma
- [ ] Integrazione Google Sheets API
- [ ] Algoritmo di exact matching
- [ ] Reading order per istanze

### Fase 2: Polish
- [ ] Gestione errori
- [ ] UI refinement
- [ ] Testing

## Note per lo Sviluppo

### Considerazioni di Sicurezza
- Utilizzare solo Google Sheets pubblicamente accessibili
- Validazione degli URL per evitare injection attacks
- Sanitizzazione dei dati importati

### Best Practices
- Seguire le linee guida di design dei plugin Figma
- Implementare proper error boundaries
- Utilizzare TypeScript per type safety
- Mantenere codice modulare e testabile

### Risorse Utili
- [Figma Plugin API Documentation](https://www.figma.com/plugin-docs/)
- [Google Sheets API v4](https://developers.google.com/sheets/api)
- [Figma Plugin Best Practices](https://www.figma.com/plugin-docs/best-practices/)

## Contributi e Collaborazione

Questo progetto è sviluppato con l'assistenza di Claude AI per:
- Analisi dei requisiti e architettura
- Sviluppo del codice TypeScript/JavaScript
- Debugging e ottimizzazioni
- Documentazione e testing

Per contribuire al progetto, seguire le convenzioni di coding stabilite e assicurarsi che tutti i test passino prima del commit.