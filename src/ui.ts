// UI logic - runs in iframe with internet access

import { SheetsAPI } from './utils/sheets-api';
import { FigmaUtils } from './utils/figma-utils';
import { DataMapper } from './utils/mapping';

class PluginUI {
  private sheetsAPI: SheetsAPI;
  private figmaUtils: FigmaUtils;
  private dataMapper: DataMapper;

  constructor() {
    this.sheetsAPI = new SheetsAPI();
    this.figmaUtils = new FigmaUtils();
    this.dataMapper = new DataMapper();
    this.initializeUI();
  }

  private initializeUI() {
    const importBtn = document.getElementById('import-btn') as HTMLButtonElement;
    const cancelBtn = document.getElementById('cancel-btn') as HTMLButtonElement;
    const sheetUrlInput = document.getElementById('sheet-url') as HTMLInputElement;

    importBtn.addEventListener('click', () => {
      const url = sheetUrlInput.value.trim();
      if (url) {
        this.handleImport(url);
      } else {
        this.showStatus('Inserisci un URL valido', 'error');
      }
    });

    cancelBtn.addEventListener('click', () => {
      parent.postMessage({ pluginMessage: { type: 'close' } }, '*');
    });

    // Listen for messages from plugin code
    window.onmessage = (event) => {
      const msg = event.data.pluginMessage;
      if (msg) {
        this.handlePluginMessage(msg);
      }
    };
  }

  private async handleImport(sheetUrl: string) {
    try {
      this.showProgress(true);
      this.showStatus('Avvio importazione...', 'info');

      // Send request to main plugin code
      parent.postMessage({
        pluginMessage: {
          type: 'import-data',
          sheetUrl: sheetUrl
        }
      }, '*');

    } catch (error) {
      this.showStatus('Errore durante l\'importazione: ' + error.message, 'error');
      this.showProgress(false);
    }
  }

  private async handlePluginMessage(msg: any) {
    switch (msg.type) {
      case 'process-instances':
        await this.processInstances(msg.instances, msg.sheetUrl);
        break;

      case 'success':
        this.showStatus(msg.message, 'success');
        this.showProgress(false);
        break;

      case 'error':
        this.showStatus(msg.message, 'error');
        this.showProgress(false);
        break;
    }
  }

  private async processInstances(instances: any[], sheetUrl: string) {
    try {
      this.showStatus('Caricamento dati da Google Sheets...', 'info');

      // Fetch data from Google Sheets
      const sheetData = await this.sheetsAPI.fetchSheetData(sheetUrl);

      this.showStatus('Analisi componenti Figma...', 'info');

      // Get text layers for each instance
      const instancesWithLayers = await Promise.all(
        instances.map(async (instance) => ({
          ...instance,
          textLayers: await this.figmaUtils.getTextLayersFromInstance(instance.id)
        }))
      );

      this.showStatus('Mappatura dati...', 'info');

      // Create mapping and generate updates
      const updates = this.dataMapper.createUpdates(
        instancesWithLayers,
        sheetData
      );

      if (updates.length === 0) {
        this.showStatus('Nessuna corrispondenza trovata tra header e layer', 'error');
        this.showProgress(false);
        return;
      }

      this.showStatus('Applicazione dati...', 'info');

      // Send updates back to plugin code
      parent.postMessage({
        pluginMessage: {
          type: 'update-text-layers',
          updates: updates
        }
      }, '*');

    } catch (error) {
      this.showStatus('Errore durante l\'elaborazione: ' + error.message, 'error');
      this.showProgress(false);
    }
  }

  private showStatus(message: string, type: 'info' | 'success' | 'error') {
    const statusEl = document.getElementById('status') as HTMLElement;
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    statusEl.classList.remove('hidden');
  }

  private showProgress(show: boolean) {
    const progressEl = document.getElementById('progress') as HTMLElement;
    if (show) {
      progressEl.classList.remove('hidden');
    } else {
      progressEl.classList.add('hidden');
    }
  }
}

// Initialize UI when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new PluginUI();
});