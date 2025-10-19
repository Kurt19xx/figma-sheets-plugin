// Main plugin code - runs in Figma's sandbox environment

interface TextLayer {
  id: string;
  name: string;
  path: string;
  characters: string;
}

figma.showUI(__html__, { width: 400, height: 300 });

// Listen for messages from the UI
figma.ui.onmessage = async (msg) => {
  if (msg.type === 'import-data') {
    try {
      // Get selected component instances
      const selection = figma.currentPage.selection;
      const componentInstances = selection.filter(node =>
        node.type === 'INSTANCE'
      ) as InstanceNode[];

      if (componentInstances.length === 0) {
        figma.ui.postMessage({
          type: 'error',
          message: 'Seleziona almeno un\'istanza di componente'
        });
        return;
      }

      // Send component data to UI for processing
      figma.ui.postMessage({
        type: 'process-instances',
        instances: componentInstances.map(instance => ({
          id: instance.id,
          name: instance.name,
          x: instance.x,
          y: instance.y,
          width: instance.width,
          height: instance.height
        })),
        sheetUrl: msg.sheetUrl
      });

    } catch (error) {
      figma.ui.postMessage({
        type: 'error',
        message: 'Errore durante l\'elaborazione: ' + (error as Error).message
      });
    }
  }

  if (msg.type === 'get-text-layers') {
    try {
      const instanceId = msg.instanceId;
      const instance = figma.getNodeById(instanceId) as InstanceNode;

      if (!instance || instance.type !== 'INSTANCE') {
        figma.ui.postMessage({
          type: 'text-layers-response',
          instanceId: instanceId,
          textLayers: []
        });
        return;
      }

      const textLayers = findTextLayers(instance);

      figma.ui.postMessage({
        type: 'text-layers-response',
        instanceId: instanceId,
        textLayers: textLayers
      });

    } catch (error) {
      figma.ui.postMessage({
        type: 'text-layers-response',
        instanceId: msg.instanceId,
        textLayers: []
      });
    }
  }

  if (msg.type === 'update-text-layers') {
    try {
      const { updates } = msg;

      for (const update of updates) {
        const node = figma.getNodeById(update.layerId) as TextNode;
        if (node && node.type === 'TEXT') {
          await figma.loadFontAsync(node.fontName as FontName);
          node.characters = update.text;
        }
      }

      figma.ui.postMessage({
        type: 'success',
        message: `Aggiornati ${updates.length} layer di testo`
      });

    } catch (error) {
      figma.ui.postMessage({
        type: 'error',
        message: 'Errore durante l\'aggiornamento: ' + (error as Error).message
      });
    }
  }

  if (msg.type === 'close') {
    figma.closePlugin();
  }
};

// Helper function to recursively find text layers
function findTextLayers(node: SceneNode, path: string = ''): TextLayer[] {
  const textLayers: TextLayer[] = [];
  const currentPath = path ? `${path}/${node.name}` : node.name;

  if (node.type === 'TEXT') {
    textLayers.push({
      id: node.id,
      name: node.name,
      path: currentPath,
      characters: node.characters || ''
    });
  }

  // Recursively search children
  if ('children' in node) {
    for (const child of node.children) {
      textLayers.push(...findTextLayers(child, currentPath));
    }
  }

  return textLayers;
}