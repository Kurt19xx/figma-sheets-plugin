// Figma API utilities

export interface TextLayer {
  id: string;
  name: string;
  path: string;
  characters: string;
}

export interface ComponentInstance {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  textLayers: TextLayer[];
}

export class FigmaUtils {

  async getTextLayersFromInstance(instanceId: string): Promise<TextLayer[]> {
    return new Promise((resolve) => {
      // Send message to plugin code to get text layers
      parent.postMessage({
        pluginMessage: {
          type: 'get-text-layers',
          instanceId: instanceId
        }
      }, '*');

      // Listen for response
      const handleMessage = (event: MessageEvent) => {
        const msg = event.data.pluginMessage;
        if (msg && msg.type === 'text-layers-response' && msg.instanceId === instanceId) {
          window.removeEventListener('message', handleMessage);
          resolve(msg.textLayers);
        }
      };

      window.addEventListener('message', handleMessage);
    });
  }

  /**
   * Sorts component instances using reading order algorithm
   * (top-to-bottom, left-to-right with tolerance)
   */
  sortInstancesByReadingOrder(instances: ComponentInstance[]): ComponentInstance[] {
    return instances.sort((a, b) => {
      const aCenter = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
      const bCenter = { x: b.x + b.width / 2, y: b.y + b.height / 2 };

      // Calculate tolerance as 50% of average height
      const avgHeight = (a.height + b.height) / 2;
      const tolerance = avgHeight * 0.5;

      // Check if they are on the same "row" (within tolerance)
      const yDiff = Math.abs(aCenter.y - bCenter.y);

      if (yDiff <= tolerance) {
        // Same row - sort by X position (left to right)
        return aCenter.x - bCenter.x;
      } else {
        // Different rows - sort by Y position (top to bottom)
        return aCenter.y - bCenter.y;
      }
    });
  }

  /**
   * Recursively finds all text layers in a node
   */
  private findTextLayers(node: any, path: string = ''): TextLayer[] {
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
    if (node.children) {
      for (const child of node.children) {
        textLayers.push(...this.findTextLayers(child, currentPath));
      }
    }

    return textLayers;
  }
}