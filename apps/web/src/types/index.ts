export * from '@edith/shared';

export interface EarphoneStatus {
  detected: boolean;
  label: string;
  deviceCount: number;
  isBluetoothOrHeadset: boolean;
}

export interface SimulationScenario {
  id: string;
  label: string;
  sinhalaText: string;
  literalTamilText: string;
  batticaloaTamilText: string;
  confidence: number;
  context: string;
}
