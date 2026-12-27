// Device / profile override helpers. Each takes the element instance explicitly
// and never imports BaseElement.
import { resolveResponsiveData } from '../../composables/useResponsiveData';
import { isResponsiveKey } from './css';

type Device = 'desktop' | 'tablet' | 'mobile';
type Bucket = 'main' | 'additional';

export function decorateForDevice(el: any, inputs: any[], device: Device, bucket: Bucket): any[] {
  if (device === 'desktop') {
    return inputs.map(input => applyOverrideMeta(el, input, device, bucket));
  }

  return inputs
    .filter(input => !input.key || isResponsiveKey(input.key))
    .map(input => applyDeviceScopedValue(el, input, device as 'tablet' | 'mobile', bucket));
}

export function applyOverrideMeta(el: any, input: any, device: Device, bucket: Bucket): any {
  if (!input.key || !isResponsiveKey(input.key)) {
    return input;
  }

  const below = el.hasOverridesBelow(bucket, input.key, device);

  return { ...input, hasOverridesBelow: below };
}

export function applyDeviceScopedValue(el: any, input: any, device: 'tablet' | 'mobile', bucket: Bucket): any {
  if (!input.key) {
    return input;
  }

  // Both buckets are profile-resolved first (base → profile), so the device cascade layers on top of it.
  const data = ((bucket === 'additional' ? el.getAdditionalData() : el.getMainData()) as any) ?? {};
  const overridden = data?.responsive?.[device]?.[input.key] !== undefined;
  const resolvedValue = resolveResponsiveData(data, input.key, device);

  return {
    ...input,
    value: resolvedValue !== undefined ? resolvedValue : input.value,
    responsiveOverride: overridden,
    responsiveBucket: bucket,
    responsiveDevice: device,
    onInherit: () => el.clearResponsiveData(bucket, input.key, device)
  };
}

export function hasProfileOverride(el: any, profileId: string): boolean {
  const additional = el.getAllData().additional as any;
  const main = el.getAllData().main as any;

  const hasAdditional = !!additional?.profiles?.[profileId] && Object.keys(additional.profiles[profileId]).length > 0;
  const hasMain = !!main?.profiles?.[profileId] && Object.keys(main.profiles[profileId]).length > 0;

  return hasAdditional || hasMain;
}

export function clearProfileOverride(el: any, profileId: string): void {
  const additional = el.getAllData().additional as any;
  const main = el.getAllData().main as any;

  if (additional?.profiles && profileId in additional.profiles) {
    delete additional.profiles[profileId];
  }

  if (main?.profiles && profileId in main.profiles) {
    delete main.profiles[profileId];
  }
}

export function setResponsiveData(
  el: any,
  target: { bucket: Bucket; key: string; device: 'tablet' | 'mobile' },
  value: any
): void {
  const { bucket, key, device } = target;
  const current = (el.getData(bucket) as any) ?? {};
  const responsive = { ...(current.responsive ?? {}) };

  responsive[device] = { ...(responsive[device] ?? {}), [key]: value };
  el.setData({ [bucket]: { ...current, responsive } });
}

export function clearResponsiveData(el: any, bucket: Bucket, key: string, device: 'tablet' | 'mobile'): void {
  // Cannot use setData() here — it deep-merges and would restore the deleted key.
  // getAllData() returns the live _data reference, so we mutate it directly.
  const allData = el.getAllData() as any;
  const deviceBucket = allData?.[bucket]?.responsive?.[device];

  if (!deviceBucket || !(key in deviceBucket)) {
    return;
  }

  delete deviceBucket[key];
}

export function hasOverridesBelow(el: any, bucket: Bucket, key: string, device: Device): ('tablet' | 'mobile')[] {
  const current = ((bucket === 'additional' ? el.getAdditionalData() : el.getMainData()) as any) ?? {};
  const responsive = current.responsive ?? {};
  const out: ('tablet' | 'mobile')[] = [];

  if (device === 'desktop') {
    if (responsive.tablet?.[key] !== undefined) {
      out.push('tablet');
    }

    if (responsive.mobile?.[key] !== undefined) {
      out.push('mobile');
    }
  } else if (device === 'tablet') {
    if (responsive.mobile?.[key] !== undefined) {
      out.push('mobile');
    }
  }

  return out;
}
