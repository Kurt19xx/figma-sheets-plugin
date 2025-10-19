// Google Sheets API utilities

export interface SheetData {
  headers: string[];
  rows: string[][];
  sheetId: string;
  gid: number;
}

export class SheetsAPI {

  async fetchSheetData(sheetUrl: string): Promise<SheetData> {
    try {
      const { sheetId, gid } = this.parseSheetUrl(sheetUrl);

      // Convert to CSV export URL for public sheets
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;

      const response = await fetch(csvUrl);

      if (!response.ok) {
        throw new Error(`Impossibile accedere al foglio. Verifica che sia pubblico e accessibile.`);
      }

      const csvText = await response.text();
      const parsedData = this.parseCSV(csvText);

      if (parsedData.length === 0) {
        throw new Error('Il foglio è vuoto o non contiene dati validi');
      }

      const headers = parsedData[0];
      const rows = parsedData.slice(1);

      return {
        headers,
        rows,
        sheetId,
        gid
      };

    } catch (error) {
      throw new Error(`Errore nel caricamento dei dati: ${error.message}`);
    }
  }

  private parseSheetUrl(url: string): { sheetId: string; gid: number } {
    // Pattern for Google Sheets URLs
    const sheetIdMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    const gidMatch = url.match(/gid=([0-9]+)/);

    if (!sheetIdMatch) {
      throw new Error('URL non valido. Usa un link di Google Sheets.');
    }

    const sheetId = sheetIdMatch[1];
    const gid = gidMatch ? parseInt(gidMatch[1]) : 0; // Default to first sheet

    return { sheetId, gid };
  }

  private parseCSV(csvText: string): string[][] {
    const lines = csvText.split('\n');
    const result: string[][] = [];

    for (const line of lines) {
      if (line.trim() === '') continue;

      // Simple CSV parsing - handles basic quoted fields
      const row = this.parseCSVLine(line);
      result.push(row);
    }

    return result;
  }

  private parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          // Escaped quote
          current += '"';
          i++; // Skip next quote
        } else {
          // Toggle quote state
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        // Field separator
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }

    // Add last field
    result.push(current.trim());

    return result;
  }
}