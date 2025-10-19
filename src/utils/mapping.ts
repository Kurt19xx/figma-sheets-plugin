// Data mapping utilities

import { SheetData } from './sheets-api';
import { ComponentInstance, TextLayer } from './figma-utils';

export interface TextUpdate {
  layerId: string;
  text: string;
  instanceId: string;
  layerName: string;
}

export interface MappingRule {
  headerName: string;
  layerName: string;
  layerPath: string;
  confidence: number;
}

export class DataMapper {

  /**
   * Creates text updates by mapping sheet data to component instances
   */
  createUpdates(instances: ComponentInstance[], sheetData: SheetData): TextUpdate[] {
    const updates: TextUpdate[] = [];

    // Sort instances by reading order
    const sortedInstances = this.sortInstancesByReadingOrder(instances);

    // For each instance, find matching text layers and apply data
    sortedInstances.forEach((instance, instanceIndex) => {
      if (instanceIndex >= sheetData.rows.length) {
        return; // No more data rows available
      }

      const rowData = sheetData.rows[instanceIndex];
      const mappingRules = this.createMappingRules(instance.textLayers, sheetData.headers);

      // Apply mapping rules
      mappingRules.forEach((rule) => {
        const headerIndex = sheetData.headers.indexOf(rule.headerName);
        if (headerIndex !== -1 && headerIndex < rowData.length) {
          const cellValue = rowData[headerIndex] || '';

          // Find the text layer to update
          const textLayer = instance.textLayers.find(layer =>
            layer.name === rule.layerName
          );

          if (textLayer) {
            updates.push({
              layerId: textLayer.id,
              text: cellValue,
              instanceId: instance.id,
              layerName: textLayer.name
            });
          }
        }
      });
    });

    return updates;
  }

  /**
   * Creates mapping rules between sheet headers and text layers
   * Uses exact name matching
   */
  private createMappingRules(textLayers: TextLayer[], headers: string[]): MappingRule[] {
    const rules: MappingRule[] = [];

    textLayers.forEach((layer) => {
      headers.forEach((header) => {
        if (this.isExactMatch(layer.name, header)) {
          rules.push({
            headerName: header,
            layerName: layer.name,
            layerPath: layer.path,
            confidence: 1.0 // Exact match
          });
        }
      });
    });

    return rules;
  }

  /**
   * Checks for exact name matching between layer and header
   */
  private isExactMatch(layerName: string, headerName: string): boolean {
    return layerName.trim().toLowerCase() === headerName.trim().toLowerCase();
  }

  /**
   * Sorts component instances using reading order algorithm
   */
  private sortInstancesByReadingOrder(instances: ComponentInstance[]): ComponentInstance[] {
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
}