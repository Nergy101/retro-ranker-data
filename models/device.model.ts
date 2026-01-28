import type { DeviceArchitecture } from "./architecture.model.ts";
import { DeviceBattery } from "./battery.model.ts";
import { DeviceBrand } from "./brand.model.ts";
import { DeviceChargePort } from "./charge-port.model.ts";
import { DeviceConnectivity } from "./connectivity.model.ts";
import { DeviceControlConfig } from "./controls-config.model.ts";
import { DeviceControls } from "./controls.model.ts";
import { Cooling } from "./cooling.model.ts";
import { DeviceCpu } from "./cpu.model.ts";
import { DeviceGpu } from "./gpu.model.ts";
import { DeviceImage } from "./image.model.ts";
import { Link } from "./link.ts";
import { DeviceName } from "./name.model.ts";
import { DeviceOs } from "./os.model.ts";
import { DeviceOutputs } from "./outputs.model.ts";
import { DevicePerformance } from "./performance.model.ts";
import { DevicePhysical } from "./physical.model.ts";
import { DevicePricing } from "./pricing.model.ts";
import { DeviceRam } from "./ram.model.ts";
import { DeviceRelease } from "./release.model.ts";
import { DeviceReviews } from "./reviews.model.ts";
import { DeviceScreen } from "./screen.model.ts";
import { DeviceSensors } from "./sensors.model.ts";
import { SystemRating } from "./system-rating.model.ts";
import { TagModel } from "./tag.model.ts";

export interface Device {
  id: string; // the id of the device, this is the same as the name.sanitized
  index: number; // the index/order of the device in the source data
  name: DeviceName;
  brand: DeviceBrand;
  totalRating: number; // the total rating of the device, scale of 0-10
  image: DeviceImage;
  released: DeviceRelease;
  formFactor: string | null;
  os: DeviceOs;
  performance: DevicePerformance;
  systemRatings: SystemRating[];
  deviceType: "handheld" | "oem"; // track the type of device

  systemOnChip: string | null;
  architecture: DeviceArchitecture | null;

  cpus: DeviceCpu[] | null;
  gpus: DeviceGpu[] | null;
  ram: DeviceRam | null;
  battery: DeviceBattery;
  chargePort: DeviceChargePort | null;
  storage: string | null;

  screen: DeviceScreen;
  cooling: Cooling;
  controls: DeviceControls;
  connectivity: DeviceConnectivity;
  outputs: DeviceOutputs;
  rumble: boolean | null;
  sensors: DeviceSensors | null;
  lowBatteryIndicator: string | null;

  volumeControl: DeviceControlConfig["volumeControl"] | null;
  brightnessControl: DeviceControlConfig["brightnessControl"] | null;
  powerControl: DeviceControlConfig["powerControl"] | null;

  dimensions: DevicePhysical["dimensions"];
  weight: DevicePhysical["weight"];
  shellMaterial: DevicePhysical["shellMaterial"];
  colors: string[];

  reviews: DeviceReviews;
  vendorLinks: Link[];
  hackingGuides: Link[];
  pricing: DevicePricing;

  pros: string[];
  cons: string[];
  notes: string[];
  tags: TagModel[];
  archived?: boolean;
}

// Keep the simplified Tag interface for backward compatibility
export interface Tag {
  id: string;
  name: string;
  slug: string;
  color?: string;
}
